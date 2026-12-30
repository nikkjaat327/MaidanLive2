import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  GestureResponderEvent,
  Image,
  Linking,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AVPlaybackStatus, ResizeMode, Video } from 'expo-av';
import { WebView } from 'react-native-webview';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as Brightness from 'expo-brightness';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import NetInfo from '@react-native-community/netinfo';
import {
  ExternalLink,
  Gauge,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Scan,
  Settings2,
  Sparkles,
  Sun,
  Unlock,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import {
  usePreferences,
  type PreferredVideoQuality,
} from '../../context/PreferencesContext';
import { useLanguage } from '../../context/LanguageContext';
import { triggerLightHaptic } from '../../utils/haptics';

const SPEED_OPTIONS = [0.5, 1, 1.25, 1.5, 2] as const;
const ASPECT_MODES: Array<{ mode: ResizeMode; label: string }> = [
  { mode: ResizeMode.CONTAIN, label: 'Fit' },
  { mode: ResizeMode.COVER, label: 'Zoom' },
  { mode: ResizeMode.STRETCH, label: 'Fill' },
];
const MAX_RECONNECT_ATTEMPTS = 3;
const CONTROLS_HIDE_MS = 3500;
const KEEP_AWAKE_TAG = 'maidanlive-player';

export interface VideoMomentMarker {
  id: string;
  label: string;
  seconds: number;
  kind?: string;
}

function extractYouTubeId(url: string): string | null {
  const clean = (url || '').trim();
  if (!clean) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/live\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const match = clean.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function isYouTubeUrl(url: string): boolean {
  return Boolean(extractYouTubeId(url));
}

export function buildYouTubeEmbedUrl(
  url: string,
  autoplay = true,
  startSeconds?: number,
  showControls = true
): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  const start =
    typeof startSeconds === 'number' &&
    Number.isFinite(startSeconds) &&
    startSeconds > 0
      ? `&start=${Math.floor(startSeconds)}`
      : '';
  const controls = showControls ? 1 : 0;
  return `https://www.youtube.com/embed/${id}?autoplay=${
    autoplay ? 1 : 0
  }&playsinline=1&rel=0&modestbranding=1&fs=1&enablejsapi=1&controls=${controls}${start}`;
}

function formatTime(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

export interface InAppVideoPlayerProps {
  url: string;
  dataSaverUrl?: string;
  posterUrl?: string;
  title?: string;
  autoPlay?: boolean;
  height?: number;
  loop?: boolean;
  showFullscreenButton?: boolean;
  showMinimizeButton?: boolean;
  isLive?: boolean;
  isReplay?: boolean;
  scoreText?: string;
  moments?: VideoMomentMarker[];
  startSeconds?: number;
  onMinimize?: (currentSeconds: number, paused: boolean, muted: boolean) => void;
  onClose?: () => void;
}

export function InAppVideoPlayer({
  url,
  dataSaverUrl,
  posterUrl,
  title,
  autoPlay = false,
  height = 228,
  loop = false,
  showFullscreenButton = true,
  showMinimizeButton = false,
  isLive = false,
  isReplay = false,
  scoreText,
  moments = [],
  startSeconds,
  onMinimize,
  onClose,
}: InAppVideoPlayerProps) {
  const { tr } = useLanguage();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { preferredQuality, setPreferredQuality, dataSaver } = usePreferences();

  const videoRef = useRef<Video | null>(null);
  const webViewRef = useRef<WebView | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' | 'center' }>({
    time: 0,
    side: 'center',
  });
  const seekBarWidthRef = useRef(1);
  const stageWidthRef = useRef(360);
  const stageHeightRef = useRef(height);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing, setPlaying] = useState(autoPlay);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [brightness, setBrightness] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [aspectIdx, setAspectIdx] = useState(0);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [playableMs, setPlayableMs] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubRatio, setScrubRatio] = useState(0);
  const [ytSeekSeconds, setYtSeekSeconds] = useState<number | undefined>(
    typeof startSeconds === 'number' && startSeconds > 0
      ? Math.floor(startSeconds)
      : undefined
  );
  const [reloadNonce, setReloadNonce] = useState(0);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [reconnecting, setReconnecting] = useState(false);
  const [isCellular, setIsCellular] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  // Visual feedback states
  const [hudType, setHudType] = useState<'brightness' | 'volume' | 'info' | null>(null);
  const [hudValue, setHudValue] = useState(0);
  const [hudText, setHudText] = useState('');
  const [seekRipple, setSeekRipple] = useState<'left' | 'right' | null>(null);
  const hudOpacity = useRef(new Animated.Value(0)).current;
  const hudHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rippleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasSaverVariant = Boolean(dataSaverUrl && dataSaverUrl !== url);
  const effectiveUrl = useMemo(() => {
    if (hasSaverVariant && (preferredQuality === 'saver' || dataSaver)) {
      return dataSaverUrl!;
    }
    return url;
  }, [hasSaverVariant, preferredQuality, dataSaver, dataSaverUrl, url]);

  const normalizedStart = useMemo(() => {
    if (typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0) {
      return Math.floor(startSeconds);
    }
    return undefined;
  }, [startSeconds]);

  const isYt = useMemo(() => isYouTubeUrl(effectiveUrl), [effectiveUrl]);
  const embedUrl = useMemo(
    () =>
      buildYouTubeEmbedUrl(
        effectiveUrl,
        playing || autoPlay,
        ytSeekSeconds ?? normalizedStart,
        true
      ),
    [effectiveUrl, playing, autoPlay, ytSeekSeconds, normalizedStart]
  );
  const isWeb = Platform.OS === 'web';

  const showHud = useCallback(
    (type: 'brightness' | 'volume' | 'info', val: number, text = '') => {
      if (hudHideTimerRef.current) clearTimeout(hudHideTimerRef.current);
      setHudType(type);
      setHudValue(Math.max(0, Math.min(1, val)));
      setHudText(text);
      Animated.timing(hudOpacity, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }).start();
      hudHideTimerRef.current = setTimeout(() => {
        Animated.timing(hudOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }).start(() => setHudType(null));
      }, 1100);
    },
    [hudOpacity]
  );

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (playing && !settingsOpen && !scrubbing) {
        setControlsVisible(false);
      }
    }, CONTROLS_HIDE_MS);
  }, [playing, settingsOpen, scrubbing]);

  useEffect(() => {
    if (controlsVisible && playing && !settingsOpen && !scrubbing) {
      scheduleHideControls();
    }
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [controlsVisible, playing, settingsOpen, scrubbing, scheduleHideControls]);

  // Keep screen awake while playing video
  useEffect(() => {
    if (isWeb) return;
    if (playing && !failed) {
      void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    } else {
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    }
    return () => {
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [playing, failed, isWeb]);

  // Load initial brightness once on mobile
  useEffect(() => {
    if (isWeb) return;
    void Brightness.getBrightnessAsync()
      .then((b) => {
        if (typeof b === 'number' && Number.isFinite(b)) setBrightness(b);
      })
      .catch(() => {});
  }, [isWeb]);

  // Watch network state for auto-reconnect & cellular Data Saver hint
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const offline =
        state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(Boolean(offline));
      setIsCellular(state.type === 'cellular');
      if (!offline && failed && reconnectAttempt < MAX_RECONNECT_ATTEMPTS) {
        setReconnecting(true);
        setFailed(false);
        setLoading(true);
        setReloadNonce((n) => n + 1);
      }
    });
    return () => unsub();
  }, [failed, reconnectAttempt]);

  // Landscape orientation lock when entering fullscreen modal
  const enterFullscreen = useCallback(() => {
    triggerLightHaptic();
    setFullscreen(true);
    setControlsVisible(true);
    if (!isWeb) {
      void ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE
      ).catch(() => {});
    }
  }, [isWeb]);

  const exitFullscreen = useCallback(() => {
    setFullscreen(false);
    setLocked(false);
    setSettingsOpen(false);
    if (!isWeb) {
      void ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP
      ).catch(() => {});
    }
  }, [isWeb]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (hudHideTimerRef.current) clearTimeout(hudHideTimerRef.current);
      if (rippleTimerRef.current) clearTimeout(rippleTimerRef.current);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (!isWeb) {
        void ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP
        ).catch(() => {});
      }
    };
  }, [isWeb]);

  // Jump direct video to requested startSeconds
  useEffect(() => {
    if (isYt || normalizedStart === undefined) return;
    void videoRef.current
      ?.setPositionAsync(normalizedStart * 1000)
      .then(() => videoRef.current?.playAsync())
      .catch(() => {});
  }, [isYt, normalizedStart]);

  const triggerReconnect = useCallback(() => {
    if (reconnectAttempt >= MAX_RECONNECT_ATTEMPTS) {
      setReconnecting(false);
      setFailed(true);
      setLoading(false);
      return;
    }
    setReconnecting(true);
    setLoading(true);
    const delay = 1200 * (reconnectAttempt + 1);
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = setTimeout(() => {
      setReconnectAttempt((prev) => prev + 1);
      setFailed(false);
      setReloadNonce((n) => n + 1);
    }, delay);
  }, [reconnectAttempt]);

  const handleManualRetry = useCallback(() => {
    triggerLightHaptic();
    setReconnectAttempt(0);
    setReconnecting(false);
    setFailed(false);
    setLoading(true);
    setReloadNonce((n) => n + 1);
  }, []);

  const seekByMs = useCallback(
    async (deltaMs: number) => {
      if (isYt) return;
      const target = Math.max(
        0,
        durationMs > 0
          ? Math.min(durationMs, positionMs + deltaMs)
          : positionMs + deltaMs
      );
      setPositionMs(target);
      try {
        await videoRef.current?.setPositionAsync(target);
      } catch {
        // Non-fatal
      }
    },
    [isYt, durationMs, positionMs]
  );

  const jumpToSeconds = useCallback(
    async (sec: number) => {
      triggerLightHaptic();
      const clamped = Math.max(0, Math.floor(sec));
      if (isYt) {
        if (webViewRef.current && Platform.OS !== 'web') {
          webViewRef.current.injectJavaScript(
            `try { const f = document.querySelector('iframe') || window; f.contentWindow && f.contentWindow.postMessage(JSON.stringify({event:'command',func:'seekTo',args:[${clamped}, true]}),'*'); } catch(e) {} true;`
          );
        }
        setYtSeekSeconds(clamped);
        setReloadNonce((n) => n + 1);
        showHud('info', 1, `${tr('Jumped to', 'सीधे देखें')} ${formatTime(clamped * 1000)}`);
        return;
      }
      setPositionMs(clamped * 1000);
      try {
        await videoRef.current?.setPositionAsync(clamped * 1000);
        await videoRef.current?.playAsync();
        setPlaying(true);
      } catch {
        // Non-fatal
      }
    },
    [isYt, showHud, tr]
  );

  const goLive = useCallback(async () => {
    triggerLightHaptic();
    if (isYt) {
      setYtSeekSeconds(undefined);
      setReloadNonce((n) => n + 1);
      return;
    }
    try {
      const target = playableMs > 0 ? Math.max(0, playableMs - 1500) : durationMs;
      if (target > 0) {
        await videoRef.current?.setPositionAsync(target);
      }
      await videoRef.current?.playAsync();
      setPlaying(true);
      showHud('info', 1, tr('Back at live edge', 'लाइव पर वापस'));
    } catch {
      handleManualRetry();
    }
  }, [isYt, playableMs, durationMs, showHud, tr, handleManualRetry]);

  const togglePlay = useCallback(async () => {
    triggerLightHaptic();
    if (isYt) {
      setPlaying((p) => !p);
      setReloadNonce((n) => n + 1);
      return;
    }
    try {
      if (playing) {
        await videoRef.current?.pauseAsync();
        setPlaying(false);
        setControlsVisible(true);
      } else {
        await videoRef.current?.playAsync();
        setPlaying(true);
        scheduleHideControls();
      }
    } catch {
      setPlaying((p) => !p);
    }
  }, [isYt, playing, scheduleHideControls]);

  const toggleMute = useCallback(async () => {
    triggerLightHaptic();
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (!isYt) {
      try {
        await videoRef.current?.setIsMutedAsync(nextMuted);
      } catch {
        // Non-fatal
      }
    }
  }, [muted, isYt]);

  const cycleAspect = useCallback(() => {
    triggerLightHaptic();
    setAspectIdx((prev) => {
      const next = (prev + 1) % ASPECT_MODES.length;
      showHud('info', 1, ASPECT_MODES[next].label);
      return next;
    });
  }, [showHud]);

  const applySpeed = useCallback(
    async (nextSpeed: number) => {
      triggerLightHaptic();
      setSpeed(nextSpeed);
      if (!isYt) {
        try {
          await videoRef.current?.setRateAsync(nextSpeed, true);
        } catch {
          // Non-fatal
        }
      }
      showHud('info', 1, `${nextSpeed}x`);
    },
    [isYt, showHud]
  );

  const handleSelectQuality = useCallback(
    (next: PreferredVideoQuality) => {
      triggerLightHaptic();
      setPreferredQuality(next);
      setSettingsOpen(false);
      showHud(
        'info',
        1,
        next === 'saver'
          ? tr('Data Saver On', 'डेटा सेवर चालू')
          : next === 'hd'
          ? 'HD'
          : tr('Auto Quality', 'ऑटो क्वालिटी')
      );
    },
    [setPreferredQuality, showHud, tr]
  );

  const handleMinimize = useCallback(() => {
    triggerLightHaptic();
    const curSec = Math.floor(positionMs / 1000);
    if (fullscreen) exitFullscreen();
    if (onMinimize) {
      onMinimize(curSec, !playing, muted);
    }
  }, [positionMs, fullscreen, exitFullscreen, onMinimize, playing, muted]);

  const handleSurfaceTap = useCallback(
    (evt: GestureResponderEvent) => {
      if (locked) {
        setControlsVisible(true);
        scheduleHideControls();
        return;
      }
      const now = Date.now();
      const x = evt.nativeEvent.locationX;
      const w = Math.max(1, stageWidthRef.current);
      const side: 'left' | 'right' | 'center' =
        x < w * 0.34 ? 'left' : x > w * 0.66 ? 'right' : 'center';

      if (
        !isYt &&
        side !== 'center' &&
        lastTapRef.current.side === side &&
        now - lastTapRef.current.time < 280
      ) {
        lastTapRef.current = { time: 0, side: 'center' };
        triggerLightHaptic();
        if (rippleTimerRef.current) clearTimeout(rippleTimerRef.current);
        setSeekRipple(side);
        void seekByMs(side === 'left' ? -10_000 : 10_000);
        rippleTimerRef.current = setTimeout(() => setSeekRipple(null), 550);
        return;
      }

      lastTapRef.current = { time: now, side };
      setControlsVisible((v) => {
        const next = !v;
        if (next) scheduleHideControls();
        return next;
      });
    },
    [locked, isYt, seekByMs, scheduleHideControls]
  );

  // Vertical swipe gestures for Brightness (left) & In-App Volume (right)
  const gestureStartRef = useRef({ bright: 0.7, vol: 1, side: 'left' as 'left' | 'right' });
  const swipeResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (evt, g) => {
          if (locked || isWeb || settingsOpen) return false;
          const isVertical = Math.abs(g.dy) > Math.abs(g.dx) * 1.4 && Math.abs(g.dy) > 12;
          return isVertical;
        },
        onPanResponderGrant: (evt) => {
          const side: 'left' | 'right' =
            evt.nativeEvent.locationX < stageWidthRef.current / 2 ? 'left' : 'right';
          gestureStartRef.current = {
            bright: brightness ?? 0.7,
            vol: muted ? 0 : volume,
            side,
          };
        },
        onPanResponderMove: (_, g) => {
          const delta = -g.dy / Math.max(120, stageHeightRef.current * 0.75);
          if (gestureStartRef.current.side === 'left') {
            const nextB = Math.max(0.05, Math.min(1, gestureStartRef.current.bright + delta));
            setBrightness(nextB);
            void Brightness.setBrightnessAsync(nextB).catch(() => {});
            showHud('brightness', nextB, `${Math.round(nextB * 100)}%`);
          } else {
            if (isYt) {
              showHud(
                'info',
                1,
                tr('Use phone volume buttons for YouTube', 'YouTube के लिए फ़ोन वॉल्यूम बटन दबाएं')
              );
              return;
            }
            const nextV = Math.max(0, Math.min(1, gestureStartRef.current.vol + delta));
            setVolume(nextV);
            const nextMuted = nextV <= 0.02;
            setMuted(nextMuted);
            void videoRef.current?.setVolumeAsync(nextV).catch(() => {});
            void videoRef.current?.setIsMutedAsync(nextMuted).catch(() => {});
            showHud('volume', nextV, `${Math.round(nextV * 100)}%`);
          }
        },
      }),
    [locked, isWeb, settingsOpen, brightness, muted, volume, isYt, showHud, tr]
  );

  // Scrubber state
  const behindLiveEdge =
    isLive &&
    !isYt &&
    durationMs > 0 &&
    Math.max(playableMs, durationMs) - positionMs > 12_000;

  const progressRatio = scrubbing
    ? scrubRatio
    : durationMs > 0
    ? Math.max(0, Math.min(1, positionMs / durationMs))
    : 0;
  const bufferRatio =
    durationMs > 0 ? Math.max(0, Math.min(1, playableMs / durationMs)) : 0;

  const handleStatusUpdate = useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) {
        if (status.error) {
          triggerReconnect();
        }
        return;
      }
      if (loading) setLoading(false);
      if (reconnecting) setReconnecting(false);
      if (reconnectAttempt > 0) setReconnectAttempt(0);
      if (!scrubbing) {
        setPositionMs(status.positionMillis ?? 0);
      }
      setDurationMs(status.durationMillis ?? 0);
      setPlayableMs(status.playableDurationMillis ?? 0);
      setPlaying(Boolean(status.isPlaying));
    },
    [loading, reconnecting, reconnectAttempt, scrubbing, triggerReconnect]
  );

  const handleScrub = useCallback(
    async (evt: GestureResponderEvent, commit = false) => {
      if (isYt || durationMs <= 0) return;
      const ratio = Math.max(
        0,
        Math.min(1, evt.nativeEvent.locationX / Math.max(1, seekBarWidthRef.current))
      );
      setScrubRatio(ratio);
      if (commit) {
        const target = Math.floor(ratio * durationMs);
        setPositionMs(target);
        setScrubbing(false);
        try {
          await videoRef.current?.setPositionAsync(target);
        } catch {
          // Non-fatal
        }
      }
    },
    [isYt, durationMs]
  );

  const sortedMoments = useMemo(
    () =>
      moments
        .filter((m) => Number.isFinite(m.seconds) && m.seconds >= 0)
        .sort((a, b) => a.seconds - b.seconds),
    [moments]
  );

  const renderInner = (isModal = false) => {
    const boxStyle = isModal ? styles.modalVideoStage : [styles.stage, { height }];

    if (!effectiveUrl || failed) {
      return (
        <View style={boxStyle}>
          {posterUrl ? (
            <Image
              source={{ uri: posterUrl }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : null}
          <View style={styles.fallbackOverlay}>
            <Text style={styles.fallbackTitle}>
              {isOffline
                ? tr('No internet connection', 'इंटरनेट कनेक्शन नहीं है')
                : failed
                ? tr('Playback interrupted', 'वीडियो रुक गया')
                : tr('Stream URL unavailable', 'स्ट्रीम लिंक उपलब्ध नहीं है')}
            </Text>
            <View style={styles.fallbackBtns}>
              {effectiveUrl ? (
                <Pressable onPress={handleManualRetry} style={styles.retryBtn}>
                  <RefreshCw size={14} color={colors.white} />
                  <Text style={styles.externalBtnText}>{tr('Retry', 'पुनः प्रयास')}</Text>
                </Pressable>
              ) : null}
              {effectiveUrl ? (
                <Pressable
                  onPress={() => void Linking.openURL(effectiveUrl).catch(() => {})}
                  style={styles.externalBtn}
                >
                  <ExternalLink size={14} color={colors.white} />
                  <Text style={styles.externalBtnText}>
                    {tr('Open Externally', 'बाहर खोलें')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      );
    }

    return (
      <View
        style={boxStyle}
        onLayout={(e) => {
          stageWidthRef.current = e.nativeEvent.layout.width || 360;
          stageHeightRef.current = e.nativeEvent.layout.height || height;
        }}
        {...(!isYt ? swipeResponder.panHandlers : {})}
      >
        {/* Media Engine */}
        {isYt && embedUrl ? (
          isWeb ? (
            <View style={styles.fallbackOverlay}>
              <Text style={styles.fallbackTitle}>
                {tr('Open match stream in browser', 'ब्राउज़र में मैच स्ट्रीम खोलें')}
              </Text>
              <Pressable
                onPress={() => void Linking.openURL(effectiveUrl).catch(() => {})}
                style={styles.externalBtn}
              >
                <ExternalLink size={14} color={colors.white} />
                <Text style={styles.externalBtnText}>{tr('Watch Live', 'लाइव देखें')}</Text>
              </Pressable>
            </View>
          ) : (
            <WebView
              ref={webViewRef}
              key={`yt-${reloadNonce}-${ytSeekSeconds ?? 'live'}`}
              source={{ uri: embedUrl }}
              style={StyleSheet.absoluteFill}
              javaScriptEnabled
              domStorageEnabled
              allowsFullscreenVideo
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              onLoadEnd={() => setLoading(false)}
              onError={() => triggerReconnect()}
            />
          )
        ) : (
          <Video
            ref={videoRef}
            key={`hls-${reloadNonce}-${effectiveUrl}`}
            source={{ uri: effectiveUrl }}
            posterSource={posterUrl ? { uri: posterUrl } : undefined}
            usePoster={Boolean(posterUrl)}
            style={StyleSheet.absoluteFill}
            resizeMode={ASPECT_MODES[aspectIdx].mode}
            shouldPlay={playing}
            isLooping={loop}
            isMuted={muted}
            volume={volume}
            rate={speed}
            shouldCorrectPitch
            progressUpdateIntervalMillis={500}
            onLoadStart={() => setLoading(true)}
            onLoad={() => {
              setLoading(false);
              setReconnecting(false);
            }}
            onError={() => triggerReconnect()}
            onPlaybackStatusUpdate={handleStatusUpdate}
          />
        )}

        {/* Transparent tap layer for direct video (leaves YouTube iframe interactive unless locked) */}
        {!isYt ? (
          <Pressable style={StyleSheet.absoluteFill} onPress={handleSurfaceTap} />
        ) : locked ? (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              setControlsVisible(true);
              scheduleHideControls();
            }}
          />
        ) : null}

        {/* Loading / Reconnecting Pill */}
        {(loading || reconnecting) ? (
          <View pointerEvents="none" style={styles.loaderOverlay}>
            <ActivityIndicator size="large" color={colors.brand} />
            {reconnecting ? (
              <Text style={styles.reconnectingText}>
                {tr(
                  `Reconnecting (${reconnectAttempt + 1}/${MAX_RECONNECT_ATTEMPTS})...`,
                  `फिर से जुड़ रहा है (${reconnectAttempt + 1}/${MAX_RECONNECT_ATTEMPTS})...`
                )}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Double-Tap Seek Ripple Feedback */}
        {seekRipple ? (
          <View
            pointerEvents="none"
            style={[
              styles.rippleBadge,
              seekRipple === 'left' ? styles.rippleLeft : styles.rippleRight,
            ]}
          >
            {seekRipple === 'left' ? (
              <RotateCcw size={22} color={colors.white} />
            ) : (
              <RotateCw size={22} color={colors.white} />
            )}
            <Text style={styles.rippleText}>
              {seekRipple === 'left' ? '-10s' : '+10s'}
            </Text>
          </View>
        ) : null}

        {/* Brightness / Volume / Info HUD */}
        {hudType ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.hudCard, { opacity: hudOpacity }]}
          >
            {hudType === 'brightness' ? (
              <Sun size={18} color={colors.amber} />
            ) : hudType === 'volume' ? (
              hudValue <= 0.02 ? (
                <VolumeX size={18} color={colors.white} />
              ) : (
                <Volume2 size={18} color={colors.white} />
              )
            ) : (
              <Sparkles size={15} color={colors.brand} />
            )}
            {hudType !== 'info' ? (
              <View style={styles.hudTrack}>
                <View style={[styles.hudFill, { width: `${Math.round(hudValue * 100)}%` }]} />
              </View>
            ) : null}
            <Text style={styles.hudLabel}>{hudText}</Text>
          </Animated.View>
        ) : null}

        {/* Locked Mode Floating Unlock Chip */}
        {locked ? (
          controlsVisible ? (
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setLocked(false);
                scheduleHideControls();
              }}
              style={styles.unlockChip}
              accessibilityLabel="Unlock player controls"
            >
              <Unlock size={15} color={colors.white} />
              <Text style={styles.unlockText}>{tr('Tap to Unlock', 'अनलॉक करें')}</Text>
            </Pressable>
          ) : null
        ) : (
          <>
            {/* Always-lightweight Live Score & Status Corner Pill (when chrome hidden in fullscreen) */}
            {!controlsVisible && (isLive || scoreText) && isModal ? (
              <View pointerEvents="none" style={styles.miniCornerScore}>
                {isLive ? <View style={styles.liveDot} /> : null}
                {scoreText ? (
                  <Text style={styles.miniCornerScoreText} numberOfLines={1}>
                    {scoreText}
                  </Text>
                ) : (
                  <Text style={styles.miniCornerScoreText}>LIVE</Text>
                )}
              </View>
            ) : null}

            {/* Top Chrome Bar */}
            {controlsVisible || isYt ? (
              <View style={[styles.topBar, isModal && styles.topBarModal]}>
                <View style={styles.topLeft}>
                  {isLive ? (
                    <View style={styles.liveBadge}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveBadgeText}>LIVE</Text>
                    </View>
                  ) : isReplay ? (
                    <View style={styles.replayBadge}>
                      <RefreshCw size={11} color={colors.white} />
                      <Text style={styles.replayBadgeText}>REPLAY</Text>
                    </View>
                  ) : null}
                  {scoreText && isModal ? (
                    <View style={styles.scorePill}>
                      <Text style={styles.scorePillText} numberOfLines={1}>
                        {scoreText}
                      </Text>
                    </View>
                  ) : title && isModal ? (
                    <Text style={styles.modalTitleText} numberOfLines={1}>
                      {title}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.topRight}>
                  {isCellular && hasSaverVariant && preferredQuality !== 'saver' ? (
                    <Pressable
                      onPress={() => handleSelectQuality('saver')}
                      style={styles.saverHintBtn}
                      accessibilityLabel="Switch to Data Saver"
                    >
                      <Wifi size={12} color={colors.amber} />
                      <Text style={styles.saverHintText}>{tr('Saver', 'सेवर')}</Text>
                    </Pressable>
                  ) : null}

                  {isModal ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setLocked(true);
                        setControlsVisible(true);
                        scheduleHideControls();
                      }}
                      style={styles.iconBtn}
                      accessibilityLabel="Lock screen controls"
                    >
                      <Lock size={14} color={colors.white} />
                    </Pressable>
                  ) : null}

                  {showMinimizeButton && onMinimize && isModal ? (
                    <Pressable
                      onPress={handleMinimize}
                      style={styles.iconBtn}
                      accessibilityLabel="Minimize to floating mini-player"
                    >
                      <PictureInPicture2 size={14} color={colors.white} />
                    </Pressable>
                  ) : null}

                  {showFullscreenButton ? (
                    <Pressable
                      onPress={isModal ? exitFullscreen : enterFullscreen}
                      style={styles.iconBtn}
                      accessibilityLabel={isModal ? 'Exit fullscreen' : 'Enter fullscreen'}
                    >
                      {isModal ? (
                        <Minimize2 size={15} color={colors.white} />
                      ) : (
                        <Maximize2 size={14} color={colors.white} />
                      )}
                    </Pressable>
                  ) : null}

                  {!isYt ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setSettingsOpen(true);
                      }}
                      style={styles.hdPillBtn}
                      accessibilityLabel="Video quality"
                    >
                      <Text style={styles.hdPillText}>
                        {preferredQuality === 'saver' || dataSaver ? 'SD' : 'HD'}
                      </Text>
                    </Pressable>
                  ) : null}

                  {onClose && !isModal ? (
                    <Pressable
                      onPress={onClose}
                      style={styles.iconBtn}
                      accessibilityLabel="Close player"
                    >
                      <X size={15} color={colors.white} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* Center Transport Controls for direct HLS/MP4 */}
            {!isYt && controlsVisible ? (
              <View pointerEvents="box-none" style={styles.centerControls}>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    void seekByMs(-10_000);
                  }}
                  style={styles.seekCircle}
                  accessibilityLabel="Rewind 10 seconds"
                >
                  <RotateCcw size={18} color={colors.white} />
                  <Text style={styles.seekCircleLabel}>10</Text>
                </Pressable>
                <Pressable
                  onPress={() => void togglePlay()}
                  style={styles.playMainCircle}
                  accessibilityLabel={playing ? 'Pause' : 'Play'}
                >
                  {playing ? (
                    <Pause size={24} color={colors.white} fill={colors.white} />
                  ) : (
                    <Play size={24} color={colors.white} fill={colors.white} />
                  )}
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    void seekByMs(10_000);
                  }}
                  style={styles.seekCircle}
                  accessibilityLabel="Forward 10 seconds"
                >
                  <RotateCw size={18} color={colors.white} />
                  <Text style={styles.seekCircleLabel}>10</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Bottom Controls Bar for HLS/MP4 */}
            {!isYt && controlsVisible ? (
              <View style={[styles.bottomBar, isModal && styles.bottomBarModal]}>
                {/* Key Moments strip inside fullscreen */}
                {isModal && sortedMoments.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.momentsRail}
                  >
                    {sortedMoments.map((m) => (
                      <Pressable
                        key={m.id}
                        onPress={() => void jumpToSeconds(m.seconds)}
                        style={styles.momentChip}
                      >
                        <Text style={styles.momentTime}>{formatTime(m.seconds * 1000)}</Text>
                        <Text style={styles.momentLabel} numberOfLines={1}>
                          {m.label}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : null}

                {/* Scrubber with Key Moment markers */}
                {durationMs > 0 ? (
                  <View
                    style={styles.scrubberHit}
                    onLayout={(e) => {
                      seekBarWidthRef.current = e.nativeEvent.layout.width || 1;
                    }}
                    onStartShouldSetResponder={() => true}
                    onResponderGrant={(e) => {
                      setScrubbing(true);
                      void handleScrub(e, false);
                    }}
                    onResponderMove={(e) => void handleScrub(e, false)}
                    onResponderRelease={(e) => void handleScrub(e, true)}
                  >
                    <View style={styles.scrubberTrack}>
                      <View
                        style={[
                          styles.scrubberBuffer,
                          { width: `${Math.round(bufferRatio * 100)}%` },
                        ]}
                      />
                      <View
                        style={[
                          styles.scrubberFill,
                          { width: `${Math.round(progressRatio * 100)}%` },
                        ]}
                      />
                      {sortedMoments.map((m) => {
                        const pct = Math.max(
                          0,
                          Math.min(100, (m.seconds * 1000 * 100) / durationMs)
                        );
                        return (
                          <View
                            key={m.id}
                            style={[styles.momentDot, { left: `${pct}%` }]}
                          />
                        );
                      })}
                      <View
                        style={[
                          styles.scrubberThumb,
                          { left: `${Math.round(progressRatio * 100)}%` },
                        ]}
                      />
                    </View>
                  </View>
                ) : null}

                <View style={styles.bottomActionsRow}>
                  <View style={styles.bottomLeft}>
                    <Pressable
                      onPress={() => void togglePlay()}
                      hitSlop={8}
                      accessibilityLabel={playing ? 'Pause' : 'Play'}
                    >
                      {playing ? (
                        <Pause size={17} color={colors.white} fill={colors.white} />
                      ) : (
                        <Play size={17} color={colors.white} fill={colors.white} />
                      )}
                    </Pressable>
                    {behindLiveEdge ? (
                      <Pressable onPress={() => void goLive()} style={styles.goLiveBtn}>
                        <View style={styles.liveDot} />
                        <Text style={styles.goLiveText}>GO LIVE</Text>
                      </Pressable>
                    ) : isLive && durationMs === 0 ? (
                      <Text style={styles.timeText}>{tr('LIVE EDGE', 'लाइव')}</Text>
                    ) : (
                      <Text style={styles.timeText}>
                        {formatTime(positionMs)} / {formatTime(durationMs)}
                      </Text>
                    )}
                  </View>

                  <View style={styles.bottomRight}>
                    {speed !== 1 ? (
                      <Pressable
                        onPress={() => setSettingsOpen(true)}
                        style={styles.miniPill}
                      >
                        <Text style={styles.miniPillText}>{speed}x</Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => void toggleMute()}
                      hitSlop={8}
                      accessibilityLabel={muted ? 'Unmute' : 'Mute'}
                    >
                      {muted ? (
                        <VolumeX size={17} color={colors.white} />
                      ) : (
                        <Volume2 size={17} color={colors.white} />
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setSettingsOpen(true);
                      }}
                      hitSlop={8}
                      accessibilityLabel="Playback settings"
                    >
                      <Settings2 size={16} color={colors.white} />
                    </Pressable>
                    {isModal ? (
                      <Pressable
                        onPress={cycleAspect}
                        style={styles.miniPill}
                        accessibilityLabel="Change video aspect ratio"
                      >
                        <Scan size={11} color={colors.white} />
                        <Text style={styles.miniPillText}>
                          {ASPECT_MODES[aspectIdx].label}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>
            ) : null}

            {/* YouTube Fullscreen Key Moments quick-jump rail */}
            {isYt && isModal && sortedMoments.length > 0 ? (
              <View style={styles.ytMomentsBar}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.momentsRail}
                >
                  {sortedMoments.map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => void jumpToSeconds(m.seconds)}
                      style={styles.momentChip}
                    >
                      <Text style={styles.momentTime}>{formatTime(m.seconds * 1000)}</Text>
                      <Text style={styles.momentLabel} numberOfLines={1}>
                        {m.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </>
        )}

        {/* Quality / Data Saver & Speed Settings Sheet */}
        <Modal
          visible={settingsOpen}
          transparent
          animationType="fade"
          supportedOrientations={['portrait', 'landscape']}
          onRequestClose={() => setSettingsOpen(false)}
        >
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setSettingsOpen(false)}
          >
            <Pressable style={styles.sheetCard} onPress={() => {}}>
              <View style={styles.sheetHeader}>
                <View style={styles.sheetTitleRow}>
                  <Gauge size={16} color={colors.brand} />
                  <Text style={styles.sheetTitle}>
                    {tr('Playback Settings', 'प्लेबैक सेटिंग्स')}
                  </Text>
                </View>
                <Pressable onPress={() => setSettingsOpen(false)} hitSlop={8}>
                  <X size={18} color={colors.muted} />
                </Pressable>
              </View>

              <Text style={styles.sheetSectionLabel}>
                {tr('Stream Quality', 'वीडियो क्वालिटी')}
              </Text>
              <View style={styles.sheetRow}>
                {([
                  { key: 'auto', label: tr('Auto', 'ऑटो') },
                  { key: 'hd', label: 'HD' },
                  { key: 'saver', label: tr('Data Saver', 'डेटा सेवर') },
                ] as const).map((opt) => {
                  const active = preferredQuality === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => handleSelectQuality(opt.key)}
                      style={[styles.sheetChip, active && styles.sheetChipActive]}
                    >
                      <Text
                        style={[
                          styles.sheetChipText,
                          active && styles.sheetChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {!hasSaverVariant ? (
                <Text style={styles.sheetHint}>
                  {tr(
                    'Single source stream provided — Data Saver saves bandwidth when alternate streams exist.',
                    'इस मैच के लिए एक ही स्ट्रीम सोर्स उपलब्ध है।'
                  )}
                </Text>
              ) : null}

              {!isLive ? (
                <>
                  <Text style={styles.sheetSectionLabel}>
                    {tr('Playback Speed', 'प्लेबैक स्पीड')}
                  </Text>
                  <View style={styles.sheetRow}>
                    {SPEED_OPTIONS.map((sp) => {
                      const active = speed === sp;
                      return (
                        <Pressable
                          key={sp}
                          onPress={() => void applySpeed(sp)}
                          style={[styles.sheetChip, active && styles.sheetChipActive]}
                        >
                          <Text
                            style={[
                              styles.sheetChipText,
                              active && styles.sheetChipTextActive,
                            ]}
                          >
                            {sp}x
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    );
  };

  return (
    <View style={styles.wrapper}>
      {!fullscreen ? renderInner(false) : null}

      <Modal
        visible={fullscreen}
        animationType="fade"
        statusBarTranslucent
        supportedOrientations={['landscape', 'portrait']}
        onRequestClose={exitFullscreen}
      >
        <View style={styles.modalRoot}>{renderInner(true)}</View>
      </Modal>
    </View>
  );
}

export interface VideoPlayerModalProps {
  visible: boolean;
  url: string;
  posterUrl?: string;
  title?: string;
  loop?: boolean;
  onClose: () => void;
}

export function VideoPlayerModal({
  visible,
  url,
  posterUrl,
  title,
  loop = false,
  onClose,
}: VideoPlayerModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <View style={styles.modalTopBar}>
          <Text style={styles.modalTitle} numberOfLines={1}>
            {title || 'Video Player'}
          </Text>
          <View style={styles.modalActions}>
            {url ? (
              <Pressable
                onPress={() => void Linking.openURL(url).catch(() => {})}
                style={styles.modalIconBtn}
                accessibilityLabel="Open externally"
              >
                <ExternalLink size={17} color={colors.white} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={onClose}
              style={styles.modalIconBtn}
              accessibilityLabel="Close video"
            >
              <X size={21} color={colors.white} />
            </Pressable>
          </View>
        </View>
        {visible && url ? (
          <InAppVideoPlayer
            url={url}
            posterUrl={posterUrl}
            title={title}
            autoPlay
            loop={loop}
            showFullscreenButton={false}
          />
        ) : null}
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    wrapper: {
      width: '100%',
      position: 'relative',
    },
    stage: {
      width: '100%',
      backgroundColor: colors.black,
      overflow: 'hidden',
      position: 'relative',
      justifyContent: 'center',
    },
    modalVideoStage: {
      flex: 1,
      width: '100%',
      backgroundColor: colors.black,
      justifyContent: 'center',
    },
    loaderOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.scrim,
      gap: 8,
    },
    reconnectingText: {
      color: colors.white,
      fontSize: 12,
      fontWeight: '700',
    },
    rippleBadge: {
      position: 'absolute',
      top: '38%',
      alignItems: 'center',
      justifyContent: 'center',
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    rippleLeft: { left: 28 },
    rippleRight: { right: 28 },
    rippleText: {
      color: colors.white,
      fontSize: 11,
      fontWeight: '800',
      marginTop: 2,
    },
    hudCard: {
      position: 'absolute',
      alignSelf: 'center',
      top: '34%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    hudTrack: {
      width: 76,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.glassBorder,
      overflow: 'hidden',
    },
    hudFill: {
      height: '100%',
      backgroundColor: colors.brand,
    },
    hudLabel: {
      color: colors.white,
      fontSize: 12,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    unlockChip: {
      position: 'absolute',
      alignSelf: 'center',
      bottom: 24,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    unlockText: {
      color: colors.white,
      fontSize: 12,
      fontWeight: '800',
    },
    miniCornerScore: {
      position: 'absolute',
      top: 16,
      left: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    miniCornerScoreText: {
      color: colors.white,
      fontSize: 11,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    topBar: {
      position: 'absolute',
      top: 8,
      left: 10,
      right: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      zIndex: 12,
    },
    topBarModal: {
      top: 16,
      left: 20,
      right: 20,
    },
    topLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    topRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    liveBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 5,
      backgroundColor: colors.live,
    },
    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.white,
    },
    liveBadgeText: {
      color: colors.white,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.6,
    },
    replayBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    replayBadgeText: {
      color: colors.white,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.7,
    },
    hdPillBtn: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    hdPillText: {
      color: colors.white,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    scorePill: {
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 6,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.brand,
      maxWidth: 210,
    },
    scorePillText: {
      color: colors.white,
      fontSize: 11,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    modalTitleText: {
      flex: 1,
      color: colors.white,
      fontSize: 13,
      fontWeight: '800',
    },
    iconBtn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.glassBg,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    saverHintBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 12,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.amber,
    },
    saverHintText: {
      color: colors.amber,
      fontSize: 10,
      fontWeight: '800',
    },
    centerControls: {
      position: 'absolute',
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 28,
      zIndex: 10,
    },
    playMainCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: 0.92,
    },
    seekCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.glassBg,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    seekCircleLabel: {
      color: colors.white,
      fontSize: 8,
      fontWeight: '800',
      marginTop: -2,
    },
    bottomBar: {
      position: 'absolute',
      left: 10,
      right: 10,
      bottom: 8,
      gap: 6,
      zIndex: 12,
    },
    bottomBarModal: {
      left: 20,
      right: 20,
      bottom: 16,
    },
    momentsRail: {
      gap: 6,
      paddingBottom: 2,
    },
    momentChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.brand,
      maxWidth: 160,
    },
    momentTime: {
      color: colors.brand,
      fontSize: 10,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    momentLabel: {
      color: colors.white,
      fontSize: 10,
      fontWeight: '700',
      flexShrink: 1,
    },
    ytMomentsBar: {
      position: 'absolute',
      left: 20,
      right: 20,
      bottom: 44,
      zIndex: 15,
    },
    scrubberHit: {
      height: 22,
      justifyContent: 'center',
    },
    scrubberTrack: {
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.glassBorder,
      position: 'relative',
      justifyContent: 'center',
    },
    scrubberBuffer: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      borderRadius: 2,
      backgroundColor: colors.white,
      opacity: 0.42,
    },
    scrubberFill: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      borderRadius: 2,
      backgroundColor: colors.brand,
    },
    momentDot: {
      position: 'absolute',
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.amber,
      marginLeft: -3,
    },
    scrubberThumb: {
      position: 'absolute',
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.brand,
      borderWidth: 1.5,
      borderColor: colors.white,
      marginLeft: -6,
    },
    bottomActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    bottomLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    bottomRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    timeText: {
      color: colors.white,
      fontSize: 11,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    goLiveBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 5,
      backgroundColor: colors.live,
    },
    goLiveText: {
      color: colors.white,
      fontSize: 10,
      fontWeight: '900',
    },
    miniPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    miniPillText: {
      color: colors.white,
      fontSize: 10,
      fontWeight: '800',
    },
    fallbackOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.overlay,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      padding: 16,
    },
    fallbackTitle: {
      color: colors.white,
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
    fallbackBtns: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    retryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 10,
    },
    externalBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.brand,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 10,
    },
    externalBtnText: {
      color: colors.white,
      fontSize: 12,
      fontWeight: '800',
    },
    sheetBackdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    sheetCard: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: colors.surfaceElevated,
      borderRadius: 18,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    sheetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sheetTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    sheetTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '800',
    },
    sheetSectionLabel: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    sheetRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    sheetChip: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 9,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sheetChipActive: {
      backgroundColor: colors.brand,
      borderColor: colors.brand,
    },
    sheetChipText: {
      color: colors.textBody,
      fontSize: 12,
      fontWeight: '700',
    },
    sheetChipTextActive: {
      color: colors.white,
    },
    sheetHint: {
      color: colors.muted,
      fontSize: 11,
      lineHeight: 16,
    },
    modalRoot: {
      flex: 1,
      backgroundColor: colors.black,
      justifyContent: 'center',
    },
    modalTopBar: {
      position: 'absolute',
      top: 40,
      left: 14,
      right: 14,
      zIndex: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    modalTitle: {
      flex: 1,
      color: colors.white,
      fontSize: 14,
      fontWeight: '800',
    },
    modalActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    modalIconBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.glassBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  VideoOff,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { StreamingProvider } from '../../types/index.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export type PlayerPlaybackSignal = 'ok' | 'buffering' | 'reconnecting' | 'error' | 'idle';

export interface PlayerQualityOption {
  id: string;
  label: string;
}

export interface PlayerPlaybackState {
  playing: boolean;
  buffering?: boolean;
  ended?: boolean;
  unstarted?: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  seekableStart?: number;
  seekableEnd?: number;
  bufferedFraction?: number;
  isSeekable?: boolean;
  ready: boolean;
  liveEdgeOffsetSeconds: number;
  atLiveEdge: boolean;
  playbackRate?: number;
  availablePlaybackRates?: number[];
  qualityLabel?: string;
  availableQualities?: PlayerQualityOption[];
  errorMessage?: string | null;
  errorCode?: number | null;
  supportsNativePip?: boolean;
}

export interface LiveStreamPlayerController {
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  mute: () => void;
  unMute: () => void;
  toggleMute: () => void;
  setVolume: (volPct: number) => void;
  seekBy: (deltaSeconds: number) => void;
  seekTo: (seconds: number) => void;
  jumpToLive: () => void;
  retry?: () => void;
  setPlaybackRate?: (rate: number) => void;
  setQuality?: (qualityId: string) => void;
  toggleNativePip?: () => Promise<boolean>;
}

interface LiveStreamPlayerProps {
  provider: StreamingProvider;
  youtubeVideoId: string;
  mediamtxPlaybackUrl?: string;
  mediamtxWebrtcUrl?: string;
  title?: string;
  isLiveStream?: boolean;
  autoplay?: boolean;
  startSeconds?: number | null;
  jumpKey?: number;
  lowDataMode?: boolean;
  videoDisabled?: boolean;
  controlsVisible?: boolean;
  useNativeYtControls?: boolean;
  onEnableVideo?: () => void;
  switchingBanner?: boolean;
  onPlaybackHealthChange?: (signal: PlayerPlaybackSignal) => void;
  onPlaybackStateChange?: (state: PlayerPlaybackState) => void;
  onControllerReady?: (controller: LiveStreamPlayerController | null) => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo?: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoLoadedFraction?: () => number;
  getPlayerState: () => number;
  getPlaybackRate?: () => number;
  setPlaybackRate?: (rate: number) => void;
  getAvailablePlaybackRates?: () => number[];
  getPlaybackQuality?: () => string;
  setPlaybackQuality?: (quality: string) => void;
  getAvailableQualityLevels?: () => string[];
  getIframe?: () => HTMLIFrameElement;
  destroy: () => void;
}

interface YTApiNamespace {
  Player: new (
    el: HTMLElement | string,
    options: {
      videoId: string;
      host?: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number | undefined>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
        onError?: (event: { target: YTPlayerInstance; data: number }) => void;
        onPlaybackRateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
        onPlaybackQualityChange?: (event: { target: YTPlayerInstance; data: string }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTApiNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const VALID_YT_ID = /^[a-zA-Z0-9_-]{11}$/;

const YT_QUALITY_LABELS: Record<string, string> = {
  highres: '4K+',
  hd2160: '2160p',
  hd1440: '1440p',
  hd1080: '1080p',
  hd720: '720p',
  large: '480p',
  medium: '360p',
  small: '240p',
  tiny: '144p',
  auto: 'Auto',
};

let ytApiPromise: Promise<YTApiNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTApiNamespace> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('YouTube API unavailable outside browser'));
  }
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTApiNamespace>((resolve, reject) => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      ytApiPromise = null;
      reject(new Error('Timed out loading YouTube Player API'));
    }, 12000);

    const finish = (yt: YTApiNamespace) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(yt);
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      ytApiPromise = null;
      reject(err);
    };

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {
        // Ignore previous handler error
      }
      if (window.YT && typeof window.YT.Player === 'function') {
        finish(window.YT);
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src^="https://www.youtube.com/iframe_api"]'
    );
    if (existingScript) {
      const poll = window.setInterval(() => {
        if (window.YT && typeof window.YT.Player === 'function') {
          window.clearInterval(poll);
          finish(window.YT);
        }
      }, 100);
      window.setTimeout(() => window.clearInterval(poll), 12000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => fail(new Error('Failed to load YouTube Player API script'));
    document.head.appendChild(script);
  });

  return ytApiPromise;
}

function describeYouTubeError(code: number | null, isHi: boolean): string {
  switch (code) {
    case 2:
      return isHi
        ? 'अमान्य YouTube वीडियो ID है।'
        : 'Invalid YouTube video ID for this stream.';
    case 5:
      return isHi
        ? 'HTML5 प्लेयर में वीडियो चलाने में समस्या आई।'
        : 'HTML5 player encountered a playback error.';
    case 100:
      return isHi
        ? 'यह वीडियो हटाया गया है या निजी है।'
        : 'This broadcast video is unavailable or set to private.';
    case 101:
    case 150:
      return isHi
        ? 'ब्रॉडकास्टर ने बाहरी वेबसाइट पर एम्बेड प्लेबैक बंद किया है। नीचे YouTube पर देखें।'
        : 'Video owner disabled embedded playback. Use Watch on YouTube below.';
    default:
      return isHi
        ? 'YouTube स्ट्रीम लोड करने में त्रुटि हुई।'
        : 'Unable to load YouTube broadcast stream.';
  }
}

export const LiveStreamPlayer = React.memo(
  function LiveStreamPlayer({
    provider,
    youtubeVideoId,
    mediamtxPlaybackUrl = '',
    mediamtxWebrtcUrl = '',
    title = 'MaidanLive Broadcast',
    isLiveStream = false,
    autoplay = false,
    startSeconds = null,
    jumpKey = 0,
    lowDataMode = false,
    videoDisabled = false,
    controlsVisible = true,
    useNativeYtControls = true,
    onEnableVideo,
    switchingBanner = false,
    onPlaybackHealthChange,
    onPlaybackStateChange,
    onControllerReady,
  }: LiveStreamPlayerProps) {
    const { t, language } = useLanguage();
    const isHi = language === 'hi';

    const [ytReady, setYtReady] = useState(false);
    const [ytErrorCode, setYtErrorCode] = useState<number | null>(null);
    const [ytErrorMsg, setYtErrorMsg] = useState<string | null>(null);
    const [ytRetrySeed, setYtRetrySeed] = useState(0);
    const [posterUnlocked, setPosterUnlocked] = useState(!lowDataMode);

    const [mtxError, setMtxError] = useState<string | null>(null);
    const [mtxBuffering, setMtxBuffering] = useState(false);
    const [mtxReconnecting, setMtxReconnecting] = useState(false);
    const [mtxMode, setMtxMode] = useState<'hls' | 'webrtc'>('hls');
    const [mtxRetrySeed, setMtxRetrySeed] = useState(0);

    const [muted, setMuted] = useState(false);
    const [volume, setVolumeState] = useState(100);
    const [playing, setPlaying] = useState(false);
    const [buffering, setBuffering] = useState(false);
    const [ended, setEnded] = useState(false);
    const [unstarted, setUnstarted] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [seekableStart, setSeekableStart] = useState(0);
    const [seekableEnd, setSeekableEnd] = useState(0);
    const [bufferedFraction, setBufferedFraction] = useState(0);
    const [isSeekable, setIsSeekable] = useState(false);
    const [liveEdgeOffsetSeconds, setLiveEdgeOffsetSeconds] = useState(0);
    const [atLiveEdge, setAtLiveEdge] = useState(true);
    const [playbackRate, setPlaybackRateState] = useState(1);
    const [availablePlaybackRates, setAvailablePlaybackRates] = useState<number[]>([1]);
    const [qualityLabel, setQualityLabel] = useState('Auto');
    const [availableQualities, setAvailableQualities] = useState<PlayerQualityOption[]>([]);
    const [isOnline, setIsOnline] = useState(
      typeof navigator !== 'undefined' ? navigator.onLine : true
    );

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const hlsInstanceRef = useRef<Hls | null>(null);
    const ytContainerRef = useRef<HTMLDivElement | null>(null);
    const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
    const pendingYtActionsRef = useRef<Array<(player: YTPlayerInstance) => void>>([]);
    const lastAppliedJumpKeyRef = useRef<number>(jumpKey);
    const autoRetryCountRef = useRef(0);
    const mediaRecoverCountRef = useRef(0);
    const isLiveStreamRef = useRef(isLiveStream);
    isLiveStreamRef.current = isLiveStream;
    const isHiRef = useRef(isHi);
    isHiRef.current = isHi;

    const playbackRef = useRef({
      playing: false,
      muted: false,
      volume: 100,
      currentTime: 0,
      duration: 0,
      seekableStart: 0,
      seekableEnd: 0,
      isSeekable: false,
    });
    playbackRef.current = {
      playing,
      muted,
      volume,
      currentTime,
      duration,
      seekableStart,
      seekableEnd,
      isSeekable,
    };

    const onHealthChangeRef = useRef(onPlaybackHealthChange);
    onHealthChangeRef.current = onPlaybackHealthChange;
    const onStateChangeRef = useRef(onPlaybackStateChange);
    onStateChangeRef.current = onPlaybackStateChange;
    const onControllerReadyRef = useRef(onControllerReady);
    onControllerReadyRef.current = onControllerReady;

    const validYouTube = Boolean(youtubeVideoId && VALID_YT_ID.test(youtubeVideoId.trim()));
    const normalizedYtId = validYouTube ? youtubeVideoId.trim() : '';

    const supportsNativePip = Boolean(
      provider === 'mediamtx' &&
        typeof document !== 'undefined' &&
        (document as Document & { pictureInPictureEnabled?: boolean }).pictureInPictureEnabled
    );

    useEffect(() => {
      onStateChangeRef.current?.({
        playing,
        buffering,
        ended,
        unstarted,
        muted,
        volume,
        currentTime,
        duration,
        seekableStart,
        seekableEnd,
        bufferedFraction,
        isSeekable,
        ready: provider === 'mediamtx' ? Boolean(videoRef.current && !mtxError) : ytReady,
        liveEdgeOffsetSeconds,
        atLiveEdge,
        playbackRate,
        availablePlaybackRates,
        qualityLabel,
        availableQualities,
        errorMessage: provider === 'mediamtx' ? mtxError : ytErrorMsg,
        errorCode: provider === 'youtube' ? ytErrorCode : null,
        supportsNativePip,
      });
    }, [
      playing,
      buffering,
      ended,
      unstarted,
      muted,
      volume,
      currentTime,
      duration,
      seekableStart,
      seekableEnd,
      bufferedFraction,
      isSeekable,
      provider,
      ytReady,
      mtxError,
      liveEdgeOffsetSeconds,
      atLiveEdge,
      playbackRate,
      availablePlaybackRates,
      qualityLabel,
      availableQualities,
      ytErrorMsg,
      ytErrorCode,
      supportsNativePip,
    ]);

    useEffect(() => {
      const onOnline = () => {
        setIsOnline(true);
        if (provider === 'mediamtx') {
          setMtxReconnecting(true);
          setMtxRetrySeed((s) => s + 1);
        } else if (ytErrorMsg) {
          setYtErrorCode(null);
          setYtErrorMsg(null);
          setYtRetrySeed((s) => s + 1);
        }
      };
      const onOffline = () => setIsOnline(false);
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      return () => {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      };
    }, [provider, ytErrorMsg]);

    useEffect(() => {
      setPosterUnlocked(!lowDataMode);
    }, [lowDataMode]);

    useEffect(() => {
      if (videoRef.current) {
        videoRef.current.muted = muted;
      }
    }, [muted]);

    const runYouTubeAction = useCallback((fn: (player: YTPlayerInstance) => void) => {
      const player = ytPlayerRef.current;
      if (player) {
        try {
          fn(player);
        } catch {
          // Ignore transient YT API calls during teardown
        }
      } else {
        pendingYtActionsRef.current.push(fn);
      }
    }, []);

    const syncYouTubeTelemetry = useCallback((player: YTPlayerInstance) => {
      try {
        const pState = player.getPlayerState();
        setPlaying(pState === 1);
        setBuffering(pState === 3);
        setEnded(pState === 0);
        setUnstarted(pState === -1 || pState === 5);

        const isMuted = Boolean(player.isMuted?.());
        setMuted(isMuted);

        const vol = player.getVolume?.();
        if (typeof vol === 'number' && Number.isFinite(vol)) {
          setVolumeState(Math.max(0, Math.min(100, Math.round(vol))));
        }

        const cur = Number(player.getCurrentTime?.() || 0);
        const dur = Number(player.getDuration?.() || 0);
        const loaded = Number(player.getVideoLoadedFraction?.() || 0);

        if (Number.isFinite(cur) && cur >= 0) {
          setCurrentTime(cur);
        }
        if (Number.isFinite(dur) && dur >= 0) {
          setDuration(dur);
          setSeekableStart(0);
          setSeekableEnd(dur);
        }
        if (Number.isFinite(loaded)) {
          setBufferedFraction(Math.max(0, Math.min(1, loaded)));
        }

        const live = isLiveStreamRef.current;
        if (live) {
          const canDvr = Number.isFinite(dur) && dur > 20;
          setIsSeekable(canDvr);
          if (canDvr) {
            const offset = Math.max(0, Math.round(dur - cur));
            setLiveEdgeOffsetSeconds(offset);
            setAtLiveEdge(offset <= 10);
          } else {
            setLiveEdgeOffsetSeconds(0);
            setAtLiveEdge(true);
          }
        } else {
          setIsSeekable(Number.isFinite(dur) && dur > 0);
          setLiveEdgeOffsetSeconds(0);
          setAtLiveEdge(true);
        }

        const rate = player.getPlaybackRate?.();
        if (typeof rate === 'number' && Number.isFinite(rate)) {
          setPlaybackRateState(rate);
        }
        const rates = player.getAvailablePlaybackRates?.();
        if (Array.isArray(rates) && rates.length > 0) {
          setAvailablePlaybackRates(rates);
        }

        const q = player.getPlaybackQuality?.();
        if (q) {
          setQualityLabel(YT_QUALITY_LABELS[q] || q);
        }
        const levels = player.getAvailableQualityLevels?.();
        if (Array.isArray(levels) && levels.length > 1) {
          setAvailableQualities(
            levels.map((id) => ({
              id,
              label: YT_QUALITY_LABELS[id] || id,
            }))
          );
        }
      } catch {
        // Player may be mid-destroy
      }
    }, []);

    // Official YouTube IFrame Player API lifecycle (single instance per active video)
    useEffect(() => {
      if (provider !== 'youtube' || videoDisabled || !validYouTube || !posterUnlocked) {
        return;
      }
      const container = ytContainerRef.current;
      if (!container) return;

      let cancelled = false;
      let pollId: number | null = null;
      let autoplayVerifyId: number | null = null;
      let playerInstance: YTPlayerInstance | null = null;

      setYtReady(false);
      setYtErrorCode(null);
      setYtErrorMsg(null);
      setBuffering(true);
      setEnded(false);
      setUnstarted(true);
      setPlaying(false);
      setAvailableQualities([]);

      const initialStart =
        typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
          ? Math.floor(startSeconds)
          : undefined;
      const shouldAutoplay = Boolean(autoplay || initialStart !== undefined);

      loadYouTubeIframeApi()
        .then((YT) => {
          if (cancelled || !ytContainerRef.current) return;

          ytContainerRef.current.innerHTML = '';
          const host = document.createElement('div');
          host.className = 'w-full h-full';
          ytContainerRef.current.appendChild(host);

          playerInstance = new YT.Player(host, {
            videoId: normalizedYtId,
            host: 'https://www.youtube-nocookie.com',
            width: '100%',
            height: '100%',
            playerVars: {
              enablejsapi: 1,
              controls: useNativeYtControls ? 1 : 0,
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
              iv_load_policy: 3,
              fs: useNativeYtControls ? 1 : 0,
              disablekb: useNativeYtControls ? 0 : 1,
              autoplay: shouldAutoplay ? 1 : 0,
              start: initialStart,
              origin: typeof window !== 'undefined' ? window.location.origin : undefined,
            },
            events: {
              onReady: (ev) => {
                if (cancelled) {
                  try {
                    ev.target.destroy();
                  } catch {
                    // ignore
                  }
                  return;
                }
                const p = ev.target;
                ytPlayerRef.current = p;

                try {
                  const iframe = p.getIframe?.();
                  if (iframe) {
                    iframe.className = 'w-full h-full border-0 block';
                    iframe.title = title;
                    iframe.setAttribute(
                      'allow',
                      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                    );
                    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                    iframe.setAttribute('allowfullscreen', '');
                  }
                } catch {
                  // Ignore iframe attribute setup failure
                }

                setYtReady(true);
                setBuffering(false);

                // Flush any user commands triggered while API was still initializing
                if (pendingYtActionsRef.current.length > 0) {
                  const queued = pendingYtActionsRef.current.splice(0);
                  queued.forEach((fn) => {
                    try {
                      fn(p);
                    } catch {
                      // Ignore queued command errors
                    }
                  });
                } else if (shouldAutoplay) {
                  try {
                    p.playVideo();
                  } catch {
                    // Autoplay may be blocked by browser policy
                  }
                  autoplayVerifyId = window.setTimeout(() => {
                    if (cancelled) return;
                    syncYouTubeTelemetry(p);
                  }, 1100);
                }

                syncYouTubeTelemetry(p);
                pollId = window.setInterval(() => {
                  if (!cancelled) syncYouTubeTelemetry(p);
                }, 400);
              },
              onStateChange: (ev) => {
                if (cancelled) return;
                syncYouTubeTelemetry(ev.target);
              },
              onPlaybackRateChange: (ev) => {
                if (cancelled) return;
                if (typeof ev.data === 'number' && Number.isFinite(ev.data)) {
                  setPlaybackRateState(ev.data);
                }
              },
              onPlaybackQualityChange: (ev) => {
                if (cancelled) return;
                if (ev.data) {
                  setQualityLabel(YT_QUALITY_LABELS[ev.data] || ev.data);
                }
              },
              onError: (ev) => {
                if (cancelled) return;
                const code = typeof ev.data === 'number' ? ev.data : null;
                setBuffering(false);
                setPlaying(false);
                setYtErrorCode(code);
                setYtErrorMsg(describeYouTubeError(code, isHiRef.current));
              },
            },
          });
        })
        .catch(() => {
          if (cancelled) return;
          setBuffering(false);
          setPlaying(false);
          setYtErrorCode(null);
          setYtErrorMsg(
            isHiRef.current
              ? 'YouTube प्लेयर लोड नहीं हो सका। पुनः प्रयास करें।'
              : 'Could not initialize YouTube player. Check network and retry.'
          );
        });

      return () => {
        cancelled = true;
        if (pollId !== null) window.clearInterval(pollId);
        if (autoplayVerifyId !== null) window.clearTimeout(autoplayVerifyId);
        const toDestroy = ytPlayerRef.current || playerInstance;
        ytPlayerRef.current = null;
        pendingYtActionsRef.current = [];
        if (toDestroy) {
          try {
            toDestroy.destroy();
          } catch {
            // Ignore teardown errors
          }
        }
        if (ytContainerRef.current) {
          ytContainerRef.current.innerHTML = '';
        }
      };
      // startSeconds / jumpKey handled imperatively without destroying the single player instance
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [provider, normalizedYtId, posterUnlocked, videoDisabled, useNativeYtControls, ytRetrySeed]);

    // Imperatively jump to highlight timestamp without remounting YT.Player or <video>
    useEffect(() => {
      if (jumpKey === lastAppliedJumpKeyRef.current) return;
      lastAppliedJumpKeyRef.current = jumpKey;
      if (typeof startSeconds !== 'number' || !Number.isFinite(startSeconds) || startSeconds < 0) {
        return;
      }
      const target = Math.floor(startSeconds);
      if (provider === 'mediamtx' && videoRef.current) {
        videoRef.current.currentTime = target;
        videoRef.current.play().catch(() => {});
        setCurrentTime(target);
      } else if (provider === 'youtube') {
        if (!posterUnlocked) setPosterUnlocked(true);
        runYouTubeAction((player) => {
          player.seekTo(target, true);
          player.playVideo();
        });
        setCurrentTime(target);
      }
    }, [jumpKey, startSeconds, provider, posterUnlocked, runYouTubeAction]);

    const controller = useMemo<LiveStreamPlayerController>(
      () => ({
        play: () => {
          if (provider === 'mediamtx') {
            videoRef.current?.play().catch(() => {});
          } else {
            if (!posterUnlocked) setPosterUnlocked(true);
            setYtErrorMsg(null);
            runYouTubeAction((p) => {
              p.playVideo();
            });
          }
        },
        pause: () => {
          if (provider === 'mediamtx') {
            videoRef.current?.pause();
          } else {
            runYouTubeAction((p) => {
              p.pauseVideo();
            });
          }
        },
        togglePlay: () => {
          if (provider === 'mediamtx') {
            const vid = videoRef.current;
            if (!vid) return;
            if (vid.paused) {
              vid.play().catch(() => {});
            } else {
              vid.pause();
            }
          } else {
            if (!posterUnlocked) {
              setPosterUnlocked(true);
              return;
            }
            if (ytErrorMsg) {
              setYtErrorCode(null);
              setYtErrorMsg(null);
              setYtRetrySeed((s) => s + 1);
              return;
            }
            runYouTubeAction((p) => {
              const state = p.getPlayerState?.();
              if (state === 1) {
                p.pauseVideo();
              } else {
                p.playVideo();
              }
            });
          }
        },
        mute: () => {
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.muted = true;
            setMuted(true);
          } else {
            runYouTubeAction((p) => p.mute());
            setMuted(true);
          }
        },
        unMute: () => {
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.muted = false;
            setMuted(false);
          } else {
            runYouTubeAction((p) => p.unMute());
            setMuted(false);
          }
        },
        toggleMute: () => {
          const next = !playbackRef.current.muted;
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.muted = next;
          } else {
            runYouTubeAction((p) => {
              if (next) p.mute();
              else p.unMute();
            });
          }
          setMuted(next);
        },
        setVolume: (volPct: number) => {
          const clamped = Math.max(0, Math.min(100, Math.round(volPct)));
          setVolumeState(clamped);
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.volume = clamped / 100;
            videoRef.current.muted = clamped === 0;
            setMuted(clamped === 0);
          } else {
            runYouTubeAction((p) => {
              p.setVolume(clamped);
              if (clamped === 0) p.mute();
              else p.unMute();
            });
            setMuted(clamped === 0);
          }
        },
        seekBy: (deltaSeconds: number) => {
          if (provider === 'mediamtx') {
            const vid = videoRef.current;
            if (!vid || !playbackRef.current.isSeekable) return;
            const minStart = playbackRef.current.seekableStart || 0;
            const maxEnd =
              playbackRef.current.seekableEnd > 0
                ? playbackRef.current.seekableEnd
                : Number.isFinite(vid.duration)
                  ? vid.duration
                  : vid.currentTime + deltaSeconds;
            const nextTime = Math.max(minStart, Math.min(maxEnd, vid.currentTime + deltaSeconds));
            vid.currentTime = nextTime;
            setCurrentTime(nextTime);
          } else {
            if (!playbackRef.current.isSeekable) return;
            const base = playbackRef.current.currentTime;
            const maxDur = playbackRef.current.duration;
            const target = Math.max(0, base + deltaSeconds);
            const clamped = maxDur > 0 ? Math.min(maxDur, target) : target;
            runYouTubeAction((p) => p.seekTo(clamped, true));
            setCurrentTime(clamped);
          }
        },
        seekTo: (seconds: number) => {
          const target = Math.max(0, seconds);
          if (provider === 'mediamtx' && videoRef.current) {
            if (!playbackRef.current.isSeekable) return;
            const minStart = playbackRef.current.seekableStart || 0;
            const maxEnd = playbackRef.current.seekableEnd || target;
            const clamped = Math.max(minStart, Math.min(maxEnd, target));
            videoRef.current.currentTime = clamped;
            setCurrentTime(clamped);
          } else {
            if (!playbackRef.current.isSeekable) return;
            const clamped =
              playbackRef.current.duration > 0
                ? Math.min(playbackRef.current.duration, target)
                : target;
            runYouTubeAction((p) => {
              p.seekTo(clamped, true);
            });
            setCurrentTime(clamped);
          }
        },
        jumpToLive: () => {
          if (provider === 'mediamtx') {
            const vid = videoRef.current;
            if (!vid) return;
            try {
              const liveSync = hlsInstanceRef.current?.liveSyncPosition;
              if (typeof liveSync === 'number' && Number.isFinite(liveSync) && liveSync > 0) {
                vid.currentTime = liveSync;
              } else if (vid.seekable && vid.seekable.length > 0) {
                const liveEdge = vid.seekable.end(vid.seekable.length - 1);
                vid.currentTime = Math.max(0, liveEdge - 0.5);
              }
              setLiveEdgeOffsetSeconds(0);
              setAtLiveEdge(true);
              vid.play().catch(() => {});
            } catch {
              // ignore seek error on live streams
            }
          } else {
            runYouTubeAction((p) => {
              const maxDur = p.getDuration?.() || playbackRef.current.duration;
              if (maxDur > 0) {
                const target = Math.max(0, maxDur - 0.5);
                p.seekTo(target, true);
                setCurrentTime(target);
              }
              p.playVideo();
            });
            setLiveEdgeOffsetSeconds(0);
            setAtLiveEdge(true);
          }
        },
        retry: () => {
          if (provider === 'mediamtx') {
            autoRetryCountRef.current = 0;
            setMtxError(null);
            setMtxRetrySeed((s) => s + 1);
          } else {
            setYtErrorCode(null);
            setYtErrorMsg(null);
            setYtRetrySeed((s) => s + 1);
          }
        },
        setPlaybackRate: (rate: number) => {
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.playbackRate = rate;
            setPlaybackRateState(rate);
          } else {
            runYouTubeAction((p) => {
              p.setPlaybackRate?.(rate);
            });
            setPlaybackRateState(rate);
          }
        },
        setQuality: (qualityId: string) => {
          if (provider === 'mediamtx' && hlsInstanceRef.current) {
            const hls = hlsInstanceRef.current;
            const levelIdx = qualityId === 'auto' ? -1 : Number(qualityId);
            if (Number.isFinite(levelIdx)) {
              hls.currentLevel = levelIdx;
              const match = hls.levels?.[levelIdx];
              setQualityLabel(
                levelIdx === -1 ? 'Auto' : match?.height ? `${match.height}p` : `L${levelIdx}`
              );
            }
          } else {
            runYouTubeAction((p) => {
              p.setPlaybackQuality?.(qualityId);
            });
            setQualityLabel(YT_QUALITY_LABELS[qualityId] || qualityId);
          }
        },
        toggleNativePip: async () => {
          if (provider !== 'mediamtx' || !videoRef.current || typeof document === 'undefined') {
            return false;
          }
          try {
            const doc = document as Document & {
              pictureInPictureElement?: Element | null;
              exitPictureInPicture?: () => Promise<void>;
            };
            const vid = videoRef.current as HTMLVideoElement & {
              requestPictureInPicture?: () => Promise<unknown>;
            };
            if (doc.pictureInPictureElement) {
              await doc.exitPictureInPicture?.();
              return false;
            }
            if (typeof vid.requestPictureInPicture === 'function') {
              await vid.requestPictureInPicture();
              return true;
            }
          } catch {
            // PiP blocked or unsupported
          }
          return false;
        },
      }),
      [provider, posterUnlocked, ytErrorMsg, runYouTubeAction]
    );

    useEffect(() => {
      if (videoDisabled) {
        onControllerReadyRef.current?.(null);
      } else {
        onControllerReadyRef.current?.(controller);
      }
      return () => {
        onControllerReadyRef.current?.(null);
      };
    }, [controller, videoDisabled]);

    // MediaMTX HLS + WebRTC WHEP playback handler
    useEffect(() => {
      if (provider !== 'mediamtx' || videoDisabled) return;
      const videoEl = videoRef.current;
      if (!videoEl) return;

      setMtxError(null);
      setMtxBuffering(true);
      setAvailableQualities([]);
      setQualityLabel('Auto');
      setAvailablePlaybackRates(isLiveStream ? [1] : [0.5, 1, 1.25, 1.5, 2]);
      let hls: Hls | null = null;
      let pc: RTCPeerConnection | null = null;
      let retryTimer: number | null = null;
      let cancelled = false;

      const syncMediaMtxTimeline = () => {
        if (mtxMode === 'webrtc') {
          setIsSeekable(false);
          setLiveEdgeOffsetSeconds(0);
          setAtLiveEdge(true);
          setBufferedFraction(0);
          return;
        }

        const hasSeekable = videoEl.seekable && videoEl.seekable.length > 0;
        const sStart = hasSeekable ? videoEl.seekable.start(0) : 0;
        const sEnd = hasSeekable ? videoEl.seekable.end(videoEl.seekable.length - 1) : 0;
        const dur =
          Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : sEnd;

        setCurrentTime(videoEl.currentTime || 0);
        setSeekableStart(sStart);
        setSeekableEnd(sEnd);
        setDuration(dur);

        if (videoEl.buffered && videoEl.buffered.length > 0 && dur > 0) {
          const bEnd = videoEl.buffered.end(videoEl.buffered.length - 1);
          setBufferedFraction(Math.max(0, Math.min(1, bEnd / dur)));
        }

        if (!isLiveStream) {
          setIsSeekable(dur > 0 || (hasSeekable && sEnd - sStart > 2));
          setLiveEdgeOffsetSeconds(0);
          setAtLiveEdge(true);
          return;
        }

        const seekableSpan = hasSeekable ? Math.max(0, sEnd - sStart) : 0;
        setIsSeekable(seekableSpan > 15);
        const livePos =
          typeof hls?.liveSyncPosition === 'number' && Number.isFinite(hls.liveSyncPosition)
            ? hls.liveSyncPosition
            : hasSeekable
              ? sEnd
              : null;
        if (livePos !== null && Number.isFinite(livePos)) {
          const offset = Math.max(0, Math.round(livePos - (videoEl.currentTime || 0)));
          setLiveEdgeOffsetSeconds(offset);
          setAtLiveEdge(offset <= 8);
        }
      };

      const handlePlaying = () => {
        setMtxBuffering(false);
        setMtxReconnecting(false);
        setPlaying(true);
        setBuffering(false);
        setEnded(false);
        setUnstarted(false);
        autoRetryCountRef.current = 0;
        mediaRecoverCountRef.current = 0;
        syncMediaMtxTimeline();
      };
      const handlePause = () => {
        setPlaying(false);
        syncMediaMtxTimeline();
      };
      const handleEnded = () => {
        setPlaying(false);
        setEnded(true);
      };
      const handleWaiting = () => {
        setMtxBuffering(true);
        setBuffering(true);
      };
      const handleTimeUpdate = () => {
        syncMediaMtxTimeline();
      };
      const handleVolumeChange = () => {
        setMuted(Boolean(videoEl.muted));
        if (typeof videoEl.volume === 'number' && Number.isFinite(videoEl.volume)) {
          setVolumeState(Math.round(videoEl.volume * 100));
        }
      };
      const handleRateChange = () => {
        if (typeof videoEl.playbackRate === 'number' && Number.isFinite(videoEl.playbackRate)) {
          setPlaybackRateState(videoEl.playbackRate);
        }
      };

      videoEl.addEventListener('playing', handlePlaying);
      videoEl.addEventListener('pause', handlePause);
      videoEl.addEventListener('ended', handleEnded);
      videoEl.addEventListener('waiting', handleWaiting);
      videoEl.addEventListener('timeupdate', handleTimeUpdate);
      videoEl.addEventListener('volumechange', handleVolumeChange);
      videoEl.addEventListener('ratechange', handleRateChange);

      async function startWebrtc() {
        if (!mediamtxWebrtcUrl || typeof RTCPeerConnection === 'undefined') {
          return false;
        }
        try {
          pc = new RTCPeerConnection({
            iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
          });
          pc.addTransceiver('video', { direction: 'recvonly' });
          pc.addTransceiver('audio', { direction: 'recvonly' });
          pc.ontrack = (ev) => {
            if (videoEl && ev.streams[0]) {
              videoEl.srcObject = ev.streams[0];
              videoEl.play().catch(() => {});
            }
          };
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          const res = await fetch(mediamtxWebrtcUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/sdp' },
            body: offer.sdp || '',
          });
          if (!res.ok) throw new Error('WebRTC WHEP endpoint unavailable');
          const answerSdp = await res.text();
          if (!cancelled && pc) {
            await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
          }
          setMtxBuffering(false);
          setMtxReconnecting(false);
          setBuffering(false);
          setIsSeekable(false);
          setLiveEdgeOffsetSeconds(0);
          setAtLiveEdge(true);
          return true;
        } catch {
          if (pc) {
            pc.close();
            pc = null;
          }
          return false;
        }
      }

      async function startPlayback() {
        if (!videoEl) return;
        videoEl.srcObject = null;

        if (mtxMode === 'webrtc' && mediamtxWebrtcUrl) {
          const ok = await startWebrtc();
          if (ok || cancelled) return;
          setMtxMode('hls');
        }

        if (!mediamtxPlaybackUrl) {
          setMtxBuffering(false);
          setBuffering(false);
          setMtxError('MediaMTX playback URL is not configured yet.');
          return;
        }

        if (Hls.isSupported()) {
          hls = new Hls({
            lowLatencyMode: true,
            backBufferLength: 30,
            liveSyncDurationCount: 3,
            liveMaxLatencyDurationCount: 6,
            maxBufferLength: 20,
          });
          hlsInstanceRef.current = hls;
          hls.loadSource(mediamtxPlaybackUrl);
          hls.attachMedia(videoEl);
          hls.on(Hls.Events.MANIFEST_PARSED, (_ev, data) => {
            setMtxBuffering(false);
            setMtxReconnecting(false);
            setBuffering(false);
            if (Array.isArray(data?.levels) && data.levels.length > 1) {
              setAvailableQualities([
                { id: 'auto', label: 'Auto' },
                ...data.levels.map((lvl, idx) => ({
                  id: String(idx),
                  label: lvl.height ? `${lvl.height}p` : `Stream ${idx + 1}`,
                })),
              ]);
            }
            if (autoplay) {
              videoEl.play().catch(() => {});
            }
          });
          hls.on(Hls.Events.ERROR, (_ev, data) => {
            if (!data.fatal) return;
            if (
              data.type === Hls.ErrorTypes.NETWORK_ERROR &&
              navigator.onLine &&
              autoRetryCountRef.current < 3
            ) {
              autoRetryCountRef.current += 1;
              setMtxReconnecting(true);
              retryTimer = window.setTimeout(() => {
                if (!cancelled && hls) hls.startLoad();
              }, 1200);
              return;
            }
            if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRecoverCountRef.current < 2) {
              mediaRecoverCountRef.current += 1;
              setMtxReconnecting(true);
              hls?.recoverMediaError();
              return;
            }
            setMtxBuffering(false);
            setBuffering(false);
            if (autoRetryCountRef.current < 2 && navigator.onLine) {
              autoRetryCountRef.current += 1;
              setMtxReconnecting(true);
              retryTimer = window.setTimeout(() => {
                if (!cancelled) setMtxRetrySeed((s) => s + 1);
              }, 2500);
            } else {
              setMtxReconnecting(false);
              setMtxError(
                'Custom MediaMTX stream is currently offline or waiting for broadcaster encoder.'
              );
            }
          });
        } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
          videoEl.src = mediamtxPlaybackUrl;
          if (autoplay) {
            videoEl.play().catch(() => {});
          }
          setMtxBuffering(false);
          setBuffering(false);
        } else {
          setMtxBuffering(false);
          setBuffering(false);
          setMtxError('This browser does not support HLS video playback.');
        }
      }

      startPlayback();

      return () => {
        cancelled = true;
        hlsInstanceRef.current = null;
        if (retryTimer) window.clearTimeout(retryTimer);
        videoEl.removeEventListener('playing', handlePlaying);
        videoEl.removeEventListener('pause', handlePause);
        videoEl.removeEventListener('ended', handleEnded);
        videoEl.removeEventListener('waiting', handleWaiting);
        videoEl.removeEventListener('timeupdate', handleTimeUpdate);
        videoEl.removeEventListener('volumechange', handleVolumeChange);
        videoEl.removeEventListener('ratechange', handleRateChange);
        if (hls) hls.destroy();
        if (pc) pc.close();
      };
    }, [
      provider,
      mediamtxPlaybackUrl,
      mediamtxWebrtcUrl,
      mtxMode,
      mtxRetrySeed,
      videoDisabled,
      isLiveStream,
      autoplay,
    ]);

    // Emit unified playback health signal cleanly
    useEffect(() => {
      if (videoDisabled) {
        onHealthChangeRef.current?.('idle');
        return;
      }
      if (!isOnline) {
        onHealthChangeRef.current?.('error');
        return;
      }
      if (provider === 'mediamtx') {
        if (mtxError) onHealthChangeRef.current?.('error');
        else if (mtxReconnecting) onHealthChangeRef.current?.('reconnecting');
        else if (mtxBuffering) onHealthChangeRef.current?.('buffering');
        else onHealthChangeRef.current?.('ok');
      } else {
        if (!validYouTube || ytErrorMsg) onHealthChangeRef.current?.('error');
        else if (!posterUnlocked) onHealthChangeRef.current?.('idle');
        else if (!ytReady || buffering) onHealthChangeRef.current?.('buffering');
        else onHealthChangeRef.current?.('ok');
      }
    }, [
      videoDisabled,
      isOnline,
      provider,
      mtxError,
      mtxReconnecting,
      mtxBuffering,
      validYouTube,
      ytErrorMsg,
      posterUnlocked,
      ytReady,
      buffering,
    ]);

    if (videoDisabled) {
      return (
        <div className="relative w-full h-full bg-slate-950 text-white flex flex-col items-center justify-center p-4 sm:p-6 text-center">
          <VideoOff className="w-7 h-7 text-emerald-400 mb-1.5" />
          <p className="text-sm font-semibold">
            {isHi ? 'कम डेटा / केवल स्कोर मोड चालू' : 'Score-Only Mode Enabled'}
          </p>
          <p className="text-xs text-slate-400 mt-1 max-w-md">
            {isHi
              ? 'कम नेटवर्क पर मोबाइल डेटा बचाने के लिए वीडियो और भारी थंबनेल रोके गए हैं; लाइव स्कोरबोर्ड और कमेंट्री लगातार चलते रहेंगे।'
              : 'Video and heavy thumbnails are paused to save mobile data while live scoreboard & ball-by-ball commentary continue in real time.'}
          </p>
          {onEnableVideo && (
            <button
              type="button"
              onClick={onEnableVideo}
              className="mt-3 min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#EA580C] text-xs font-semibold text-white hover:bg-orange-600 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isHi ? 'वीडियो स्ट्रीम फिर से चलाएं' : 'Resume Video Stream'}</span>
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="relative w-full h-full bg-slate-950 overflow-hidden">
        {!isOnline && (
          <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-red-950/95 border border-red-500/50 text-xs font-semibold text-red-200 shadow-lg">
            <WifiOff className="w-3.5 h-3.5" />
            <span>
              {isHi
                ? 'कनेक्शन टूटा · फिर से जुड़ने की प्रतीक्षा'
                : 'Connection lost · Waiting to reconnect'}
            </span>
          </div>
        )}

        {provider === 'youtube' ? (
          !validYouTube ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-white">
              <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
              <p className="text-sm font-semibold">
                {isHi ? 'YouTube वीडियो स्ट्रीम उपलब्ध नहीं है' : 'YouTube video stream unavailable'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {isHi
                  ? 'इस प्रसारण को चलाने के लिए वैध 11-अक्षर की YouTube वीडियो ID आवश्यक है।'
                  : 'A valid 11-character YouTube Video ID is required to play this broadcast.'}
              </p>
            </div>
          ) : !posterUnlocked ? (
            <button
              type="button"
              onClick={() => {
                setPosterUnlocked(true);
                runYouTubeAction((p) => p.playVideo());
              }}
              className="absolute inset-0 w-full h-full group flex flex-col items-center justify-center bg-slate-950 text-white cursor-pointer"
            >
              <img
                src={`https://i.ytimg.com/vi/${normalizedYtId}/hqdefault.jpg`}
                alt={title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-65 transition-opacity"
              />
              <div className="relative z-10 flex flex-col items-center gap-2.5 px-4">
                <span className="h-14 w-14 rounded-full bg-[#EA580C] text-white flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                </span>
                <span className="px-3 py-1 rounded-lg bg-slate-950/90 border border-white/15 text-xs font-semibold">
                  {t('broadcast.lowDataWatch')}
                </span>
              </div>
            </button>
          ) : (
            <>
              {(!ytReady || buffering) && !ytErrorMsg && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 text-slate-200 z-20">
                  <Loader2 className="w-7 h-7 animate-spin text-[#EA580C] mb-2" />
                  <span className="text-xs font-medium">
                    {!ytReady
                      ? isHi
                        ? 'YouTube प्लेयर लोड हो रहा है...'
                        : 'Loading YouTube stream...'
                      : isHi
                        ? 'बफ़र हो रहा है...'
                        : 'Buffering...'}
                  </span>
                </div>
              )}

              <div
                ref={ytContainerRef}
                className="absolute inset-0 w-full h-full z-10 bg-black"
              />

              {ytErrorMsg && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/92 text-center p-5 text-white">
                  <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
                  <p className="text-sm font-semibold max-w-md">{ytErrorMsg}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => controller.retry?.()}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#EA580C] text-xs font-semibold text-white hover:bg-orange-600 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isHi ? 'पुनः प्रयास करें' : 'Retry'}</span>
                    </button>
                    <a
                      href={`https://www.youtube.com/watch?v=${normalizedYtId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <span>{isHi ? 'YouTube पर देखें' : 'Watch on YouTube'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </>
          )
        ) : (
          <div className="relative w-full h-full bg-black">
            <video
              ref={videoRef}
              controls={useNativeYtControls}
              playsInline
              autoPlay={autoplay}
              muted={muted}
              className="absolute inset-0 w-full h-full object-contain z-10"
            />
            {(mtxBuffering || mtxReconnecting) && !mtxError && (
              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/60 text-white">
                <Loader2 className="w-6 h-6 animate-spin text-[#EA580C] mb-2" />
                <span className="text-xs font-semibold">
                  {mtxReconnecting
                    ? isHi
                      ? 'स्ट्रीम फिर से जुड़ रही है...'
                      : 'Reconnecting stream...'
                    : isHi
                      ? 'लाइव स्ट्रीम बफर हो रही है...'
                      : 'Buffering live stream...'}
                </span>
              </div>
            )}
            {mtxError && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/92 text-center p-5 text-white">
                <Wifi className="w-7 h-7 text-amber-400 mb-2" />
                <p className="text-sm font-semibold">{mtxError}</p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => controller.retry?.()}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isHi ? 'स्ट्रीम फिर चलाएं' : 'Retry Stream'}</span>
                  </button>
                  {validYouTube && (
                    <a
                      href={`https://www.youtube.com/watch?v=${normalizedYtId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <span>{isHi ? 'YouTube बैकअप खोलें' : 'Open YouTube Backup'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live provider switching notification */}
        {switchingBanner && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-950/90 border border-orange-500/60 text-xs font-semibold text-orange-300 shadow-xl">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>{t('broadcast.switching')}</span>
          </div>
        )}
      </div>
    );
  },
  (prev, next) =>
    prev.provider === next.provider &&
    prev.youtubeVideoId === next.youtubeVideoId &&
    prev.mediamtxPlaybackUrl === next.mediamtxPlaybackUrl &&
    prev.mediamtxWebrtcUrl === next.mediamtxWebrtcUrl &&
    prev.title === next.title &&
    prev.isLiveStream === next.isLiveStream &&
    prev.autoplay === next.autoplay &&
    prev.startSeconds === next.startSeconds &&
    prev.jumpKey === next.jumpKey &&
    prev.lowDataMode === next.lowDataMode &&
    prev.videoDisabled === next.videoDisabled &&
    prev.controlsVisible === next.controlsVisible &&
    prev.useNativeYtControls === next.useNativeYtControls &&
    prev.switchingBanner === next.switchingBanner
);


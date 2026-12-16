import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  PictureInPicture2,
  Play,
  Radio,
  RefreshCw,
  VideoOff,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { StreamingProvider } from '../../types/index.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export type PlayerPlaybackSignal = 'ok' | 'buffering' | 'reconnecting' | 'error' | 'idle';

export interface PlayerPlaybackState {
  playing: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  ready: boolean;
  liveEdgeOffsetSeconds: number;
  atLiveEdge: boolean;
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

const VALID_YT_ID = /^[a-zA-Z0-9_-]{11}$/;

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
    useNativeYtControls = false,
    onEnableVideo,
    switchingBanner = false,
    onPlaybackHealthChange,
    onPlaybackStateChange,
    onControllerReady,
  }: LiveStreamPlayerProps) {
    const { t, language } = useLanguage();
    const isHi = language === 'hi';
    const [ytLoaded, setYtLoaded] = useState(false);
    const [posterUnlocked, setPosterUnlocked] = useState(!lowDataMode);
    const [mtxError, setMtxError] = useState<string | null>(null);
    const [mtxBuffering, setMtxBuffering] = useState(false);
    const [mtxReconnecting, setMtxReconnecting] = useState(false);
    const [mtxMode, setMtxMode] = useState<'hls' | 'webrtc'>('hls');
    const [mtxRetrySeed, setMtxRetrySeed] = useState(0);
    const [muted, setMuted] = useState(false);
    const [volume, setVolumeState] = useState(100);
    const [playing, setPlaying] = useState(Boolean(autoplay));
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [liveEdgeOffsetSeconds, setLiveEdgeOffsetSeconds] = useState(0);
    const [atLiveEdge, setAtLiveEdge] = useState(true);
    const [isOnline, setIsOnline] = useState(
      typeof navigator !== 'undefined' ? navigator.onLine : true
    );
    const [pipSupported, setPipSupported] = useState(false);

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const hlsInstanceRef = useRef<Hls | null>(null);
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const widgetIdRef = useRef<number>(Math.floor(Math.random() * 100000) + 1);
    const autoRetryCountRef = useRef(0);
    const mediaRecoverCountRef = useRef(0);
    const playbackRef = useRef({
      playing: Boolean(autoplay),
      muted: false,
      volume: 100,
      currentTime: 0,
      duration: 0,
    });
    playbackRef.current = { playing, muted, volume, currentTime, duration };

    const onHealthChangeRef = useRef(onPlaybackHealthChange);
    onHealthChangeRef.current = onPlaybackHealthChange;
    const onStateChangeRef = useRef(onPlaybackStateChange);
    onStateChangeRef.current = onPlaybackStateChange;
    const onControllerReadyRef = useRef(onControllerReady);
    onControllerReadyRef.current = onControllerReady;

    useEffect(() => {
      onStateChangeRef.current?.({
        playing,
        muted,
        volume,
        currentTime,
        duration,
        ready: provider === 'mediamtx' ? Boolean(videoRef.current) : ytLoaded,
        liveEdgeOffsetSeconds,
        atLiveEdge,
      });
    }, [playing, muted, volume, currentTime, duration, provider, ytLoaded, liveEdgeOffsetSeconds, atLiveEdge]);

    useEffect(() => {
      const onOnline = () => {
        setIsOnline(true);
        if (provider === 'mediamtx') {
          setMtxReconnecting(true);
          setMtxRetrySeed((s) => s + 1);
        }
      };
      const onOffline = () => setIsOnline(false);
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      return () => {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      };
    }, [provider]);

    useEffect(() => {
      if (!lowDataMode) {
        setPosterUnlocked(true);
      } else {
        setPosterUnlocked(false);
      }
    }, [lowDataMode]);

    // Reset YouTube loaded spinner only when videoId / start jump / controls mode changes
    useEffect(() => {
      setYtLoaded(false);
    }, [youtubeVideoId, startSeconds, jumpKey, useNativeYtControls]);

    useEffect(() => {
      setPipSupported(
        Boolean(
          typeof document !== 'undefined' &&
            'pictureInPictureEnabled' in document &&
            document.pictureInPictureEnabled &&
            videoRef.current &&
            typeof videoRef.current.requestPictureInPicture === 'function'
        )
      );
    }, [provider, videoDisabled]);

    useEffect(() => {
      if (videoRef.current) {
        videoRef.current.muted = muted;
      }
    }, [muted]);

    const postYouTubeCommand = useCallback((func: string, args: unknown[] = []) => {
      const targetWindow = iframeRef.current?.contentWindow;
      if (!targetWindow) return;
      try {
        targetWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func,
            args,
          }),
          '*'
        );
      } catch {
        // Ignore cross-origin postMessage errors before iframe readiness
      }
    }, []);

    const sendYouTubeListeningHandshake = useCallback(() => {
      const targetWindow = iframeRef.current?.contentWindow;
      if (!targetWindow) return;
      try {
        targetWindow.postMessage(
          JSON.stringify({
            event: 'listening',
            id: widgetIdRef.current,
            channel: 'widget',
          }),
          '*'
        );
        postYouTubeCommand('addEventListener', ['onStateChange']);
      } catch {
        // Ignore handshake failure
      }
    }, [postYouTubeCommand]);

    // Listen to YouTube IFrame JS API infoDelivery / initialDelivery events
    useEffect(() => {
      if (provider !== 'youtube' || videoDisabled || typeof window === 'undefined') return;

      const onWindowMessage = (event: MessageEvent) => {
        if (
          event.origin !== 'https://www.youtube-nocookie.com' &&
          event.origin !== 'https://www.youtube.com'
        ) {
          return;
        }
        let parsed: any = event.data;
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed);
          } catch {
            return;
          }
        }
        if (!parsed || typeof parsed !== 'object') return;
        const info = parsed.info;
        if (!info || typeof info !== 'object') return;

        if (typeof info.playerState === 'number') {
          setPlaying(info.playerState === 1 || info.playerState === 3);
        }
        if (typeof info.muted === 'boolean') {
          setMuted(info.muted);
        }
        if (typeof info.volume === 'number' && Number.isFinite(info.volume)) {
          setVolumeState(Math.max(0, Math.min(100, Math.round(info.volume))));
        }
        const nextCur =
          typeof info.currentTime === 'number' && Number.isFinite(info.currentTime)
            ? info.currentTime
            : playbackRef.current.currentTime;
        const nextDur =
          typeof info.duration === 'number' && Number.isFinite(info.duration)
            ? info.duration
            : playbackRef.current.duration;
        if (typeof info.currentTime === 'number' && Number.isFinite(info.currentTime)) {
          setCurrentTime(info.currentTime);
        }
        if (typeof info.duration === 'number' && Number.isFinite(info.duration)) {
          setDuration(info.duration);
        }
        if (isLiveStream && nextDur > 0) {
          const offset = Math.max(0, Math.round(nextDur - nextCur));
          setLiveEdgeOffsetSeconds(offset);
          setAtLiveEdge(offset <= 8);
        } else if (!isLiveStream) {
          setLiveEdgeOffsetSeconds(0);
          setAtLiveEdge(true);
        }
      };

      window.addEventListener('message', onWindowMessage);
      return () => window.removeEventListener('message', onWindowMessage);
    }, [provider, videoDisabled]);

    const controller = useMemo<LiveStreamPlayerController>(
      () => ({
        play: () => {
          if (provider === 'mediamtx') {
            videoRef.current?.play().catch(() => {});
            setPlaying(true);
          } else {
            if (!posterUnlocked) setPosterUnlocked(true);
            postYouTubeCommand('playVideo');
            setPlaying(true);
          }
        },
        pause: () => {
          if (provider === 'mediamtx') {
            videoRef.current?.pause();
            setPlaying(false);
          } else {
            postYouTubeCommand('pauseVideo');
            setPlaying(false);
          }
        },
        togglePlay: () => {
          if (provider === 'mediamtx') {
            const vid = videoRef.current;
            if (!vid) return;
            if (vid.paused) {
              vid.play().catch(() => {});
              setPlaying(true);
            } else {
              vid.pause();
              setPlaying(false);
            }
          } else {
            if (!posterUnlocked) {
              setPosterUnlocked(true);
              setPlaying(true);
              return;
            }
            if (playbackRef.current.playing) {
              postYouTubeCommand('pauseVideo');
              setPlaying(false);
            } else {
              postYouTubeCommand('playVideo');
              setPlaying(true);
            }
          }
        },
        mute: () => {
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.muted = true;
          } else {
            postYouTubeCommand('mute');
          }
          setMuted(true);
        },
        unMute: () => {
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.muted = false;
          } else {
            postYouTubeCommand('unMute');
          }
          setMuted(false);
        },
        toggleMute: () => {
          const next = !playbackRef.current.muted;
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.muted = next;
          } else {
            postYouTubeCommand(next ? 'mute' : 'unMute');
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
            postYouTubeCommand('setVolume', [clamped]);
            if (clamped === 0) {
              postYouTubeCommand('mute');
              setMuted(true);
            } else {
              postYouTubeCommand('unMute');
              setMuted(false);
            }
          }
        },
        seekBy: (deltaSeconds: number) => {
          if (provider === 'mediamtx') {
            const vid = videoRef.current;
            if (!vid) return;
            const target = Math.max(0, vid.currentTime + deltaSeconds);
            vid.currentTime = Number.isFinite(vid.duration)
              ? Math.min(vid.duration, target)
              : target;
            setCurrentTime(vid.currentTime);
          } else {
            const base = playbackRef.current.currentTime;
            const maxDur = playbackRef.current.duration;
            const target = Math.max(0, base + deltaSeconds);
            const clamped = maxDur > 0 ? Math.min(maxDur, target) : target;
            postYouTubeCommand('seekTo', [clamped, true]);
            setCurrentTime(clamped);
          }
        },
        seekTo: (seconds: number) => {
          const target = Math.max(0, seconds);
          if (provider === 'mediamtx' && videoRef.current) {
            videoRef.current.currentTime = target;
            setCurrentTime(target);
          } else {
            postYouTubeCommand('seekTo', [target, true]);
            postYouTubeCommand('playVideo');
            setCurrentTime(target);
            setPlaying(true);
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
              setPlaying(true);
            } catch {
              // ignore seek error on live streams
            }
          } else {
            const maxDur = playbackRef.current.duration;
            if (maxDur > 0) {
              const target = Math.max(0, maxDur - 0.5);
              postYouTubeCommand('seekTo', [target, true]);
              setCurrentTime(target);
            }
            setLiveEdgeOffsetSeconds(0);
            setAtLiveEdge(true);
            postYouTubeCommand('playVideo');
            setPlaying(true);
          }
        },
      }),
      [provider, posterUnlocked, postYouTubeCommand]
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
      let hls: Hls | null = null;
      let pc: RTCPeerConnection | null = null;
      let retryTimer: number | null = null;
      let cancelled = false;

      const syncLiveEdgeOffset = () => {
        if (!isLiveStream || mtxMode === 'webrtc') {
          setLiveEdgeOffsetSeconds(0);
          setAtLiveEdge(true);
          return;
        }
        const livePos =
          typeof hls?.liveSyncPosition === 'number' && Number.isFinite(hls.liveSyncPosition)
            ? hls.liveSyncPosition
            : videoEl.seekable && videoEl.seekable.length > 0
              ? videoEl.seekable.end(videoEl.seekable.length - 1)
              : null;
        if (livePos !== null && Number.isFinite(livePos)) {
          const offset = Math.max(0, Math.round(livePos - (videoEl.currentTime || 0)));
          setLiveEdgeOffsetSeconds(offset);
          setAtLiveEdge(offset <= 5);
        }
      };

      const handlePlaying = () => {
        setMtxBuffering(false);
        setMtxReconnecting(false);
        setPlaying(true);
        autoRetryCountRef.current = 0;
        mediaRecoverCountRef.current = 0;
        syncLiveEdgeOffset();
      };
      const handlePause = () => {
        setPlaying(false);
        syncLiveEdgeOffset();
      };
      const handleWaiting = () => setMtxBuffering(true);
      const handleTimeUpdate = () => {
        setCurrentTime(videoEl.currentTime || 0);
        if (Number.isFinite(videoEl.duration)) setDuration(videoEl.duration);
        syncLiveEdgeOffset();
      };
      const handleVolumeChange = () => setMuted(Boolean(videoEl.muted));

      videoEl.addEventListener('playing', handlePlaying);
      videoEl.addEventListener('pause', handlePause);
      videoEl.addEventListener('waiting', handleWaiting);
      videoEl.addEventListener('timeupdate', handleTimeUpdate);
      videoEl.addEventListener('volumechange', handleVolumeChange);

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
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            setMtxBuffering(false);
            setMtxReconnecting(false);
            videoEl.play().catch(() => {});
          });
          hls.on(Hls.Events.ERROR, (_ev, data) => {
            if (!data.fatal) return;
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR && navigator.onLine && autoRetryCountRef.current < 3) {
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
          videoEl.play().catch(() => {});
          setMtxBuffering(false);
        } else {
          setMtxBuffering(false);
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
        videoEl.removeEventListener('waiting', handleWaiting);
        videoEl.removeEventListener('timeupdate', handleTimeUpdate);
        videoEl.removeEventListener('volumechange', handleVolumeChange);
        if (hls) hls.destroy();
        if (pc) pc.close();
      };
    }, [provider, mediamtxPlaybackUrl, mediamtxWebrtcUrl, mtxMode, mtxRetrySeed, videoDisabled, isLiveStream]);

    // Emit unified playback health signal cleanly without re-creating playback connections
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
        const validYt = Boolean(youtubeVideoId && VALID_YT_ID.test(youtubeVideoId));
        if (!validYt) onHealthChangeRef.current?.('error');
        else if (!posterUnlocked) onHealthChangeRef.current?.('idle');
        else if (!ytLoaded) onHealthChangeRef.current?.('buffering');
        else onHealthChangeRef.current?.('ok');
      }
    }, [
      videoDisabled,
      isOnline,
      provider,
      mtxError,
      mtxReconnecting,
      mtxBuffering,
      youtubeVideoId,
      posterUnlocked,
      ytLoaded,
    ]);

    async function handleTogglePip() {
      const videoEl = videoRef.current;
      if (!videoEl) return;
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else if (typeof videoEl.requestPictureInPicture === 'function') {
          await videoEl.requestPictureInPicture();
        }
      } catch {
        // Ignore PiP gesture failure
      }
    }

    const startParam =
      typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds >= 0
        ? `&start=${Math.floor(startSeconds)}`
        : '';
    const shouldAutoplay = autoplay || startParam !== '';
    const validYouTube = Boolean(youtubeVideoId && VALID_YT_ID.test(youtubeVideoId));
    const originParam =
      typeof window !== 'undefined' && window.location?.origin
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : '';
    const controlsParam = useNativeYtControls ? '1' : '0';
    const embedSrc = validYouTube
      ? `https://www.youtube-nocookie.com/embed/${youtubeVideoId}?enablejsapi=1&controls=${controlsParam}&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3${originParam}${
          shouldAutoplay ? '&autoplay=1' : ''
        }${startParam}`
      : '';
    const iframeKey = `yt-${youtubeVideoId}-${startSeconds ?? 'live'}-${jumpKey}-${controlsParam}`;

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
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-red-950/95 border border-red-500/50 text-xs font-semibold text-red-200 shadow-lg">
            <WifiOff className="w-3.5 h-3.5" />
            <span>
              {isHi ? 'कनेक्शन टूटा · फिर से जुड़ने की प्रतीक्षा' : 'Connection lost · Waiting to reconnect'}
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
                setPlaying(true);
              }}
              className="absolute inset-0 w-full h-full group flex flex-col items-center justify-center bg-slate-950 text-white cursor-pointer"
            >
              <img
                src={`https://i.ytimg.com/vi/${youtubeVideoId}/hqdefault.jpg`}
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
              {!ytLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-slate-300 z-0">
                  <Loader2 className="w-6 h-6 animate-spin text-[#EA580C] mb-2" />
                  <span className="text-xs font-medium">
                    {isHi ? 'लाइव YouTube फ़ीड लोड हो रहा है...' : 'Loading live YouTube feed...'}
                  </span>
                </div>
              )}
              <iframe
                ref={iframeRef}
                key={iframeKey}
                src={embedSrc}
                title={title}
                onLoad={() => {
                  setYtLoaded(true);
                  sendYouTubeListeningHandshake();
                  window.setTimeout(sendYouTubeListeningHandshake, 500);
                }}
                className="absolute inset-0 w-full h-full border-0 z-10"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </>
          )
        ) : (
          <div className="relative w-full h-full bg-black">
            <video
              ref={videoRef}
              controls={useNativeYtControls}
              playsInline
              autoPlay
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
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/92 text-center p-5 text-white">
                <Wifi className="w-7 h-7 text-amber-400 mb-2" />
                <p className="text-sm font-semibold">{mtxError}</p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      autoRetryCountRef.current = 0;
                      setMtxRetrySeed((s) => s + 1);
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-xs font-semibold text-white hover:bg-orange-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isHi ? 'स्ट्रीम फिर चलाएं' : 'Retry Stream'}</span>
                  </button>
                  {validYouTube && (
                    <a
                      href={`https://www.youtube.com/watch?v=${youtubeVideoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <span>{isHi ? 'YouTube बैकअप खोलें' : 'Open YouTube Backup'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {!mtxError && (
              <div
                onClick={(e) => e.stopPropagation()}
                className={`absolute bottom-14 left-3 z-30 flex items-center gap-1.5 transition-opacity duration-200 ${
                  controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}
              >
                {mediamtxWebrtcUrl && (
                  <button
                    type="button"
                    onClick={() => setMtxMode((m) => (m === 'hls' ? 'webrtc' : 'hls'))}
                    className="min-h-[38px] px-2.5 py-1 rounded-lg bg-slate-950/85 border border-white/15 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
                  >
                    {mtxMode === 'webrtc' ? 'WebRTC' : 'HLS'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute video' : 'Mute video'}
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-slate-950/85 border border-white/15 text-slate-200 hover:text-white cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                {pipSupported && (
                  <button
                    type="button"
                    onClick={handleTogglePip}
                    aria-label="Picture in picture"
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-slate-950/85 border border-white/15 text-slate-200 hover:text-white cursor-pointer"
                  >
                    <PictureInPicture2 className="w-4 h-4" />
                  </button>
                )}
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

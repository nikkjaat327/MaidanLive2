import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BadgeCheck,
  Bookmark,
  Download,
  FastForward,
  Flag,
  Gauge,
  Heart,
  Loader2,
  Maximize2,
  MessageCircle,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  RefreshCw,
  Rewind,
  RotateCcw,
  Send,
  SkipBack,
  SkipForward,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ReelItem } from '../../services/community/reelService.ts';
import {
  API_BASE_URL,
  CUSTOMER_TOKEN_KEY,
  resolveApiMediaUrl,
} from '../../services/api/httpClient.ts';
import { saveBlobDownload } from '../../services/native/fileAndShareService.ts';
import { resolveVideoPosterUrl } from '../../utils/mediaProcessing.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { AppImage } from '../common/AppImage.tsx';

export type ReelLifecycleState = 'active' | 'preload' | 'idle';

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 2] as const;

interface ReelsMetricsStore {
  activeReelId: string | null;
  firstFrameMsByReel: Record<string, number>;
  lastFirstFrameMs: number | null;
  bufferingEvents: number;
  retries: number;
  failed: number;
  dataSaverSwitches: number;
}

function updateReelMetrics(mutator: (m: ReelsMetricsStore) => void) {
  if (typeof window === 'undefined') return;
  const win = window as Window & { __MAIDAN_REELS_METRICS__?: ReelsMetricsStore };
  if (!win.__MAIDAN_REELS_METRICS__) {
    win.__MAIDAN_REELS_METRICS__ = {
      activeReelId: null,
      firstFrameMsByReel: {},
      lastFirstFrameMs: null,
      bufferingEvents: 0,
      retries: 0,
      failed: 0,
      dataSaverSwitches: 0,
    };
  }
  mutator(win.__MAIDAN_REELS_METRICS__);
}

function fmtDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = String(total % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

interface ReelPlayerCardProps {
  reel: ReelItem;
  lifecycle: ReelLifecycleState;
  muted: boolean;
  dataSaverMode: boolean;
  canDelete?: boolean;
  isFollowingAuthor?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onToggleMute: () => void;
  onLikeToggle: (reel: ReelItem) => void;
  onSaveToggle?: (reel: ReelItem) => void;
  onDoubleTapLike: (reel: ReelItem) => void;
  onOpenComments: (reel: ReelItem) => void;
  onOpenShare: (reel: ReelItem) => void;
  onFollowAuthor?: (authorId: string) => void;
  onInviteAuthor?: (reel: ReelItem) => void;
  onDeleteReel?: (reel: ReelItem) => void;
  onReportReel?: (reel: ReelItem) => void;
  onFeedback?: (reel: ReelItem, value: 'INTERESTED' | 'NOT_INTERESTED') => void;
  feedbackValue?: 'INTERESTED' | 'NOT_INTERESTED' | null;
  autoScroll?: boolean;
  onToggleAutoScroll?: () => void;
  onAutoAdvance?: () => void;
  onViewed?: (reelId: string) => void;
}

export function ReelPlayerCard({
  reel,
  lifecycle,
  muted,
  dataSaverMode,
  canDelete = false,
  isFollowingAuthor = false,
  isFullscreen: externalFullscreen,
  onToggleFullscreen,
  onToggleMute,
  onLikeToggle,
  onSaveToggle,
  onDoubleTapLike,
  onOpenComments,
  onOpenShare,
  onFollowAuthor,
  onInviteAuthor,
  onDeleteReel,
  onReportReel,
  onFeedback,
  feedbackValue = null,
  autoScroll = false,
  onToggleAutoScroll,
  onAutoAdvance,
  onViewed,
}: ReelPlayerCardProps) {
  const { isDarkArena } = useCustomerTheme();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [playing, setPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [ended, setEnded] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(reel.durationSeconds || 0);
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [burstState, setBurstState] = useState<{
    key: number;
    xPct: number;
    yPct: number;
  } | null>(null);
  const [tapFeedback, setTapFeedback] = useState<'play' | 'pause' | null>(null);
  const [posterError, setPosterError] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [holdIndicator, setHoldIndicator] = useState<null | 'forward-2x' | 'rewind-2x'>(null);
  const [cleanViewActive, setCleanViewActive] = useState(false);
  const [frameBtnPos, setFrameBtnPos] = useState({ x: 0, y: 0 });
  const frameDragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });
  const frameSteppingRef = useRef(false);
  const frameStepTimerRef = useRef<number | null>(null);
  const scrubbingRef = useRef(false);
  const scrubClearTimerRef = useRef<number | null>(null);
  const holdIndicatorRef = useRef<null | 'forward-2x' | 'rewind-2x'>(null);

  const lastTapAtRef = useRef(0);
  const singleTapTimerRef = useRef<number | null>(null);
  const bufferingTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const rewindIntervalRef = useRef<number | null>(null);
  const tapFeedbackTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const frameDragResetTimerRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);
  const activeStartTsRef = useRef<number | null>(null);
  const viewedSentRef = useRef(false);
  const prevSrcRef = useRef<string>('');
  const resumeTimeRef = useRef<number>(0);

  const isFullscreen = externalFullscreen ?? internalFullscreen;
  const isPostVideoProxy = reel.id.startsWith('post-video:');

  const primaryRawUrl = dataSaverMode
    ? reel.dataSaverUrl || reel.playbackUrl
    : reel.playbackUrl;
  const resolvedVideoBase = resolveApiMediaUrl(primaryRawUrl);
  const resolvedVideoSrc =
    retrySeed > 0
      ? `${resolvedVideoBase}${resolvedVideoBase.includes('?') ? '&' : '?'}r=${retrySeed}`
      : resolvedVideoBase;
  const resolvedPoster = !posterError
    ? resolveVideoPosterUrl(primaryRawUrl, reel.thumbnailUrl)
    : '';

  const creatorProfilePath = reel.author?.username
    ? `/u/${encodeURIComponent(reel.author.username)}`
    : `/users/${encodeURIComponent(reel.authorUserId)}`;

  // Sync mute state imperatively
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = muted;
  }, [muted]);

  // Sync playback rate imperatively
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = holdIndicator === 'forward-2x' ? 2 : playbackSpeed;
  }, [playbackSpeed, holdIndicator, lifecycle, reel.id]);

  useEffect(() => {
    if (lifecycle !== 'active') {
      setPlaybackSpeed(1);
      setMenuOpen(false);
      setHoldIndicator(null);
      setCleanViewActive(false);
      setCaptionExpanded(false);
      setFrameBtnPos({ x: 0, y: 0 });
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      if (rewindIntervalRef.current) {
        window.clearInterval(rewindIntervalRef.current);
        rewindIntervalRef.current = null;
      }
    }
  }, [lifecycle]);

  // Enforce strict video lifecycle, playback reset on scroll-away & buffer release for idle cards
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    if (bufferingTimerRef.current) {
      window.clearTimeout(bufferingTimerRef.current);
      bufferingTimerRef.current = null;
    }

    if (lifecycle === 'idle') {
      try {
        vid.pause();
        vid.currentTime = 0;
      } catch {
        // ignore
      }
      if (vid.hasAttribute('src')) {
        vid.removeAttribute('src');
        vid.load();
      }
      prevSrcRef.current = '';
      resumeTimeRef.current = 0;
      setCurrentTime(0);
      setPlaying(false);
      setBuffering(false);
      setEnded(false);
      setHasFirstFrame(false);
      setFrameBtnPos({ x: 0, y: 0 });
      activeStartTsRef.current = null;
      return;
    }

    // Active or Preload
    const srcChanged = prevSrcRef.current !== resolvedVideoSrc;
    if (srcChanged) {
      if (lifecycle === 'active' && prevSrcRef.current && vid.currentTime > 0) {
        resumeTimeRef.current = vid.currentTime;
        updateReelMetrics((m) => {
          m.dataSaverSwitches += 1;
        });
      }
      prevSrcRef.current = resolvedVideoSrc;
      setVideoError(null);
      setEnded(false);
      vid.preload = 'auto';
      vid.src = resolvedVideoSrc;
      vid.load();
    } else {
      vid.preload = 'auto';
    }

    if (lifecycle === 'preload') {
      try {
        vid.pause();
        vid.currentTime = 0;
      } catch {
        // ignore
      }
      resumeTimeRef.current = 0;
      setCurrentTime(0);
      setEnded(false);
      setPlaying(false);
      setBuffering(false);
      setFrameBtnPos({ x: 0, y: 0 });
      return;
    }

    // lifecycle === 'active'
    activeStartTsRef.current = performance.now();
    updateReelMetrics((m) => {
      m.activeReelId = reel.id;
    });
    if (!viewedSentRef.current) {
      viewedSentRef.current = true;
      onViewed?.(reel.id);
    }

    vid.muted = muted;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setPlaying(true);
          setEnded(false);
        })
        .catch((err) => {
          // Browser autoplay policy blocked unmuted autoplay -> fallback cleanly to muted autoplay
          if (err?.name === 'NotAllowedError' && !vid.muted) {
            vid.muted = true;
            onToggleMute();
            vid
              .play()
              .then(() => {
                setPlaying(true);
                setEnded(false);
              })
              .catch(() => {
                setPlaying(false);
              });
          } else {
            setPlaying(false);
          }
        });
    }
  }, [lifecycle, resolvedVideoSrc, reel.id]);

  useEffect(() => {
    setPosterError(false);
  }, [reel.id, reel.thumbnailUrl]);

  // Listen to fullscreen state changes when managing local fullscreen fallback
  useEffect(() => {
    if (onToggleFullscreen) return;
    const onFsChange = () => {
      setInternalFullscreen(Boolean(document.fullscreenElement === cardRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [onToggleFullscreen]);

  // Cleanup all timers, intervals, and drag state on unmount
  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
      if (bufferingTimerRef.current) window.clearTimeout(bufferingTimerRef.current);
      if (frameStepTimerRef.current) window.clearTimeout(frameStepTimerRef.current);
      if (scrubClearTimerRef.current) window.clearTimeout(scrubClearTimerRef.current);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      if (rewindIntervalRef.current) window.clearInterval(rewindIntervalRef.current);
      if (tapFeedbackTimerRef.current) window.clearTimeout(tapFeedbackTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      if (frameDragResetTimerRef.current) window.clearTimeout(frameDragResetTimerRef.current);
      singleTapTimerRef.current = null;
      bufferingTimerRef.current = null;
      frameStepTimerRef.current = null;
      scrubClearTimerRef.current = null;
      holdTimerRef.current = null;
      rewindIntervalRef.current = null;
      tapFeedbackTimerRef.current = null;
      burstTimerRef.current = null;
      frameDragResetTimerRef.current = null;
      holdIndicatorRef.current = null;
      frameDragRef.current.active = false;
      frameDragRef.current.moved = false;
    };
  }, []);

  function handleRetryVideo() {
    updateReelMetrics((m) => {
      m.retries += 1;
    });
    setVideoError(null);
    setBuffering(true);
    setRetrySeed((s) => s + 1);
  }

  function handleTogglePlayPause() {
    const vid = videoRef.current;
    if (!vid || lifecycle !== 'active') return;
    if (ended) {
      vid.currentTime = 0;
      setEnded(false);
      setFrameBtnPos({ x: 0, y: 0 });
      vid
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
      setTapFeedback('play');
      if (tapFeedbackTimerRef.current) window.clearTimeout(tapFeedbackTimerRef.current);
      tapFeedbackTimerRef.current = window.setTimeout(() => {
        tapFeedbackTimerRef.current = null;
        setTapFeedback(null);
      }, 500);
      return;
    }
    if (vid.paused) {
      setFrameBtnPos({ x: 0, y: 0 });
      vid
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
      setTapFeedback('play');
    } else {
      vid.pause();
      setPlaying(false);
      setTapFeedback('pause');
    }
    if (tapFeedbackTimerRef.current) window.clearTimeout(tapFeedbackTimerRef.current);
    tapFeedbackTimerRef.current = window.setTimeout(() => {
      tapFeedbackTimerRef.current = null;
      setTapFeedback(null);
    }, 500);
  }

  function stopHoldGesture() {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (rewindIntervalRef.current) {
      window.clearInterval(rewindIntervalRef.current);
      rewindIntervalRef.current = null;
    }
    holdIndicatorRef.current = null;
    setHoldIndicator(null);
    setCleanViewActive(false);
  }

  function handleStepFrame(deltaSeconds: number) {
    const vid = videoRef.current;
    if (!vid) return;
    const maxT = duration > 0 ? duration : vid.duration || 60;
    const next = Math.max(0, Math.min(maxT, (vid.currentTime || 0) + deltaSeconds));
    frameSteppingRef.current = true;
    setBuffering(false);
    if (bufferingTimerRef.current) {
      window.clearTimeout(bufferingTimerRef.current);
      bufferingTimerRef.current = null;
    }
    if (frameStepTimerRef.current) {
      window.clearTimeout(frameStepTimerRef.current);
    }
    if (!vid.seeking) {
      vid.currentTime = next;
    }
    setCurrentTime(next);
    frameStepTimerRef.current = window.setTimeout(() => {
      frameSteppingRef.current = false;
    }, 240);
  }

  function handleStagePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    holdTriggeredRef.current = false;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const isCenterZone = ratio >= 0.33 && ratio <= 0.66;
    // Disable tap-and-hold -2x / 2x speed zones when video is paused; allow center hold for menu
    if (!playing && !isCenterZone) return;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      holdTriggeredRef.current = true;
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (isCenterZone) {
        setMenuOpen(true);
        return;
      }
      if (ratio > 0.66) {
        holdIndicatorRef.current = 'forward-2x';
        setHoldIndicator('forward-2x');
        return;
      }
      // Left zone: smooth 2x backward rewind-seek skipping overlapping seeks & suppressing spinner
      holdIndicatorRef.current = 'rewind-2x';
      setHoldIndicator('rewind-2x');
      setBuffering(false);
      if (bufferingTimerRef.current) {
        window.clearTimeout(bufferingTimerRef.current);
        bufferingTimerRef.current = null;
      }
      if (rewindIntervalRef.current) window.clearInterval(rewindIntervalRef.current);
      rewindIntervalRef.current = window.setInterval(() => {
        const vid = videoRef.current;
        if (!vid) return;
        const next = Math.max(0, (vid.currentTime || 0) - 0.26);
        if (!vid.seeking) {
          vid.currentTime = next;
        }
        setCurrentTime(next);
        if (next <= 0) {
          stopHoldGesture();
        }
      }, 130);
    }, 260);
  }

  function handleVideoStageTap(e: React.MouseEvent<HTMLDivElement>) {
    if (holdTriggeredRef.current) {
      holdTriggeredRef.current = false;
      return;
    }
    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct =
      rect.width > 0
        ? Math.max(12, Math.min(88, ((e.clientX - rect.left) / rect.width) * 100))
        : 50;
    const yPct =
      rect.height > 0
        ? Math.max(16, Math.min(80, ((e.clientY - rect.top) / rect.height) * 100))
        : 50;

    if (now - lastTapAtRef.current < 275) {
      // Double tap -> Like ONLY (never unlike)
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapAtRef.current = 0;
      setBurstState({ key: now, xPct, yPct });
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = window.setTimeout(() => {
        burstTimerRef.current = null;
        setBurstState((curr) => (curr?.key === now ? null : curr));
      }, 680);
      onDoubleTapLike(reel);
      return;
    }
    lastTapAtRef.current = now;
    if (singleTapTimerRef.current) {
      window.clearTimeout(singleTapTimerRef.current);
    }
    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      handleTogglePlayPause();
    }, 240);
  }

  async function handleToggleFullscreen() {
    if (onToggleFullscreen) {
      onToggleFullscreen();
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Fallback safely if fullscreen API blocked in iframe
    }
  }

  async function handleDownloadWatermarked() {
    if (downloading) return;
    setDownloading(true);
    setDownloadPct(0);
    setDownloadNotice(null);
    try {
      const headers: Record<string, string> = {};
      try {
        const token = window.localStorage.getItem(CUSTOMER_TOKEN_KEY);
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // ignore storage errors
      }
      const res = await fetch(`${API_BASE_URL}/reels/${encodeURIComponent(reel.id)}/download`, {
        method: 'GET',
        headers,
      });
      if (!res.ok) {
        let errMessage = 'Could not download Skill video.';
        try {
          const parsed = (await res.json()) as { message?: string };
          if (parsed?.message) errMessage = parsed.message;
        } catch {
          // ignore
        }
        throw new Error(errMessage);
      }
      const totalBytes = Number(res.headers.get('content-length') || 0);
      let blob: Blob;
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            if (totalBytes > 0) {
              setDownloadPct(Math.min(100, Math.round((received / totalBytes) * 100)));
            }
          }
        }
        blob = new Blob(chunks, { type: res.headers.get('content-type') || 'video/mp4' });
        setDownloadPct(100);
      } else {
        blob = await res.blob();
        setDownloadPct(100);
      }
      const handleStem = (reel.author?.username || reel.author?.name || 'athlete')
        .replace(/[^a-zA-Z0-9._-]+/g, '_')
        .slice(0, 28);
      await saveBlobDownload(blob, `maidanlive-${handleStem}-${reel.id.slice(-6)}.mp4`);
      setDownloadNotice('Downloaded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Download failed. Try again.';
      setDownloadNotice(msg);
    } finally {
      setDownloading(false);
      setDownloadPct(0);
      window.setTimeout(() => {
        setDownloadNotice(null);
      }, 2400);
    }
  }

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={cardRef}
      data-reel-id={reel.id}
      data-reel-lifecycle={lifecycle}
      className={`relative w-full h-full flex items-center justify-center select-none overflow-hidden transition-colors ${
        isFullscreen
          ? 'bg-black'
          : isDarkArena
            ? 'bg-[#080C16]'
            : 'bg-slate-50'
      }`}
    >
      {/* 9:16 Stage Frame */}
      <div
        className={`relative w-full h-full bg-slate-950 overflow-hidden ${
          isFullscreen
            ? ''
            : `md:h-[min(calc(100%-1rem),820px)] md:w-auto md:aspect-[9/16] md:max-w-full md:rounded-2xl ${
                isDarkArena
                  ? 'shadow-2xl md:border md:border-white/10'
                  : 'shadow-xl md:border md:border-slate-200'
              }`
        }`}
      >
        {/* Immediate Thumbnail Poster Layer (stays visible until first video frame renders) */}
        {resolvedPoster && (
          <img
            src={resolvedPoster}
            alt={reel.caption || `${reel.sportType} skill`}
            loading="eager"
            decoding="async"
            onError={() => setPosterError(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 pointer-events-none ${
              hasFirstFrame ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}

        {/* Progressive Video Element */}
        <video
          ref={videoRef}
          playsInline
          muted={muted}
          poster={resolvedPoster || undefined}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setDuration(vid.duration);
            }
            if (resumeTimeRef.current > 0 && resumeTimeRef.current < (vid.duration || 999)) {
              vid.currentTime = resumeTimeRef.current;
              resumeTimeRef.current = 0;
            }
          }}
          onPlaying={() => {
            if (bufferingTimerRef.current) {
              window.clearTimeout(bufferingTimerRef.current);
              bufferingTimerRef.current = null;
            }
            setBuffering(false);
            setPlaying(true);
            setHasFirstFrame(true);
            setVideoError(null);
            if (activeStartTsRef.current !== null) {
              const elapsed = Math.round(performance.now() - activeStartTsRef.current);
              activeStartTsRef.current = null;
              updateReelMetrics((m) => {
                m.firstFrameMsByReel[reel.id] = elapsed;
                m.lastFirstFrameMs = elapsed;
              });
            }
          }}
          onPause={() => {
            setPlaying(false);
          }}
          onWaiting={() => {
            if (
              lifecycle !== 'active' ||
              holdIndicatorRef.current === 'rewind-2x' ||
              frameSteppingRef.current ||
              scrubbingRef.current
            ) {
              return;
            }
            if (bufferingTimerRef.current) window.clearTimeout(bufferingTimerRef.current);
            bufferingTimerRef.current = window.setTimeout(() => {
              if (
                holdIndicatorRef.current === 'rewind-2x' ||
                frameSteppingRef.current ||
                scrubbingRef.current
              ) {
                return;
              }
              setBuffering(true);
              updateReelMetrics((m) => {
                m.bufferingEvents += 1;
              });
            }, 650);
          }}
          onTimeUpdate={(e) => {
            const vid = e.currentTarget;
            setCurrentTime(vid.currentTime || 0);
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setDuration(vid.duration);
            }
          }}
          loop={!autoScroll}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            if (autoScroll && !menuOpen && onAutoAdvance) {
              onAutoAdvance();
            }
          }}
          onError={() => {
            if (lifecycle === 'idle') return;
            if (bufferingTimerRef.current) {
              window.clearTimeout(bufferingTimerRef.current);
              bufferingTimerRef.current = null;
            }
            setBuffering(false);
            setPlaying(false);
            setVideoError('Could not load video stream.');
            updateReelMetrics((m) => {
              m.failed += 1;
            });
          }}
          className="w-full h-full object-cover"
        />

        {/* Interactive Tap & Hold Surface (Play/Pause single-tap, Like-only double-tap, Hold zones) */}
        <div
          role="button"
          tabIndex={0}
          aria-label={playing ? 'Pause skill video' : 'Play skill video'}
          onPointerDown={handleStagePointerDown}
          onPointerUp={stopHoldGesture}
          onPointerCancel={stopHoldGesture}
          onPointerLeave={stopHoldGesture}
          onClick={handleVideoStageTap}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              handleTogglePlayPause();
            }
          }}
          className="absolute inset-0 z-10 cursor-pointer"
        />

        {/* Clean Video Surface — no dark gradient cover over the video */}

        {/* Buffering Indicator (only on real stall > 650ms; never on scroll/scrub/rewind/frame-step/clean-view) */}
        {lifecycle === 'active' &&
          !videoError &&
          buffering &&
          hasFirstFrame &&
          !cleanViewActive &&
          holdIndicator !== 'rewind-2x' &&
          !frameSteppingRef.current &&
          !scrubbingRef.current && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-black/55 backdrop-blur-xs flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-white animate-spin" />
              </div>
            </div>
          )}

        {/* Top Paused Chip (no center play button) */}
        {!playing && !ended && !videoError && lifecycle === 'active' && hasFirstFrame && !cleanViewActive && (
          <div className="pointer-events-none absolute top-4 left-3.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-xs border border-white/20 text-[11px] font-bold text-white">
            <Pause className="w-3 h-3 fill-white" />
            <span>Paused</span>
          </div>
        )}

        {/* Grouped Draggable -1F / Play / +1F Controls (shown when paused; all move together, reset on resume) */}
        {!playing && !ended && !videoError && lifecycle === 'active' && hasFirstFrame && !cleanViewActive && (
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (frameDragResetTimerRef.current) {
                window.clearTimeout(frameDragResetTimerRef.current);
                frameDragResetTimerRef.current = null;
              }
              frameDragRef.current = {
                active: true,
                moved: false,
                startX: e.clientX,
                startY: e.clientY,
                originX: frameBtnPos.x,
                originY: frameBtnPos.y,
              };
            }}
            onPointerMove={(e) => {
              if (!frameDragRef.current.active) return;
              const dx = e.clientX - frameDragRef.current.startX;
              const dy = e.clientY - frameDragRef.current.startY;
              if (!frameDragRef.current.moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
                frameDragRef.current.moved = true;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
              }
              if (!frameDragRef.current.moved) return;
              const cardRect = cardRef.current?.getBoundingClientRect();
              const maxX = cardRect ? Math.max(80, cardRect.width * 0.34) : 140;
              const maxY = cardRect ? Math.max(120, cardRect.height * 0.34) : 200;
              setFrameBtnPos({
                x: Math.max(-maxX, Math.min(maxX, frameDragRef.current.originX + dx)),
                y: Math.max(-maxY, Math.min(maxY, frameDragRef.current.originY + dy)),
              });
            }}
            onPointerUp={(e) => {
              frameDragRef.current.active = false;
              try {
                if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              } catch {
                // ignore
              }
              if (frameDragResetTimerRef.current) {
                window.clearTimeout(frameDragResetTimerRef.current);
              }
              frameDragResetTimerRef.current = window.setTimeout(() => {
                frameDragRef.current.moved = false;
                frameDragResetTimerRef.current = null;
              }, 0);
            }}
            onPointerCancel={() => {
              frameDragRef.current.active = false;
              if (frameDragResetTimerRef.current) {
                window.clearTimeout(frameDragResetTimerRef.current);
              }
              frameDragResetTimerRef.current = window.setTimeout(() => {
                frameDragRef.current.moved = false;
                frameDragResetTimerRef.current = null;
              }, 0);
            }}
            style={{
              transform: `translate(${frameBtnPos.x}px, ${frameBtnPos.y}px)`,
            }}
            className="absolute top-[43%] left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-3.5 touch-none select-none cursor-grab active:cursor-grabbing"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (frameDragRef.current.moved) {
                  frameDragRef.current.moved = false;
                  return;
                }
                handleStepFrame(-0.04);
              }}
              aria-label="Step backward one frame"
              className="w-14 h-14 rounded-full bg-black/45 hover:bg-black/60 backdrop-blur-xs border border-white/40 text-white text-[12px] font-extrabold inline-flex items-center justify-center gap-0.5 tabular-nums cursor-pointer transition shadow-lg"
            >
              <SkipBack className="w-3.5 h-3.5" />
              <span>-1F</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (frameDragRef.current.moved) {
                  frameDragRef.current.moved = false;
                  return;
                }
                handleTogglePlayPause();
              }}
              aria-label="Resume video playback"
              className="w-16 h-16 rounded-full bg-black/55 hover:bg-[#EA580C]/90 backdrop-blur-xs border-2 border-white/75 text-white inline-flex items-center justify-center cursor-pointer transition shadow-xl"
            >
              <Play className="w-7 h-7 fill-white text-white ml-0.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (frameDragRef.current.moved) {
                  frameDragRef.current.moved = false;
                  return;
                }
                handleStepFrame(0.04);
              }}
              aria-label="Step forward one frame"
              className="w-14 h-14 rounded-full bg-black/45 hover:bg-black/60 backdrop-blur-xs border border-white/40 text-white text-[12px] font-extrabold inline-flex items-center justify-center gap-0.5 tabular-nums cursor-pointer transition shadow-lg"
            >
              <span>+1F</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Double-Tap Heart Animation at Exact Tap Coordinates */}
        <AnimatePresence>
          {burstState && (
            <motion.div
              key={burstState.key}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1.1 }}
              exit={{ opacity: 0, scale: 1.28 }}
              transition={{ duration: 0.45 }}
              style={{
                left: `${burstState.xPct}%`,
                top: `${burstState.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-none absolute z-20"
            >
              <img
                src="/assets/aistudio/Glowing_Neon_Heart_Ripples_75bd8f71.png"
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                className="w-[80px] h-[80px] object-contain select-none pointer-events-none drop-shadow-[0_6px_16px_rgba(255,45,85,0.45)]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Replay Overlay When Finished */}
        {ended && !videoError && (
          <div className="absolute inset-0 z-20 bg-black/45 backdrop-blur-[2px] flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePlayPause();
              }}
              className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold inline-flex items-center gap-2 shadow-xl"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay Skill</span>
            </button>
          </div>
        )}

        {/* Network Error & Retry Overlay */}
        {videoError && (
          <div className="absolute inset-0 z-20 bg-black/70 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle className="w-8 h-8 text-amber-400" />
            <p className="text-sm font-semibold text-white">{videoError}</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleRetryVideo();
              }}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Right Action Rail (hidden during center tap-and-hold clean view) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute right-2.5 sm:right-3 bottom-12 sm:bottom-14 z-30 flex flex-col items-center gap-1.5 sm:gap-2 transition-opacity duration-150 ${
            cleanViewActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={() => onLikeToggle(reel)}
            aria-label={reel.likedByMe ? 'Unlike skill' : 'Like skill'}
            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white drop-shadow"
          >
            <span
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full backdrop-blur-xs border flex items-center justify-center transition ${
                reel.likedByMe
                  ? 'bg-[#EA580C]/90 border-[#EA580C]'
                  : 'bg-black/45 hover:bg-black/65 border-white/10'
              }`}
            >
              <Heart
                className={`w-5 h-5 ${reel.likedByMe ? 'fill-white text-white' : 'text-white'}`}
              />
            </span>
            {reel.likesCount > 0 && (
              <span className="text-[11px] font-bold font-mono tabular-nums leading-none">
                {reel.likesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenComments(reel)}
            aria-label="Open comments"
            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white drop-shadow"
          >
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xs border border-white/10 flex items-center justify-center transition">
              <MessageCircle className="w-5 h-5" />
            </span>
            {reel.commentsCount > 0 && (
              <span className="text-[11px] font-bold font-mono tabular-nums leading-none">
                {reel.commentsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenShare(reel)}
            aria-label="Share skill"
            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white drop-shadow cursor-pointer"
          >
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xs border border-white/10 flex items-center justify-center transition">
              <Send className="w-5 h-5" />
            </span>
            {reel.sharesCount > 0 && (
              <span className="text-[11px] font-bold font-mono tabular-nums leading-none">
                {reel.sharesCount}
              </span>
            )}
          </button>

          {/* Slow Motion icon-only speed cycle below Share (resets to 1x on next video) */}
          <button
            type="button"
            onClick={() => {
              const currIdx = PLAYBACK_SPEEDS.indexOf(
                playbackSpeed as (typeof PLAYBACK_SPEEDS)[number]
              );
              const nextSpeed = PLAYBACK_SPEEDS[(currIdx + 1) % PLAYBACK_SPEEDS.length];
              setPlaybackSpeed(nextSpeed);
            }}
            aria-label={`Playback speed ${playbackSpeed}x`}
            title="Cycle playback speed (0.5x / 0.75x / 1x / 2x)"
            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white drop-shadow cursor-pointer"
          >
            <span
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full backdrop-blur-xs border flex items-center justify-center transition ${
                playbackSpeed !== 1
                  ? 'bg-[#EA580C]/90 border-[#EA580C] text-white'
                  : 'bg-black/45 hover:bg-black/65 border-white/10 text-white'
              }`}
            >
              <Gauge className="w-5 h-5" />
            </span>
            {playbackSpeed !== 1 && (
              <span className="text-[10px] font-bold font-mono tabular-nums leading-none text-[#FB923C]">
                {playbackSpeed}x
              </span>
            )}
          </button>

          {/* Save (+ real unique backend save count) */}
          {!isPostVideoProxy && onSaveToggle && (
            <button
              type="button"
              onClick={() => onSaveToggle(reel)}
              aria-label={reel.bookmarkedByMe ? 'Remove from saved' : 'Save skill'}
              title={reel.bookmarkedByMe ? 'Saved' : 'Save to collection'}
              className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white drop-shadow cursor-pointer"
            >
              <span
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full backdrop-blur-xs border flex items-center justify-center transition ${
                  reel.bookmarkedByMe
                    ? 'bg-[#EA580C]/90 border-[#EA580C]'
                    : 'bg-black/45 hover:bg-black/65 border-white/10'
                }`}
              >
                <Bookmark
                  className={`w-5 h-5 ${reel.bookmarkedByMe ? 'fill-white text-white' : 'text-white'}`}
                />
              </span>
              <span className="text-[10px] font-bold font-mono tabular-nums leading-none">
                {reel.bookmarksCount || 0}
              </span>
            </button>
          )}

          {/* Exit Full Screen icon directly below Save — visible ONLY when fullscreen is active */}
          {isFullscreen && (
            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label="Exit full screen"
              title="Exit full screen"
              className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center text-white drop-shadow cursor-pointer"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EA580C]/90 hover:bg-[#EA580C] backdrop-blur-xs border border-white/25 flex items-center justify-center transition">
                <Minimize2 className="w-5 h-5" />
              </span>
            </button>
          )}

          {/* Three-Dot Options Menu */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="More options"
            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-white drop-shadow cursor-pointer"
          >
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xs border border-white/10 flex items-center justify-center transition">
              <MoreHorizontal className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute skill' : 'Mute skill'}
            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center text-white drop-shadow cursor-pointer"
          >
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xs border border-white/10 flex items-center justify-center transition">
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </span>
          </button>
        </div>

        {/* Hold Speed / Rewind Chip */}
        {holdIndicator && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-black/75 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg">
            {holdIndicator === 'forward-2x' ? (
              <>
                <FastForward className="w-3.5 h-3.5" />
                <span>2x Speed</span>
              </>
            ) : (
              <>
                <Rewind className="w-3.5 h-3.5" />
                <span>2x Rewind</span>
              </>
            )}
          </div>
        )}

        {/* Three-Dot Options Sheet */}
        {menuOpen && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) setMenuOpen(false);
            }}
            className="absolute inset-0 z-40 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
          >
            <div className="w-full rounded-t-3xl bg-[#0F1624] border-t border-white/15 p-4 space-y-2 text-white">
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <span className="text-sm font-bold">Video Options</span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close options"
                  className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void handleToggleFullscreen();
                }}
                className="w-full flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-white/10 text-sm font-semibold text-left cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-[#EA580C]" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
                <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
              </button>

              {onToggleAutoScroll && (
                <label className="flex items-center justify-between py-2 px-1 text-sm font-semibold cursor-pointer">
                  <span>Auto-scroll to next video</span>
                  <input
                    type="checkbox"
                    checked={autoScroll}
                    onChange={onToggleAutoScroll}
                    className="w-4 h-4 accent-[#EA580C]"
                  />
                </label>
              )}

              {!isPostVideoProxy && (
                <button
                  type="button"
                  disabled={downloading || (reel.allowDownload === false && !canDelete)}
                  onClick={() => {
                    setMenuOpen(false);
                    void handleDownloadWatermarked();
                  }}
                  className="w-full flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-white/10 text-sm font-semibold disabled:opacity-45 text-left cursor-pointer"
                >
                  {downloading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    {reel.allowDownload === false && !canDelete
                      ? 'Download turned off'
                      : 'Download with watermark'}
                  </span>
                </button>
              )}

              {!isPostVideoProxy && onFeedback && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onFeedback(reel, 'INTERESTED');
                    }}
                    className="w-full flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-white/10 text-sm font-semibold text-left cursor-pointer"
                  >
                    <ThumbsUp
                      className={`w-4 h-4 ${feedbackValue === 'INTERESTED' ? 'text-[#EA580C]' : ''}`}
                    />
                    <span>Interested</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onFeedback(reel, 'NOT_INTERESTED');
                    }}
                    className="w-full flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-white/10 text-sm font-semibold text-left cursor-pointer"
                  >
                    <ThumbsDown className="w-4 h-4" />
                    <span>Not Interested</span>
                  </button>
                </>
              )}

              {!isPostVideoProxy && onReportReel && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onReportReel(reel);
                  }}
                  className="w-full flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-red-500/15 text-red-400 text-sm font-semibold text-left cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>Report video</span>
                </button>
              )}

              {canDelete && onDeleteReel && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteReel(reel);
                  }}
                  className="w-full flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-red-500/15 text-red-400 text-sm font-semibold text-left cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete video</span>
                </button>
              )}
            </div>
          </div>
        )}

        {downloading && (
          <div className="pointer-events-none absolute top-0 left-0 right-0 z-40 bg-black/85 backdrop-blur-xs px-3.5 py-2 border-b border-white/10">
            <div className="flex items-center justify-between text-[11px] font-bold text-white mb-1">
              <span>Downloading...</span>
              <span className="tabular-nums">{downloadPct > 0 ? `${downloadPct}%` : ''}</span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF6B00] transition-all duration-150"
                style={{ width: `${downloadPct > 0 ? downloadPct : 20}%` }}
              />
            </div>
          </div>
        )}

        {downloadNotice && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-40 max-w-[85%] px-3.5 py-2 rounded-xl bg-black/85 backdrop-blur-xs border border-white/15 text-xs font-bold text-white text-center shadow-lg">
            {downloadNotice}
          </div>
        )}

        {/* Expanded Description Overlay: fixed username header at top, max-height 70%, scrollable body below */}
        {captionExpanded && !cleanViewActive && reel.caption && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setCaptionExpanded(false);
            }}
            className="absolute inset-0 z-40 bg-black/5 flex flex-col justify-end px-4 pt-16 pb-20 cursor-pointer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[70%] pr-12 flex flex-col cursor-default"
            >
              <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5">
                <Link
                  to={creatorProfilePath}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 min-w-0 font-extrabold text-[14px] text-white hover:underline [text-shadow:0_1px_6px_rgba(0,0,0,0.92)]"
                >
                  <span className="truncate">
                    {reel.author?.username
                      ? `@${reel.author.username}`
                      : reel.author?.name || 'Athlete'}
                  </span>
                  {reel.author?.isVerifiedPlayer && (
                    <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
                  )}
                </Link>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCaptionExpanded(false);
                  }}
                  className="shrink-0 text-xs font-extrabold text-white/90 hover:text-white [text-shadow:0_1px_5px_rgba(0,0,0,0.9)] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar overscroll-contain">
                <p className="text-[13.5px] leading-relaxed text-white whitespace-pre-line [text-shadow:0_1px_6px_rgba(0,0,0,0.92)]">
                  {reel.caption.split(/([@#][a-zA-Z0-9._]+)/g).map((part, idx) => {
                    if (part.startsWith('@') && part.length > 1) {
                      return (
                        <Link
                          key={`m-${idx}`}
                          to={creatorProfilePath}
                          onClick={(e) => e.stopPropagation()}
                          className="font-bold text-orange-300 hover:underline"
                        >
                          {part}
                        </Link>
                      );
                    }
                    if (part.startsWith('#') && part.length > 1) {
                      return (
                        <span
                          key={`h-${idx}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-bold text-orange-300"
                        >
                          {part}
                        </span>
                      );
                    }
                    return <span key={`t-${idx}`}>{part}</span>;
                  })}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Bottom-Left Creator & Caption Overlay (hidden during center tap-and-hold clean view) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute left-3.5 right-16 bottom-8 sm:bottom-9 z-30 text-white space-y-1.5 transition-opacity duration-150 ${
            cleanViewActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              to={creatorProfilePath}
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="inline-flex items-center gap-2.5 min-w-0"
            >
              <AppImage
                src={reel.author?.avatarUrl}
                name={reel.author?.name || 'Athlete'}
                alt={reel.author?.name || 'Athlete'}
                variant="avatar"
                maxWidth={80}
                showSkeleton={false}
                className="w-9 h-9 rounded-full border-2 border-white/75 shrink-0 text-xs font-bold"
                fallbackClassName="bg-[#EA580C] text-white"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1 min-w-0">
                  <p className="text-sm font-bold leading-tight truncate [text-shadow:0_1px_5px_rgba(0,0,0,0.9)]">
                    {reel.author?.username
                      ? `@${reel.author.username}`
                      : reel.author?.name || 'Athlete'}
                  </p>
                  {reel.author?.isVerifiedPlayer && (
                    <BadgeCheck
                      aria-label="Verified Athlete"
                      className="w-4 h-4 text-emerald-400 shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]"
                    />
                  )}
                </div>
                <p className="text-[11px] text-white/95 font-medium truncate tabular-nums [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
                  {[
                    reel.sportType,
                    reel.skillTag,
                    reel.durationSeconds ? `${Math.round(reel.durationSeconds)}s` : '',
                    reel.viewsCount > 0 ? `${reel.viewsCount} views` : '',
                    reel.author?.availabilityStatus === 'OPEN_TO_JOIN'
                      ? 'Open to Join'
                      : reel.author?.availabilityStatus === 'LOOKING_FOR_TRIALS'
                        ? 'Seeking Trials'
                        : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </Link>

            {onFollowAuthor && reel.authorUserId && !isFollowingAuthor && (
              <button
                type="button"
                onClick={() => onFollowAuthor(reel.authorUserId)}
                className="min-h-[34px] px-3.5 py-1 rounded-lg bg-black/35 hover:bg-black/55 backdrop-blur-xs border border-white/45 text-xs font-bold text-white transition"
              >
                Follow
              </button>
            )}

            {reel.author?.isVerifiedPlayer && reel.author?.uniquePlayerId && (
              <Link
                to={`/player/${encodeURIComponent(reel.author.uniquePlayerId)}`}
                onClick={(e) => e.stopPropagation()}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-black/45 hover:bg-black/65 border border-white/25 text-[11px] font-mono font-bold text-emerald-300 inline-flex items-center"
              >
                {reel.author.uniquePlayerId}
              </Link>
            )}

            {onInviteAuthor && reel.authorUserId && (
              <button
                type="button"
                onClick={() => onInviteAuthor(reel)}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#EA580C]/90 hover:bg-[#EA580C] text-xs font-bold text-white inline-flex items-center gap-1 transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Invite</span>
              </button>
            )}
          </div>

          {reel.caption && !captionExpanded && (
            <button
              type="button"
              onClick={() => {
                if (reel.caption.length > 36) setCaptionExpanded(true);
              }}
              className="text-left block w-full transition cursor-pointer"
            >
              <p className="text-xs text-white leading-snug [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] line-clamp-1">
                {reel.caption}
              </p>
              {reel.caption.length > 36 && (
                <span className="text-[11px] font-bold text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
                  more
                </span>
              )}
            </button>
          )}
        </div>

        {/* Interactive Video Progress Scrub Bar (hidden during clean view, zero loader on scrub) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute inset-x-0 bottom-0 z-30 px-3.5 pb-2 pt-2.5 flex items-center gap-2.5 transition-opacity duration-150 ${
            cleanViewActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <input
            type="range"
            aria-label="Seek video"
            min={0}
            max={duration > 0 ? duration : 1}
            step={0.1}
            value={Math.min(currentTime, duration > 0 ? duration : 1)}
            onPointerDown={() => {
              scrubbingRef.current = true;
              setBuffering(false);
              if (bufferingTimerRef.current) {
                window.clearTimeout(bufferingTimerRef.current);
                bufferingTimerRef.current = null;
              }
            }}
            onPointerUp={() => {
              if (scrubClearTimerRef.current) window.clearTimeout(scrubClearTimerRef.current);
              scrubClearTimerRef.current = window.setTimeout(() => {
                scrubbingRef.current = false;
              }, 350);
            }}
            onChange={(e) => {
              const next = Number(e.target.value);
              const vid = videoRef.current;
              scrubbingRef.current = true;
              setBuffering(false);
              if (bufferingTimerRef.current) {
                window.clearTimeout(bufferingTimerRef.current);
                bufferingTimerRef.current = null;
              }
              if (scrubClearTimerRef.current) window.clearTimeout(scrubClearTimerRef.current);
              scrubClearTimerRef.current = window.setTimeout(() => {
                scrubbingRef.current = false;
              }, 350);
              if (vid && Number.isFinite(next)) {
                vid.currentTime = next;
                setCurrentTime(next);
              }
            }}
            style={{
              background: `linear-gradient(to right, #EA580C ${progressPct}%, rgba(255,255,255,0.3) ${progressPct}%)`,
            }}
            className="w-full h-1 rounded-full appearance-none cursor-pointer accent-[#EA580C] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#EA580C] [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#EA580C] [&::-moz-range-thumb]:border-0"
          />
          <span className="text-[11px] font-mono tabular-nums text-white/85 shrink-0">
            {fmtDuration(currentTime)} / {fmtDuration(duration)}
          </span>
        </div>
      </div>
    </div>
  );
}

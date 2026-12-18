import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Eye,
  EyeOff,
  Gauge,
  LayoutGrid,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SlidersHorizontal,
  Sun,
  Unlock,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MatchHighlightData } from '../../types/index.ts';
import type {
  LiveStreamPlayerController,
  PlayerPlaybackState,
} from './LiveStreamPlayer.tsx';

interface BroadcastPlayerControlsBarProps {
  visible: boolean;
  touchLocked?: boolean;
  lockedHintVisible?: boolean;
  isLiveStream: boolean;
  isFullscreenActive: boolean;
  isCompactStage?: boolean;
  useNativeControls: boolean;
  title: string;
  subtitle?: string;
  activeViewers?: number | null;
  canSeeViewers?: boolean;
  playbackState: PlayerPlaybackState;
  controller: LiveStreamPlayerController | null;
  highlights?: MatchHighlightData[];
  hasScoreboardBottomOverlay?: boolean;
  scoreboardVisible?: boolean;
  canToggleScoreboard?: boolean;
  brightnessPct: number;
  isNativeBrightness?: boolean;
  zoomScale?: number;
  canOpenMiniPlayer?: boolean;
  onBrightnessChange: (pct: number) => void;
  onResetZoom?: () => void;
  onBack: () => void;
  onToggleFullscreen: () => void;
  onToggleTouchLock: () => void;
  onToggleScoreboard?: () => void;
  onOpenMatchCenter?: () => void;
  onOpenMiniPlayer?: () => void;
  onUserInteraction: () => void;
  onPauseAutoHide: () => void;
  onResumeAutoHide: () => void;
}

export function formatClockTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatBehindDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export function BroadcastPlayerControlsBar({
  visible,
  touchLocked = false,
  lockedHintVisible = false,
  isLiveStream,
  isFullscreenActive,
  isCompactStage = false,
  useNativeControls,
  title,
  subtitle,
  activeViewers,
  canSeeViewers = false,
  playbackState,
  controller,
  highlights = [],
  hasScoreboardBottomOverlay = false,
  scoreboardVisible = true,
  canToggleScoreboard = false,
  brightnessPct,
  isNativeBrightness = false,
  zoomScale = 1,
  canOpenMiniPlayer = false,
  onBrightnessChange,
  onResetZoom,
  onBack,
  onToggleFullscreen,
  onToggleTouchLock,
  onToggleScoreboard,
  onOpenMatchCenter,
  onOpenMiniPlayer,
  onUserInteraction,
  onPauseAutoHide,
  onResumeAutoHide,
}: BroadcastPlayerControlsBarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubPreviewSeconds, setScrubPreviewSeconds] = useState<number | null>(null);
  const [catchingUpLive, setCatchingUpLive] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const brightnessTrackRef = useRef<HTMLDivElement | null>(null);
  const volumeTrackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!visible) {
      setSettingsOpen(false);
    }
  }, [visible]);

  useEffect(() => {
    if (catchingUpLive && playbackState.liveEdgeOffsetSeconds <= 60) {
      setCatchingUpLive(false);
    }
  }, [catchingUpLive, playbackState.liveEdgeOffsetSeconds]);

  useEffect(() => {
    if (!catchingUpLive) return;
    const t = window.setTimeout(() => setCatchingUpLive(false), 3000);
    return () => window.clearTimeout(t);
  }, [catchingUpLive]);

  const seekMin = isLiveStream ? playbackState.seekableStart || 0 : 0;
  const seekMax =
    isLiveStream && (playbackState.seekableEnd || 0) > 0
      ? playbackState.seekableEnd || playbackState.duration
      : playbackState.duration;
  const seekSpan = Math.max(0, seekMax - seekMin);

  const canSeekTimeline = Boolean(
    playbackState.isSeekable && seekSpan > 0 && (!isLiveStream || seekSpan > 15)
  );

  // Strictly show Go Live button ONLY when live DVR playback is > 60 seconds behind live edge
  const showGoLiveButton = Boolean(
    isLiveStream && playbackState.isSeekable && playbackState.liveEdgeOffsetSeconds > 60
  );

  const activeTime =
    isScrubbing && scrubPreviewSeconds !== null
      ? scrubPreviewSeconds
      : playbackState.currentTime;

  const progressPct =
    seekSpan > 0
      ? Math.min(100, Math.max(0, ((activeTime - seekMin) / seekSpan) * 100))
      : 0;
  const bufferedPct = Math.min(
    100,
    Math.max(progressPct, (playbackState.bufferedFraction || 0) * 100)
  );

  const keyMoments =
    !isLiveStream && seekSpan > 0
      ? highlights.filter(
          (h) =>
            typeof h.videoTimestampSeconds === 'number' &&
            h.videoTimestampSeconds >= seekMin &&
            h.videoTimestampSeconds <= seekMax
        )
      : [];

  const availableRates = (playbackState.availablePlaybackRates || [1]).filter((r) =>
    Number.isFinite(r)
  );
  const canAdjustSpeed = !isLiveStream && availableRates.length > 1;
  const availableQualities = playbackState.availableQualities || [];
  const canAdjustQuality = availableQualities.length > 1;
  const canNativePip = Boolean(playbackState.supportsNativePip && controller?.toggleNativePip);
  const canPipButton = canNativePip || (!isFullscreenActive && canOpenMiniPlayer);
  const hasSettingsOptions =
    canAdjustSpeed || canAdjustQuality || canToggleScoreboard || isFullscreenActive;

  const computeTimeFromClientX = useCallback(
    (clientX: number): number => {
      const el = trackRef.current;
      if (!el || seekSpan <= 0) return seekMin;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return seekMin;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return Math.round(seekMin + ratio * seekSpan);
    },
    [seekMin, seekSpan]
  );

  const handleTimelinePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canSeekTimeline) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onPauseAutoHide();
    setIsScrubbing(true);
    setScrubPreviewSeconds(computeTimeFromClientX(e.clientX));
  };

  const handleTimelinePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing || !canSeekTimeline) return;
    e.stopPropagation();
    setScrubPreviewSeconds(computeTimeFromClientX(e.clientX));
  };

  const handleTimelinePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    const targetSec = scrubPreviewSeconds ?? computeTimeFromClientX(e.clientX);
    setIsScrubbing(false);
    setScrubPreviewSeconds(null);
    controller?.seekTo(targetSec);
    onResumeAutoHide();
    onUserInteraction();
  };

  const updateVerticalSlider = (
    el: HTMLDivElement | null,
    clientY: number,
    minVal: number,
    maxVal: number,
    onChange: (val: number) => void
  ) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
    onChange(Math.round(minVal + ratio * (maxVal - minVal)));
  };

  if (useNativeControls) return null;

  // Screen Lock Mode Overlay: keeps accidental touches from disrupting live video
  if (touchLocked) {
    return (
      <div
        data-player-lock-overlay="true"
        className="pointer-events-none absolute inset-0 z-35 flex items-end justify-center pb-6 sm:pb-8 safe-pb"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleTouchLock();
          }}
          className={`pointer-events-auto min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/80 hover:bg-black text-white border border-white/25 backdrop-blur-md text-xs font-bold shadow-2xl transition-opacity duration-200 cursor-pointer ${
            lockedHintVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <Unlock className="w-4 h-4 text-[#EA580C]" />
          <span>Screen Locked · Tap to Unlock</span>
        </button>
      </div>
    );
  }

  const effectiveVolume = playbackState.muted ? 0 : playbackState.volume;
  const sideSliderHeightClass = isCompactStage && !isFullscreenActive ? 'h-16' : 'h-24 sm:h-28';

  return (
    <div
      data-player-hud-root="true"
      className={`pointer-events-none absolute inset-0 z-30 flex flex-col justify-between transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* 1. TOP BAR */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          onUserInteraction();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className={`${
          visible ? 'pointer-events-auto' : 'pointer-events-none'
        } relative bg-gradient-to-b from-black/85 via-black/45 to-transparent px-2.5 sm:px-4 pt-2 sm:pt-3 pb-6 ${
          isFullscreenActive ? 'safe-pt safe-px' : ''
        } flex items-center justify-between gap-2 text-white`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBack();
            }}
            aria-label={isFullscreenActive ? 'Exit fullscreen' : 'Go back'}
            className="h-11 w-11 sm:h-10 sm:w-10 -ml-1 inline-flex items-center justify-center rounded-full hover:bg-white/15 active:bg-white/25 text-white transition cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="truncate font-display text-xs sm:text-sm md:text-base font-bold text-white drop-shadow">
                {title}
              </h2>
              {canSeeViewers && typeof activeViewers === 'number' && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-white/80 shrink-0">
                  <Users className="w-3 h-3" />
                  <span>{activeViewers}</span>
                </span>
              )}
            </div>
            {subtitle && (
              <p className="truncate text-[11px] text-white/75 font-medium drop-shadow">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {zoomScale > 1.02 && onResetZoom && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onResetZoom();
                onUserInteraction();
              }}
              className="min-h-[36px] px-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-mono font-bold text-white whitespace-nowrap cursor-pointer"
            >
              {zoomScale.toFixed(1)}x · Fit
            </button>
          )}

          {isFullscreenActive && onOpenMatchCenter && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenMatchCenter();
                onUserInteraction();
              }}
              aria-label="Open Match Center"
              title="Match Center & Chat"
              className="min-h-[44px] sm:min-h-[38px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4 text-[#EA580C]" />
              <span className="hidden sm:inline">Match Center</span>
            </button>
          )}

          {canPipButton && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (canNativePip) {
                  void controller?.toggleNativePip?.();
                } else {
                  onOpenMiniPlayer?.();
                }
                onUserInteraction();
              }}
              aria-label="Picture in Picture"
              title="Picture-in-Picture"
              className="h-11 w-11 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full hover:bg-white/15 text-white transition cursor-pointer"
            >
              <PictureInPicture2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {hasSettingsOptions && (
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSettingsOpen((v) => !v);
                  onUserInteraction();
                }}
                aria-label="Player Settings"
                aria-expanded={settingsOpen}
                title="Playback Settings"
                className={`h-11 w-11 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full transition cursor-pointer ${
                  settingsOpen ? 'bg-[#EA580C] text-white' : 'hover:bg-white/15 text-white'
                }`}
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {settingsOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-12 z-40 w-60 rounded-xl bg-slate-950/95 border border-white/15 backdrop-blur-md shadow-2xl p-3 space-y-3 text-xs text-white"
                >
                  {canAdjustSpeed && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>Playback Speed</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {availableRates.map((rate) => {
                          const active = Math.abs((playbackState.playbackRate || 1) - rate) < 0.01;
                          return (
                            <button
                              key={rate}
                              type="button"
                              onClick={() => {
                                controller?.setPlaybackRate?.(rate);
                                onUserInteraction();
                              }}
                              className={`min-h-[32px] px-2.5 rounded-lg font-mono font-bold transition cursor-pointer ${
                                active
                                  ? 'bg-[#EA580C] text-white'
                                  : 'bg-white/10 hover:bg-white/20 text-slate-200'
                              }`}
                            >
                              {rate}x
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {canAdjustQuality && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>Stream Quality ({playbackState.qualityLabel || 'Auto'})</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                        {availableQualities.map((q) => {
                          const active = (playbackState.qualityLabel || 'Auto') === q.label;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                controller?.setQuality?.(q.id);
                                setSettingsOpen(false);
                                onUserInteraction();
                              }}
                              className={`min-h-[32px] px-2.5 rounded-lg font-semibold transition cursor-pointer ${
                                active
                                  ? 'bg-[#EA580C] text-white'
                                  : 'bg-white/10 hover:bg-white/20 text-slate-200'
                              }`}
                            >
                              {q.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {canToggleScoreboard && onToggleScoreboard && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleScoreboard();
                        onUserInteraction();
                      }}
                      className="w-full min-h-[38px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-between font-semibold cursor-pointer"
                    >
                      <span>Scoreboard Overlay</span>
                      <span className="text-[#EA580C] font-bold">
                        {scoreboardVisible ? 'Shown' : 'Hidden'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onToggleTouchLock();
                    }}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-between font-semibold cursor-pointer"
                  >
                    <span>Lock Touch Controls</span>
                    <Lock className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. MIDDLE BAND: LEFT BRIGHTNESS SLIDER | CENTER PLAYBACK CONTROLS | RIGHT VOLUME SLIDER */}
      <div className="relative flex-1 flex items-center justify-between px-2.5 sm:px-5">
        {/* Left Vertical Brightness Bar */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onUserInteraction();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          title={isNativeBrightness ? 'Screen Brightness' : 'Video Brightness'}
          className={`${
            visible ? 'pointer-events-auto' : 'pointer-events-none'
          } flex flex-col items-center gap-1.5 select-none`}
        >
          <Sun className="w-4 h-4 text-white/90 drop-shadow" />
          <div
            ref={brightnessTrackRef}
            role="slider"
            aria-label={isNativeBrightness ? 'Screen brightness' : 'Video brightness'}
            aria-valuemin={isNativeBrightness ? 10 : 35}
            aria-valuemax={100}
            aria-valuenow={brightnessPct}
            onPointerDown={(e) => {
              e.stopPropagation();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              onPauseAutoHide();
              updateVerticalSlider(
                brightnessTrackRef.current,
                e.clientY,
                isNativeBrightness ? 10 : 35,
                100,
                onBrightnessChange
              );
            }}
            onPointerMove={(e) => {
              if (e.buttons === 0 && e.pointerType === 'mouse') return;
              if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerType === 'mouse') {
                return;
              }
              e.stopPropagation();
              updateVerticalSlider(
                brightnessTrackRef.current,
                e.clientY,
                isNativeBrightness ? 10 : 35,
                100,
                onBrightnessChange
              );
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              try {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              } catch {
                // ignore
              }
              onResumeAutoHide();
              onUserInteraction();
            }}
            className={`w-7 ${sideSliderHeightClass} flex items-center justify-center cursor-pointer touch-none`}
          >
            <div className="w-1.5 h-full rounded-full bg-white/30 overflow-hidden flex flex-col justify-end">
              <div
                style={{ height: `${Math.max(8, Math.min(100, brightnessPct))}%` }}
                className="w-full rounded-full bg-white transition-[height] duration-75"
              />
            </div>
          </div>
        </div>

        {/* Center Controls: -10s | Play/Pause | +10s */}
        <div
          className={`${
            visible ? 'pointer-events-auto' : 'pointer-events-none'
          } flex items-center justify-center gap-5 sm:gap-10`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {canSeekTimeline && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                controller?.seekBy(-10);
                onUserInteraction();
              }}
              aria-label="Rewind 10 seconds"
              title="Rewind 10s"
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-black/35 hover:bg-black/60 active:scale-95 text-white flex flex-col items-center justify-center transition cursor-pointer backdrop-blur-[2px]"
            >
              <RotateCcw className="w-6 h-6 sm:w-7 sm:h-7" />
              <span className="text-[9px] font-mono font-extrabold -mt-1">10</span>
            </button>
          )}

          <button
            type="button"
            data-player-center-play="true"
            onClick={(e) => {
              e.stopPropagation();
              controller?.togglePlay();
              onUserInteraction();
            }}
            aria-label={playbackState.playing ? 'Pause video' : 'Play video'}
            className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-black/55 hover:bg-[#EA580C] active:scale-95 border border-white/25 text-white flex items-center justify-center shadow-2xl backdrop-blur-sm transition cursor-pointer"
          >
            {playbackState.buffering && playbackState.playing ? (
              <Loader2 className="w-7 h-7 animate-spin" />
            ) : playbackState.playing ? (
              <Pause className="w-7 h-7 sm:w-8 sm:h-8 fill-current" />
            ) : (
              <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
            )}
          </button>

          {canSeekTimeline && (
            <button
              type="button"
              disabled={isLiveStream && playbackState.atLiveEdge}
              onClick={(e) => {
                e.stopPropagation();
                controller?.seekBy(10);
                onUserInteraction();
              }}
              aria-label="Forward 10 seconds"
              title="Forward 10s"
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-black/35 hover:bg-black/60 active:scale-95 text-white flex flex-col items-center justify-center transition cursor-pointer backdrop-blur-[2px] disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <RotateCw className="w-6 h-6 sm:w-7 sm:h-7" />
              <span className="text-[9px] font-mono font-extrabold -mt-1">10</span>
            </button>
          )}
        </div>

        {/* Right Vertical Volume Bar + Mute Toggle */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onUserInteraction();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className={`${
            visible ? 'pointer-events-auto' : 'pointer-events-none'
          } flex flex-col items-center gap-1.5 select-none`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              controller?.toggleMute();
              onUserInteraction();
            }}
            aria-label={playbackState.muted ? 'Unmute audio' : 'Mute audio'}
            title={playbackState.muted ? 'Unmute' : 'Mute'}
            className="p-1 rounded-full hover:bg-white/15 text-white cursor-pointer"
          >
            {playbackState.muted || effectiveVolume === 0 ? (
              <VolumeX className="w-4 h-4 text-red-400 drop-shadow" />
            ) : (
              <Volume2 className="w-4 h-4 text-white/90 drop-shadow" />
            )}
          </button>

          <div
            ref={volumeTrackRef}
            role="slider"
            aria-label="Volume"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={effectiveVolume}
            onPointerDown={(e) => {
              e.stopPropagation();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              onPauseAutoHide();
              updateVerticalSlider(volumeTrackRef.current, e.clientY, 0, 100, (vol) =>
                controller?.setVolume(vol)
              );
            }}
            onPointerMove={(e) => {
              if (e.buttons === 0 && e.pointerType === 'mouse') return;
              if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerType === 'mouse') {
                return;
              }
              e.stopPropagation();
              updateVerticalSlider(volumeTrackRef.current, e.clientY, 0, 100, (vol) =>
                controller?.setVolume(vol)
              );
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              try {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              } catch {
                // ignore
              }
              onResumeAutoHide();
              onUserInteraction();
            }}
            className={`w-7 ${sideSliderHeightClass} flex items-center justify-center cursor-pointer touch-none`}
          >
            <div className="w-1.5 h-full rounded-full bg-white/30 overflow-hidden flex flex-col justify-end">
              <div
                style={{ height: `${Math.max(0, Math.min(100, effectiveVolume))}%` }}
                className="w-full rounded-full bg-white transition-[height] duration-75"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM TIMELINE + UTILITY CONTROLS */}
      <div
        data-player-bottom-bar="true"
        onClick={(e) => {
          e.stopPropagation();
          onUserInteraction();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className={`${
          visible ? 'pointer-events-auto' : 'pointer-events-none'
        } relative bg-gradient-to-t from-black/95 via-black/65 to-transparent px-3 sm:px-5 pt-6 pb-2.5 sm:pb-3.5 ${
          isFullscreenActive ? 'safe-pb safe-px' : ''
        } ${
          hasScoreboardBottomOverlay
            ? isFullscreenActive
              ? 'mb-[5.25rem] sm:mb-[5.75rem]'
              : 'mb-[4.35rem] sm:mb-[4.75rem]'
            : ''
        } space-y-2`}
      >
        {/* Timestamp / LIVE Status / Go Live (>60s behind) / Fullscreen Toggle */}
        <div className="flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            {isLiveStream ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold tracking-wider uppercase text-white drop-shadow">
                <span
                  className={`h-2 w-2 rounded-full ${
                    showGoLiveButton ? 'bg-amber-400' : 'bg-[#FF2E4C]'
                  }`}
                />
                <span>
                  {showGoLiveButton
                    ? `BEHIND LIVE (-${formatBehindDuration(playbackState.liveEdgeOffsetSeconds)})`
                    : 'LIVE'}
                </span>
              </span>
            ) : canSeekTimeline ? (
              <span className="font-mono tabular-nums text-[11px] sm:text-xs text-white/95 font-semibold drop-shadow">
                {formatClockTime(activeTime)}
              </span>
            ) : (
              <span />
            )}

            {/* Strictly shown ONLY when live DVR playback is > 60 seconds behind live edge */}
            {showGoLiveButton && (
              <button
                type="button"
                data-player-go-live="true"
                disabled={catchingUpLive}
                onClick={(e) => {
                  e.stopPropagation();
                  setCatchingUpLive(true);
                  controller?.jumpToLive();
                  onUserInteraction();
                }}
                className="min-h-[30px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF2E4C] hover:bg-red-600 text-white text-[11px] font-extrabold uppercase tracking-wide shadow-lg cursor-pointer whitespace-nowrap disabled:opacity-75"
              >
                {catchingUpLive ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                )}
                <span>{catchingUpLive ? 'Catching Up...' : 'Go Live'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isLiveStream && canSeekTimeline && (
              <span className="font-mono tabular-nums text-[11px] sm:text-xs text-white/85 font-semibold drop-shadow">
                {formatClockTime(seekMax)}
              </span>
            )}

            <button
              type="button"
              data-player-fullscreen-button="true"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFullscreen();
                onUserInteraction();
              }}
              aria-label={isFullscreenActive ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreenActive ? 'Exit fullscreen' : 'Fullscreen'}
              className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md transition cursor-pointer shrink-0"
            >
              {isFullscreenActive ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Interactive Timeline / DVR Seekbar with Scrub Preview Tooltip */}
        {canSeekTimeline && (
          <div
            ref={trackRef}
            role="slider"
            aria-label="Seek video timeline"
            aria-valuemin={Math.floor(seekMin)}
            aria-valuemax={Math.floor(seekMax)}
            aria-valuenow={Math.floor(activeTime)}
            onPointerDown={handleTimelinePointerDown}
            onPointerMove={handleTimelinePointerMove}
            onPointerUp={handleTimelinePointerUp}
            onPointerCancel={handleTimelinePointerUp}
            className="relative w-full h-6 flex items-center cursor-pointer touch-none group select-none"
          >
            {isScrubbing && scrubPreviewSeconds !== null && (
              <div
                style={{ left: `${Math.min(92, Math.max(8, progressPct))}%` }}
                className="pointer-events-none absolute -top-8 -translate-x-1/2 px-2 py-0.5 rounded-md bg-slate-950/95 border border-white/20 text-white font-mono text-[11px] font-bold shadow-lg whitespace-nowrap"
              >
                {isLiveStream
                  ? `-${formatBehindDuration(Math.max(0, seekMax - scrubPreviewSeconds))}`
                  : formatClockTime(scrubPreviewSeconds)}
              </div>
            )}

            <div className="relative w-full h-1 group-hover:h-1.5 transition-all rounded-full bg-white/25 overflow-visible">
              {/* Buffered segment */}
              <div
                style={{ width: `${bufferedPct}%` }}
                className="absolute inset-y-0 left-0 rounded-full bg-white/40"
              />
              {/* Active progress fill */}
              <div
                style={{ width: `${progressPct}%` }}
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#EA580C] to-orange-400"
              />
              {/* Key Moments highlight dots */}
              {keyMoments.map((moment) => {
                const pct = Math.min(
                  98.5,
                  Math.max(1.5, ((moment.videoTimestampSeconds - seekMin) / seekSpan) * 100)
                );
                const momentId =
                  moment.id || `${moment.videoTimestampSeconds}-${moment.eventType}`;
                return (
                  <span
                    key={momentId}
                    aria-hidden="true"
                    style={{ left: `${pct}%` }}
                    className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-1.5 h-1.5 rounded-full bg-amber-300 shadow-sm"
                  />
                );
              })}
              {/* Thumb handle */}
              <span
                aria-hidden="true"
                style={{ left: `${progressPct}%` }}
                className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EA580C] ring-2 ring-white shadow-md transition-transform ${
                  isScrubbing ? 'w-4 h-4 scale-110' : 'w-3 h-3 group-hover:w-3.5 group-hover:h-3.5'
                }`}
              />
            </div>
          </div>
        )}

        {/* Compact Utility Bar (only genuinely supported actions — zero dummy buttons) */}
        <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] font-semibold text-white/90 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleTouchLock();
              }}
              className="min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>

            {canToggleScoreboard && onToggleScoreboard && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleScoreboard();
                  onUserInteraction();
                }}
                className="min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer"
              >
                {scoreboardVisible ? (
                  <EyeOff className="w-3.5 h-3.5 text-orange-300" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-emerald-300" />
                )}
                <span>{scoreboardVisible ? 'Hide Score' : 'Show Score'}</span>
              </button>
            )}

            {canAdjustSpeed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const cur = playbackState.playbackRate || 1;
                  const idx = availableRates.findIndex((r) => Math.abs(r - cur) < 0.01);
                  const next = availableRates[(idx + 1) % availableRates.length] || 1;
                  controller?.setPlaybackRate?.(next);
                  onUserInteraction();
                }}
                className="min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer"
              >
                <Gauge className="w-3.5 h-3.5" />
                <span className="font-mono">{playbackState.playbackRate || 1}x</span>
              </button>
            )}

            {canAdjustQuality && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSettingsOpen((v) => !v);
                  onUserInteraction();
                }}
                className="min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{playbackState.qualityLabel || 'Auto'}</span>
              </button>
            )}
          </div>

          {!isFullscreenActive && canSeeViewers && typeof activeViewers === 'number' && (
            <span className="sm:hidden inline-flex items-center gap-1 text-[11px] font-mono text-white/75 shrink-0">
              <Users className="w-3 h-3" />
              <span>{activeViewers}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}


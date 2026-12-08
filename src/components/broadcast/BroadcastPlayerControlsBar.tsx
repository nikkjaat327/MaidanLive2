import {
  FastForward,
  Maximize2,
  Minimize2,
  PanelRightOpen,
  Pause,
  Play,
  Radio,
  Rewind,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  LiveStreamPlayerController,
  PlayerPlaybackState,
} from './LiveStreamPlayer.tsx';

interface BroadcastPlayerControlsBarProps {
  visible: boolean;
  isLiveStream: boolean;
  isFullscreenActive: boolean;
  useNativeControls: boolean;
  playbackState: PlayerPlaybackState;
  controller: LiveStreamPlayerController | null;
  hasScoreboardBottomOverlay?: boolean;
  onToggleNativeControls: () => void;
  onToggleFullscreen: () => void;
  onOpenStatsDrawer?: () => void;
  onUserInteraction: () => void;
}

function formatClockTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function BroadcastPlayerControlsBar({
  visible,
  isLiveStream,
  isFullscreenActive,
  useNativeControls,
  playbackState,
  controller,
  hasScoreboardBottomOverlay = false,
  onToggleNativeControls,
  onToggleFullscreen,
  onOpenStatsDrawer,
  onUserInteraction,
}: BroadcastPlayerControlsBarProps) {
  if (useNativeControls) return null;

  const progressPct =
    playbackState.duration > 0
      ? Math.min(100, Math.max(0, (playbackState.currentTime / playbackState.duration) * 100))
      : 0;
  const isBehindLive =
    isLiveStream &&
    !playbackState.atLiveEdge &&
    playbackState.liveEdgeOffsetSeconds > 5;

  return (
    <div
      data-player-bottom-bar="true"
      onClick={(e) => {
        e.stopPropagation();
        onUserInteraction();
      }}
      className={`pointer-events-none absolute inset-x-0 z-30 transition-opacity duration-200 ${
        hasScoreboardBottomOverlay ? 'bottom-12 sm:bottom-14' : 'bottom-0'
      } ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <div
        className={`${
          visible ? 'pointer-events-auto' : 'pointer-events-none'
        } bg-gradient-to-t from-black/90 via-black/60 to-transparent px-2.5 sm:px-4 pt-6 pb-2 sm:pb-2.5 ${
          isFullscreenActive ? 'safe-pb safe-px' : ''
        } space-y-1.5`}
      >
        {/* Scrubbing progress bar strictly for VOD / Replay */}
        {!isLiveStream && playbackState.duration > 0 && (
          <div className="w-full flex items-center gap-2">
            <input
              type="range"
              aria-label="Seek video timeline"
              min={0}
              max={Math.floor(playbackState.duration)}
              value={Math.floor(playbackState.currentTime)}
              onChange={(e) => {
                controller?.seekTo(Number(e.target.value));
                onUserInteraction();
              }}
              style={{
                background: `linear-gradient(to right, #EA580C ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%)`,
              }}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#EA580C]"
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => {
                controller?.togglePlay();
                onUserInteraction();
              }}
              aria-label={playbackState.playing ? 'Pause video' : 'Play video'}
              title={playbackState.playing ? 'Pause' : 'Play'}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              {playbackState.playing ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            {/* Rewind / Forward 10s strictly disabled on LIVE streams */}
            {!isLiveStream && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    controller?.seekBy(-10);
                    onUserInteraction();
                  }}
                  aria-label="Rewind 10 seconds"
                  title="Rewind 10s"
                  className="min-h-[38px] px-2 inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono font-bold text-white transition cursor-pointer"
                >
                  <Rewind className="w-3.5 h-3.5" />
                  <span>10s</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    controller?.seekBy(10);
                    onUserInteraction();
                  }}
                  aria-label="Forward 10 seconds"
                  title="Forward 10s"
                  className="min-h-[38px] px-2 inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono font-bold text-white transition cursor-pointer"
                >
                  <span>10s</span>
                  <FastForward className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                controller?.toggleMute();
                onUserInteraction();
              }}
              aria-label={playbackState.muted ? 'Unmute audio' : 'Mute audio'}
              title={playbackState.muted ? 'Unmute' : 'Mute'}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              {playbackState.muted ? (
                <VolumeX className="w-4 h-4 text-red-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            {isLiveStream ? (
              <button
                type="button"
                onClick={() => {
                  controller?.jumpToLive();
                  onUserInteraction();
                }}
                title={
                  isBehindLive
                    ? `Behind live by ${playbackState.liveEdgeOffsetSeconds}s — tap to jump to live edge`
                    : 'Live broadcast synced'
                }
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wider uppercase transition cursor-pointer ${
                  isBehindLive
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-red-600/90 hover:bg-red-600 text-white'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isBehindLive ? 'bg-slate-950' : 'bg-white animate-pulse'
                  }`}
                />
                <Radio className="w-3 h-3 hidden sm:inline" />
                <span>
                  {isBehindLive
                    ? `BEHIND LIVE (-${playbackState.liveEdgeOffsetSeconds}s) · GO LIVE`
                    : 'LIVE'}
                </span>
              </button>
            ) : (
              playbackState.duration > 0 && (
                <span className="hidden xs:inline-block font-mono tabular-nums text-[11px] text-slate-200 px-1.5">
                  {formatClockTime(playbackState.currentTime)} /{' '}
                  {formatClockTime(playbackState.duration)}
                </span>
              )
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            {isFullscreenActive && onOpenStatsDrawer && (
              <button
                type="button"
                onClick={() => {
                  onOpenStatsDrawer();
                  onUserInteraction();
                }}
                aria-label="Open match stats and live chat drawer"
                title="Stats & Chat"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-[11px] font-bold text-white transition cursor-pointer"
              >
                <PanelRightOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Stats / Chat</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onToggleNativeControls();
                onUserInteraction();
              }}
              aria-label="Switch to native YouTube player controls"
              title="Use native player controls"
              className="min-h-[38px] px-2 inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-slate-200 transition cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Native YT</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleFullscreen();
                onUserInteraction();
              }}
              aria-label={isFullscreenActive ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              {isFullscreenActive ? (
                <Minimize2 className="w-4 h-4 text-orange-400" />
              ) : (
                <Maximize2 className="w-4 h-4 text-orange-400" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

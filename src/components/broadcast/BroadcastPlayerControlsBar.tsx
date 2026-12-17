import { Maximize2, Minimize2 } from 'lucide-react';
import type { MatchHighlightData } from '../../types/index.ts';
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
  highlights?: MatchHighlightData[];
  hasScoreboardBottomOverlay?: boolean;
  onToggleFullscreen: () => void;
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
  highlights = [],
  hasScoreboardBottomOverlay = false,
  onToggleFullscreen,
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

  const keyMoments =
    !isLiveStream && playbackState.duration > 0
      ? highlights.filter(
          (h) =>
            typeof h.videoTimestampSeconds === 'number' &&
            h.videoTimestampSeconds >= 0 &&
            h.videoTimestampSeconds <= playbackState.duration
        )
      : [];

  return (
    <div
      data-player-bottom-bar="true"
      onClick={(e) => {
        e.stopPropagation();
        onUserInteraction();
      }}
      className={`pointer-events-none absolute inset-x-0 z-30 transition-opacity duration-200 ${
        hasScoreboardBottomOverlay
          ? isFullscreenActive
            ? 'bottom-[4.75rem] sm:bottom-[5.25rem]'
            : 'bottom-12 sm:bottom-14'
          : 'bottom-0'
      } ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <div
        className={`${
          visible ? 'pointer-events-auto' : 'pointer-events-none'
        } bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3 sm:px-4 pt-8 pb-2.5 sm:pb-3 ${
          isFullscreenActive ? 'safe-pb safe-px' : ''
        } space-y-2`}
      >
        {/* Sleek JioHotstar-style edge timeline scrubber for VOD / Replays */}
        {!isLiveStream && playbackState.duration > 0 && (
          <div className="relative w-full flex items-center group">
            {keyMoments.map((moment) => {
              const pct = Math.min(
                98.5,
                Math.max(1.5, (moment.videoTimestampSeconds / playbackState.duration) * 100)
              );
              const momentId = moment.id || `${moment.videoTimestampSeconds}-${moment.eventType}`;
              return (
                <span
                  key={momentId}
                  aria-hidden="true"
                  style={{ left: `${pct}%` }}
                  className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-sm"
                />
              );
            })}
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
                background: `linear-gradient(to right, #2563EB 0%, #EA580C ${progressPct}%, rgba(255,255,255,0.24) ${progressPct}%)`,
              }}
              className="w-full h-1 group-hover:h-1.5 transition-all rounded-full appearance-none cursor-pointer accent-[#EA580C]"
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-2 min-w-0">
            {isLiveStream ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold tracking-wider uppercase text-white/95 drop-shadow">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isBehindLive ? 'bg-amber-400' : 'bg-[#FF2E4C]'
                  }`}
                />
                <span>
                  {isBehindLive
                    ? `LIVE (-${playbackState.liveEdgeOffsetSeconds}s)`
                    : 'LIVE'}
                </span>
              </span>
            ) : playbackState.duration > 0 ? (
              <span className="font-mono tabular-nums text-[11px] sm:text-xs text-white/90 font-medium drop-shadow">
                {formatClockTime(playbackState.currentTime)}
                <span className="text-white/50 mx-1">/</span>
                <span className="text-white/70">{formatClockTime(playbackState.duration)}</span>
              </span>
            ) : (
              <span />
            )}
          </div>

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
            className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md transition cursor-pointer shrink-0 shadow-lg"
          >
            {isFullscreenActive ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, GripHorizontal, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useFloatingCustomerPlayer } from '../../context/FloatingCustomerPlayerContext.tsx';
import {
  LiveStreamPlayer,
  type LiveStreamPlayerController,
  type PlayerPlaybackState,
} from '../broadcast/LiveStreamPlayer.tsx';

const VALID_YT_ID = /^[a-zA-Z0-9_-]{11}$/;

export function FloatingCustomerPlayer() {
  const location = useLocation();
  const { floatingStream, closeFloatingPlayer } = useFloatingCustomerPlayer();
  const controllerRef = useRef<LiveStreamPlayerController | null>(null);
  const [playback, setPlayback] = useState<PlayerPlaybackState>({
    playing: true,
    muted: false,
    volume: 100,
    currentTime: 0,
    duration: 0,
    ready: false,
    liveEdgeOffsetSeconds: 0,
    atLiveEdge: true,
  });

  // Drag offset from default bottom-right anchor (dx, dy)
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  useEffect(() => {
    setOffset({ x: 0, y: 0 });
  }, [floatingStream?.id]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: PointerEvent) => {
      const st = dragRef.current;
      if (!st.active) return;
      const dx = e.clientX - st.startX;
      const dy = e.clientY - st.startY;
      const vw = window.innerWidth || 1024;
      const vh = window.innerHeight || 768;
      const maxLeft = -(vw - 260);
      const maxUp = -(vh - 200);
      setOffset({
        x: Math.max(maxLeft, Math.min(16, st.origX + dx)),
        y: Math.max(maxUp, Math.min(48, st.origY + dy)),
      });
    };

    const handleUp = () => {
      dragRef.current.active = false;
      setIsDragging(false);
      const vw = window.innerWidth || 1024;
      const vh = window.innerHeight || 768;
      const cardW = vw < 640 ? 240 : 300;
      const snapLeftX = Math.min(-12, -(vw - cardW - 24));
      const snapTopY = Math.min(-24, -(vh - 240));
      setOffset((prev) => ({
        x: prev.x < snapLeftX / 2 ? snapLeftX : 0,
        y: prev.y < snapTopY / 2 ? snapTopY : 0,
      }));
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isDragging]);

  if (!floatingStream) return null;

  const pathname = location.pathname || '/';
  const isRestrictedRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/broadcaster') ||
    pathname.startsWith('/broadcast/overlay/view') ||
    pathname.startsWith('/camera-connect');

  if (isRestrictedRoute) return null;

  // Auto-hide when actively viewing this exact match page so dual audio never happens
  if (pathname === `/live/${floatingStream.id}` || pathname.startsWith(`/live/${floatingStream.id}/`)) {
    return null;
  }

  const hasValidFeed =
    floatingStream.provider === 'mediamtx'
      ? Boolean(floatingStream.mediamtxPlaybackUrl || floatingStream.mediamtxWebrtcUrl)
      : VALID_YT_ID.test((floatingStream.youtubeVideoId || '').trim());

  if (!hasValidFeed) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target instanceof Element && e.target.closest('button, a')) return;
    e.preventDefault();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
    setIsDragging(true);
  };

  return (
    <aside
      data-no-pull-refresh="true"
      aria-label="Floating live match player"
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
      className={`fixed bottom-20 md:bottom-5 right-3 md:right-5 z-[85] w-[240px] sm:w-[300px] rounded-2xl overflow-hidden bg-slate-950 text-white border border-slate-700/90 shadow-2xl select-none ${
        isDragging ? '' : 'transition-transform duration-200 ease-out'
      }`}
    >
      {/* Drag Bar */}
      <div
        onPointerDown={startDrag}
        className={`h-9 px-2.5 flex items-center justify-between gap-1.5 bg-slate-900 border-b border-slate-800 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-[11px] font-bold tracking-tight truncate text-white">
            {floatingStream.title}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => controllerRef.current?.togglePlay()}
            aria-label={playback.playing ? 'Pause mini player' : 'Play mini player'}
            title={playback.playing ? 'Pause' : 'Play'}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {playback.playing ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => controllerRef.current?.toggleMute()}
            aria-label={playback.muted ? 'Unmute match audio' : 'Mute match audio'}
            title={playback.muted ? 'Unmute' : 'Mute'}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {playback.muted ? <VolumeX className="w-3.5 h-3.5 text-amber-400" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={closeFloatingPlayer}
            aria-label="Close mini player"
            title="Close mini player"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-red-600/80 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Video Surface */}
      <div className="relative aspect-video bg-black">
        <LiveStreamPlayer
          provider={floatingStream.provider}
          youtubeVideoId={floatingStream.youtubeVideoId}
          mediamtxPlaybackUrl={floatingStream.mediamtxPlaybackUrl}
          mediamtxWebrtcUrl={floatingStream.mediamtxWebrtcUrl}
          title={floatingStream.title}
          autoplay
          controlsVisible={false}
          useNativeYtControls={false}
          onControllerReady={(ctrl) => {
            controllerRef.current = ctrl;
          }}
          onPlaybackStateChange={setPlayback}
        />
      </div>

      {/* Footer Return Bar */}
      <div className="px-2.5 py-2 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 truncate tabular-nums">
          {floatingStream.status === 'LIVE' && (
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
          )}
          <span className="truncate">
            {floatingStream.scoreSummary || (floatingStream.status === 'LIVE' ? 'LIVE Match' : 'Match Replay')}
          </span>
        </span>
        <Link
          to={`/live/${floatingStream.id}`}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#DC4E07] text-white text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
        >
          <span>Return</span>
          <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>
    </aside>
  );
}

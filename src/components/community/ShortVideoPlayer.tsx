import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { deriveVideoPosterUrl } from '../../utils/mediaProcessing.ts';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useFeedAudioMuted } from '../../utils/viewerPreferences.ts';

interface ShortVideoPlayerProps {
  src: string;
  poster?: string;
  durationSeconds?: number | null;
  className?: string;
  autoPlayWhenVisible?: boolean;
  disableInternalClickToggle?: boolean;
}

export function ShortVideoPlayer({
  src,
  poster,
  durationSeconds,
  className = '',
  autoPlayWhenVisible = true,
  disableInternalClickToggle = false,
}: ShortVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [posterError, setPosterError] = useState(false);
  const { feedMuted: muted, toggleFeedMuted } = useFeedAudioMuted();
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState<number>(durationSeconds || 0);

  const resolvedSrc = resolveApiMediaUrl(src, { allowTransientBlob: true }) || src;
  const resolvedPoster = resolveApiMediaUrl(deriveVideoPosterUrl(src, poster), {
    allowTransientBlob: true,
  });

  useEffect(() => {
    setPosterError(false);
    setVideoReady(false);
  }, [src, poster]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.45;
        setInView(visible);
        const video = videoRef.current;
        if (!video) return;
        if (visible && autoPlayWhenVisible) {
          video.play().catch(() => {});
        } else if (!visible && !video.paused) {
          video.pause();
          setBuffering(false);
        }
      },
      { threshold: [0.1, 0.45, 0.75] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [autoPlayWhenVisible]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function toggleMute(e: React.MouseEvent) {
    e.stopPropagation();
    const nextMuted = !muted;
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
    toggleFeedMuted();
  }

  const totalSeconds = Math.max(0, Math.round(duration || durationSeconds || 0));
  const durMin = Math.floor(totalSeconds / 60);
  const durRemSec = totalSeconds % 60;
  const formattedDuration = `${durMin.toString().padStart(2, '0')}:${durRemSec.toString().padStart(2, '0')}`;
  const showSpinner = inView && (buffering || (!videoReady && autoPlayWhenVisible));

  return (
    <div
      ref={containerRef}
      onClick={disableInternalClickToggle ? undefined : togglePlay}
      className={`relative bg-slate-950 overflow-hidden select-none cursor-pointer group ${className}`}
    >
      {/* Thumbnail poster displayed immediately while video loads or on slow internet */}
      {resolvedPoster && !posterError && !videoReady && (
        <img
          src={resolvedPoster}
          alt="Video thumbnail"
          loading="eager"
          decoding="async"
          onError={() => setPosterError(true)}
          className="pointer-events-none absolute inset-0 w-full h-full object-contain bg-black"
        />
      )}

      <video
        ref={videoRef}
        src={inView ? resolvedSrc : undefined}
        poster={resolvedPoster && !posterError ? resolvedPoster : undefined}
        muted={muted}
        playsInline
        loop
        preload={inView ? 'auto' : resolvedPoster ? 'none' : 'metadata'}
        onLoadStart={() => {
          if (inView) setBuffering(true);
        }}
        onWaiting={() => {
          if (inView) setBuffering(true);
        }}
        onCanPlay={() => {
          setBuffering(false);
          setVideoReady(true);
        }}
        onLoadedData={() => {
          setBuffering(false);
          setVideoReady(true);
        }}
        onPlaying={() => {
          setBuffering(false);
          setVideoReady(true);
          setPlaying(true);
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => {
          setPlaying(false);
          setBuffering(false);
        }}
        onError={() => setBuffering(false)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration > 0) {
            setProgress((v.currentTime / v.duration) * 100);
          }
        }}
        className={`w-full h-full max-h-[540px] object-contain mx-auto bg-black transition-opacity duration-200 ${
          disableInternalClickToggle ? 'pointer-events-none ' : ''
        }${
          resolvedPoster && !posterError && !videoReady && !playing ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Top right audio toggle */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute video' : 'Mute video'}
          className="min-h-[34px] min-w-[34px] rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/80 transition"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Bottom right duration badge */}
      {totalSeconds > 0 && (
        <span className="pointer-events-none absolute bottom-3 right-3 z-10 px-2 py-0.5 rounded bg-black/75 text-white font-mono text-[11px] font-semibold tabular-nums">
          {formattedDuration}
        </span>
      )}

      {/* Subtle buffering spinner when video stalls or loads on slow internet */}
      {showSpinner && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25">
          <div className="w-11 h-11 rounded-full bg-black/65 text-white flex items-center justify-center shadow-lg">
            <Loader2 className="w-5 h-5 animate-spin text-white" />
          </div>
        </div>
      )}

      {/* Center play/pause indicator */}
      {!playing && !showSpinner && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/20">
          <div className="w-12 h-12 rounded-full bg-black/70 text-white flex items-center justify-center shadow-lg">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </div>
        </div>
      )}
      {playing && (
        <div className="pointer-events-none absolute bottom-4 left-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center">
            <Pause className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      {/* Bottom progress bar */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-1 bg-white/20">
        <div
          className="h-full bg-[#EA580C] transition-all duration-100"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}

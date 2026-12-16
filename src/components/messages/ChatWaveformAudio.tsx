import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';

const ACTIVE_AUDIO_EVENT = 'maidanlive:chat-audio-active';
const BAR_COUNT = 28;

function formatDurationMmSs(seconds?: number | null): string {
  const total = Math.max(0, Math.round(Number(seconds || 0)));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function buildWaveformBars(seedSource: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedSource.length; i += 1) {
    hash ^= seedSource.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i += 1) {
    hash ^= (i + 1) * 374761393;
    hash = Math.imul(hash, 668265263);
    const normalized = ((hash >>> 0) % 100) / 100;
    const envelope = Math.sin(((i + 1) / (BAR_COUNT + 1)) * Math.PI);
    const heightPct = Math.round(24 + (0.35 + 0.65 * envelope) * normalized * 72);
    bars.push(Math.min(96, Math.max(22, heightPct)));
  }
  return bars;
}

interface ChatWaveformAudioProps {
  src: string;
  durationSeconds?: number | null;
  isMine: boolean;
  isDarkArena?: boolean;
  allowTransientBlob?: boolean;
}

export function ChatWaveformAudio({
  src,
  durationSeconds,
  isMine,
  isDarkArena = false,
  allowTransientBlob = false,
}: ChatWaveformAudioProps) {
  const instanceId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [totalSec, setTotalSec] = useState<number>(durationSeconds || 0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);

  const resolvedSrc = allowTransientBlob || src.startsWith('blob:') ? src : resolveApiMediaUrl(src);
  const bars = useMemo(() => buildWaveformBars(src || 'voice'), [src]);

  useEffect(() => {
    setTotalSec(durationSeconds || 0);
    setCurrentSec(0);
    setPlaying(false);
  }, [resolvedSrc, durationSeconds]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, resolvedSrc]);

  useEffect(() => {
    const onAnotherAudioActive = (evt: Event) => {
      const activeId = (evt as CustomEvent<{ id?: string }>).detail?.id;
      if (activeId && activeId !== instanceId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setPlaying(false);
      }
    };
    window.addEventListener(ACTIVE_AUDIO_EVENT, onAnotherAudioActive);
    return () => window.removeEventListener(ACTIVE_AUDIO_EVENT, onAnotherAudioActive);
  }, [instanceId]);

  function togglePlay(e: React.MouseEvent) {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      window.dispatchEvent(new CustomEvent(ACTIVE_AUDIO_EVENT, { detail: { id: instanceId } }));
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }

  function cycleSpeed(e: React.MouseEvent) {
    e.stopPropagation();
    setPlaybackRate((prev) => {
      const next: 1 | 1.5 | 2 = prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1;
      if (audioRef.current) {
        audioRef.current.playbackRate = next;
      }
      return next;
    });
  }

  function handleSeek(e: React.MouseEvent<HTMLDivElement>) {
    e.stopPropagation();
    const audio = audioRef.current;
    const dur = totalSec || audio?.duration || 0;
    if (!audio || !Number.isFinite(dur) || dur <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = rect.width > 0 ? Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) : 0;
    audio.currentTime = ratio * dur;
    setCurrentSec(audio.currentTime);
  }

  const effectiveTotal = totalSec > 0 ? totalSec : 1;
  const pct = Math.min(100, Math.max(0, (currentSec / effectiveTotal) * 100));

  return (
    <div className="px-3 py-2.5 min-w-[238px] sm:min-w-[274px] flex items-center gap-2.5">
      <audio
        ref={audioRef}
        src={resolvedSrc}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setTotalSec(d);
          e.currentTarget.playbackRate = playbackRate;
        }}
        onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setPlaying(false);
          setCurrentSec(0);
        }}
        onPause={() => setPlaying(false)}
      />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 cursor-pointer ${
          isMine
            ? 'bg-[#EA580C] text-white hover:bg-orange-600'
            : isDarkArena
              ? 'bg-white/15 text-white hover:bg-white/25'
              : 'bg-slate-900 text-white hover:bg-slate-800'
        }`}
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
      </button>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div
          onClick={handleSeek}
          role="slider"
          aria-label="Voice note waveform progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(effectiveTotal)}
          aria-valuenow={Math.round(currentSec)}
          tabIndex={0}
          className="h-7 flex items-center gap-[2.5px] cursor-pointer"
        >
          {bars.map((heightPct, idx) => {
            const barRatio = ((idx + 1) / BAR_COUNT) * 100;
            const active = barRatio <= pct;
            return (
              <span
                key={idx}
                style={{ height: `${heightPct}%` }}
                className={`flex-1 rounded-full transition-colors duration-100 ${
                  active
                    ? 'bg-[#EA580C]'
                    : isMine
                      ? 'bg-white/35'
                      : isDarkArena
                        ? 'bg-white/25'
                        : 'bg-slate-300'
                }`}
              />
            );
          })}
        </div>

        <div
          className={`flex items-center justify-between text-[10px] font-mono tabular-nums ${
            isMine ? 'text-slate-300' : isDarkArena ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          <span>{formatDurationMmSs(playing || currentSec > 0 ? currentSec : totalSec)}</span>
          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`Playback speed ${playbackRate}x`}
            className={`px-1.5 py-0.5 rounded font-bold cursor-pointer transition ${
              isMine
                ? 'bg-white/15 hover:bg-white/25 text-white'
                : isDarkArena
                  ? 'bg-white/10 hover:bg-white/20 text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {playbackRate}x
          </button>
        </div>
      </div>
    </div>
  );
}

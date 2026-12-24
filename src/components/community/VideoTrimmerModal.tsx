import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import { Check, Pause, Play, Scissors, X } from 'lucide-react';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';

interface VideoTrimmerModalProps {
  open: boolean;
  file: File | null;
  maxDurationSeconds?: number;
  title?: string;
  onCancel: () => void;
  onApply: (trimmedFile: File, durationSeconds: number) => void;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, '0');
  return `${mins}:${rem}`;
}

export function VideoTrimmerModal({
  open,
  file,
  maxDurationSeconds = 15,
  title = 'Trim Video (Max 15s)',
  onCancel,
  onApply,
}: VideoTrimmerModalProps) {
  const [videoUrl, setVideoUrl] = useState('');
  const [totalDuration, setTotalDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [clipLength, setClipLength] = useState(maxDurationSeconds);
  const [playing, setPlaying] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [metadataTimedOut, setMetadataTimedOut] = useState(false);

  const previewRef = useRef<HTMLVideoElement | null>(null);
  const abortExportRef = useRef(false);

  const endSec = Math.min(totalDuration || maxDurationSeconds, startSec + clipLength);

  useEffect(() => {
    abortExportRef.current = false;
    if (!open || !file) {
      setVideoUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setTotalDuration(0);
    setStartSec(0);
    setClipLength(maxDurationSeconds);
    setCurrentSec(0);
    setPlaying(true);
    setExporting(false);
    setExportPct(0);
    setErrorMsg(null);
    setMetadataTimedOut(false);

    const timer = window.setTimeout(() => {
      setMetadataTimedOut(true);
    }, 4000);

    return () => {
      abortExportRef.current = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
    };
  }, [open, file, maxDurationSeconds]);

  const handleLoadedMetadata = () => {
    const vid = previewRef.current;
    if (!vid) return;
    const dur = Number.isFinite(vid.duration) ? vid.duration : 0;
    setTotalDuration(dur);
    const len = Math.min(maxDurationSeconds, Math.max(1, dur || maxDurationSeconds));
    setClipLength(len);
    setStartSec(0);
    vid.currentTime = 0;
    vid.play().catch(() => setPlaying(false));
  };

  const handleTimeUpdate = () => {
    const vid = previewRef.current;
    if (!vid) return;
    const t = vid.currentTime;
    setCurrentSec(t);
    if (t >= endSec - 0.05 || t < startSec - 0.15) {
      vid.currentTime = startSec;
    }
  };

  const togglePlay = () => {
    const vid = previewRef.current;
    if (!vid) return;
    if (vid.paused) {
      if (vid.currentTime < startSec || vid.currentTime >= endSec) {
        vid.currentTime = startSec;
      }
      vid.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const handleStartChange = (nextStart: number) => {
    const maxStart = Math.max(0, totalDuration - Math.min(clipLength, totalDuration));
    const clamped = Math.max(0, Math.min(maxStart, nextStart));
    setStartSec(clamped);
    if (previewRef.current) {
      previewRef.current.currentTime = clamped;
    }
  };

  const handleLengthChange = (nextLen: number) => {
    const clampedLen = Math.max(1, Math.min(maxDurationSeconds, totalDuration || maxDurationSeconds, nextLen));
    setClipLength(clampedLen);
    const maxStart = Math.max(0, totalDuration - clampedLen);
    if (startSec > maxStart) {
      setStartSec(maxStart);
      if (previewRef.current) previewRef.current.currentTime = maxStart;
    }
  };

  const handleServerTrimFallback = async (targetStart: number, targetDur: number) => {
    if (!file) return;
    setExporting(true);
    setExportPct(5);
    setErrorMsg(null);
    try {
      const result = await communityService.trimVideo(
        file,
        targetStart,
        targetDur,
        maxDurationSeconds,
        (pct) => {
          if (!abortExportRef.current) {
            setExportPct(Math.max(10, Math.min(92, Math.round(pct * 0.85))));
          }
        }
      );
      if (abortExportRef.current) return;
      setExportPct(100);
      onApply(result.file, result.durationSeconds);
    } catch (serverErr) {
      setErrorMsg(
        extractApiError(serverErr, 'Unable to trim this video. Try selecting a shorter clip.')
      );
    } finally {
      setExporting(false);
    }
  };

  const handleTrimExport = async () => {
    if (!file || !videoUrl) return;

    const targetStart = startSec;
    const targetDur = Math.max(1, Math.min(maxDurationSeconds, endSec - startSec));

    if (previewRef.current) {
      previewRef.current.pause();
      setPlaying(false);
    }

    const canCaptureCanvas =
      typeof MediaRecorder !== 'undefined' &&
      typeof HTMLCanvasElement !== 'undefined' &&
      typeof HTMLCanvasElement.prototype.captureStream === 'function';

    if (Capacitor.isNativePlatform() || totalDuration <= 0 || !canCaptureCanvas) {
      await handleServerTrimFallback(targetStart, targetDur);
      return;
    }

    setExporting(true);
    setExportPct(2);
    setErrorMsg(null);

    const workVideo = document.createElement('video');
    workVideo.src = videoUrl;
    workVideo.playsInline = true;
    workVideo.preload = 'auto';
    workVideo.muted = false;
    workVideo.volume = 1;

    try {
      await new Promise<void>((resolve, reject) => {
        workVideo.onloadedmetadata = () => resolve();
        workVideo.onerror = () => reject(new Error('Could not load video for trimming.'));
      });

      const vw = workVideo.videoWidth || 720;
      const vh = workVideo.videoHeight || 1280;
      const maxEdge = 960;
      const scale = Math.min(1, maxEdge / Math.max(vw, vh));
      const outW = Math.max(240, Math.round((vw * scale) / 2) * 2);
      const outH = Math.max(240, Math.round((vh * scale) / 2) * 2);

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof canvas.captureStream !== 'function') {
        throw new Error('Browser canvas stream capture unavailable.');
      }

      const canvasStream = canvas.captureStream(24);
      let audioCtx: AudioContext | null = null;
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          audioCtx = new AudioCtx();
          const source = audioCtx.createMediaElementSource(workVideo);
          const dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
          dest.stream.getAudioTracks().forEach((tr) => canvasStream.addTrack(tr));
        }
      } catch {
        // Fallback to video-only stream when audio capture is blocked
      }

      const preferredMimes = [
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp8',
        'video/webm',
      ];
      const supportedMime =
        preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const recorder = new MediaRecorder(
        canvasStream,
        supportedMime ? { mimeType: supportedMime, videoBitsPerSecond: 1_800_000 } : undefined
      );
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const targetStart = startSec;
      const targetDur = Math.max(1, Math.min(maxDurationSeconds, endSec - startSec));
      const targetEnd = targetStart + targetDur;

      await new Promise<void>((resolve) => {
        workVideo.onseeked = () => resolve();
        workVideo.currentTime = targetStart;
      });

      const recordedBlob = await new Promise<Blob>((resolve, reject) => {
        let rafId = 0;
        let finished = false;

        const cleanup = () => {
          if (rafId) cancelAnimationFrame(rafId);
          try {
            workVideo.pause();
          } catch {
            // ignore
          }
          if (audioCtx) {
            audioCtx.close().catch(() => {});
          }
        };

        recorder.onstop = () => {
          cleanup();
          const blob = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
          resolve(blob);
        };
        recorder.onerror = () => {
          cleanup();
          reject(new Error('Failed to record trimmed clip.'));
        };

        const renderFrame = () => {
          if (abortExportRef.current || finished) return;
          ctx.drawImage(workVideo, 0, 0, outW, outH);
          const elapsed = Math.max(0, workVideo.currentTime - targetStart);
          setExportPct(Math.min(99, Math.max(5, Math.round((elapsed / targetDur) * 100))));
          if (workVideo.currentTime >= targetEnd - 0.04 || workVideo.ended) {
            finished = true;
            if (recorder.state === 'recording') {
              recorder.stop();
            }
            return;
          }
          rafId = requestAnimationFrame(renderFrame);
        };

        recorder.start(200);
        workVideo.play().then(() => {
          rafId = requestAnimationFrame(renderFrame);
        }).catch(() => {
          workVideo.muted = true;
          workVideo.play().then(() => {
            rafId = requestAnimationFrame(renderFrame);
          }).catch((e) => {
            cleanup();
            reject(e);
          });
        });
      });

      if (abortExportRef.current) return;

      const baseName = (file.name || 'trimmed_clip')
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .slice(0, 48) || 'trimmed_clip';

      const outFile = new File([recordedBlob], `${baseName}_15s.webm`, {
        type: 'video/webm',
        lastModified: Date.now(),
      });
      onApply(outFile, Number(targetDur.toFixed(1)));
      setExporting(false);
    } catch {
      workVideo.src = '';
      await handleServerTrimFallback(targetStart, targetDur);
    } finally {
      workVideo.src = '';
    }
  };

  if (!open || !file || typeof document === 'undefined') return null;

  const maxStart = Math.max(0, totalDuration - clipLength);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl w-full max-w-lg max-h-[92dvh] sm:max-h-[94dvh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Scissors className="w-4 h-4 text-[#EA580C] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">{title}</h3>
              <p className="text-[11px] text-slate-400">
                Video is longer than {maxDurationSeconds}s — select which {maxDurationSeconds}s part to keep
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={onCancel}
            aria-label="Cancel trim"
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-xs">
              {errorMsg}
            </div>
          )}

          {/* Video preview */}
          <div className="relative bg-black rounded-xl overflow-hidden aspect-[4/5] max-h-[340px] mx-auto flex items-center justify-center">
            {videoUrl && (
              <video
                ref={previewRef}
                src={videoUrl}
                playsInline
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onClick={togglePlay}
                className="w-full h-full object-contain cursor-pointer"
              />
            )}
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause preview' : 'Play preview'}
              className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-slate-950/75 hover:bg-slate-950 text-white flex items-center justify-center border border-white/20"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/80 text-white text-[11px] font-bold tabular-nums">
              {fmtSec(startSec)} – {fmtSec(endSec)} ({(endSec - startSec).toFixed(1)}s)
            </div>
          </div>

          {/* Visual timeline bar */}
          {totalDuration > 0 && (
            <div className="space-y-3 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <div className="relative h-7 rounded-lg bg-slate-800 overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-[#EA580C]/35 border-x-2 border-[#EA580C]"
                  style={{
                    left: `${(startSec / totalDuration) * 100}%`,
                    width: `${((endSec - startSec) / totalDuration) * 100}%`,
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
                  style={{
                    left: `${Math.min(100, Math.max(0, (currentSec / totalDuration) * 100))}%`,
                  }}
                />
              </div>

              <label className="block space-y-1 text-xs font-semibold text-slate-300">
                <span className="flex items-center justify-between">
                  <span>Start Position</span>
                  <span className="tabular-nums text-[#EA580C]">{fmtSec(startSec)} / {fmtSec(totalDuration)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, maxStart)}
                  step={0.1}
                  disabled={exporting || maxStart <= 0}
                  value={startSec}
                  onChange={(e) => handleStartChange(Number(e.target.value))}
                  className="w-full accent-[#EA580C]"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-slate-300">
                <span className="flex items-center justify-between">
                  <span>Clip Duration</span>
                  <span className="tabular-nums text-white">{clipLength.toFixed(1)}s (max {maxDurationSeconds}s)</span>
                </span>
                <input
                  type="range"
                  min={2}
                  max={Math.min(maxDurationSeconds, Math.max(2, totalDuration))}
                  step={0.5}
                  disabled={exporting}
                  value={clipLength}
                  onChange={(e) => handleLengthChange(Number(e.target.value))}
                  className="w-full accent-[#EA580C]"
                />
              </label>
            </div>
          )}

          {exporting && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
                <span>Preparing {clipLength.toFixed(0)}s clip...</span>
                <span className="tabular-nums">{exportPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#EA580C] transition-all duration-150"
                  style={{ width: `${exportPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="px-4 pt-3 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={onCancel}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={exporting || (totalDuration <= 0 && !metadataTimedOut)}
            onClick={handleTrimExport}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {exporting ? `Trimming (${exportPct}%)` : `Keep This ${(endSec - startSec).toFixed(0)}s Clip`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

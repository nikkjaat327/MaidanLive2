import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Film,
  Loader2,
  Scissors,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  reelService,
  uploadVideoWithProgress,
  type ReelItem,
  type ReelsUploadConfig,
} from '../../services/community/reelService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { getSkillDrillTags } from '../../constants/skillsDrills.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { deriveVideoPosterUrl, extractVideoPosterBlob } from '../../utils/mediaProcessing.ts';
import { VideoTrimmerModal } from './VideoTrimmerModal.tsx';

interface CreateReelModalProps {
  open: boolean;
  mode?: 'video' | 'drill';
  onClose: () => void;
  onCreated: (reel: ReelItem) => void;
}

const DEFAULT_CONFIG: ReelsUploadConfig = {
  maxSizeMb: 40,
  maxSizeBytes: 40 * 1024 * 1024,
  minDurationSeconds: 1,
  maxDurationSeconds: 60,
  allowedMimeTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
  cloudinaryConfigured: false,
  allowLocalFallback: true,
  usage: {
    available: false,
    plan: 'unconfigured',
    limitReached: false,
    thresholdPercent: 95,
    maxUsedPercent: 0,
    checkedAt: null,
  },
};

function captureVideoFrameBlob(video: HTMLVideoElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        const outW = 1080;
        const outH = 1920;
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const vw = video.videoWidth;
          const vh = video.videoHeight;
          const scale = Math.max(outW / vw, outH / vh);
          const drawW = vw * scale;
          const drawH = vh * scale;
          const dx = (outW - drawW) / 2;
          const dy = (outH - drawH) / 2;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(video, dx, dy, drawW, drawH);
          canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.88);
          return;
        }
      }
    } catch {
      // ignore canvas security/encoding errors
    }
    resolve(null);
  });
}

function readVideoFileMetadataAndPoster(file: File): Promise<{
  durationSeconds: number;
  width: number;
  height: number;
  posterBlob: Blob | null;
}> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    let finished = false;
    let fallbackTimer = 0;
    const cleanup = () => {
      window.clearTimeout(fallbackTimer);
      video.onloadedmetadata = null;
      video.onloadeddata = null;
      video.oncanplay = null;
      video.onseeked = null;
      video.onerror = null;
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    };

    const done = (posterBlob: Blob | null) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      const durationSeconds = Number.isFinite(video.duration) ? video.duration : 0;
      const width = video.videoWidth || 0;
      const height = video.videoHeight || 0;
      cleanup();
      if (posterBlob) {
        resolve({ durationSeconds, width, height, posterBlob });
      } else {
        void extractVideoPosterBlob(file)
          .catch(() => null)
          .then((fallbackBlob) =>
            resolve({ durationSeconds, width, height, posterBlob: fallbackBlob })
          );
      }
    };

    const timeout = window.setTimeout(() => {
      void captureVideoFrameBlob(video).then((blob) => done(blob));
    }, 5500);

    const tryCaptureOrSchedule = () => {
      if (finished) return;
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        void captureVideoFrameBlob(video).then((blob) => {
          if (blob) {
            done(blob);
          } else if (!fallbackTimer) {
            fallbackTimer = window.setTimeout(() => {
              void captureVideoFrameBlob(video).then((b) => done(b));
            }, 900);
          }
        });
      } else if (!fallbackTimer) {
        fallbackTimer = window.setTimeout(() => {
          void captureVideoFrameBlob(video).then((b) => done(b));
        }, 1200);
      }
    };

    video.onloadedmetadata = () => {
      const targetTime =
        Number.isFinite(video.duration) && video.duration > 0.7 ? 0.45 : 0;
      try {
        video.currentTime = targetTime;
      } catch {
        // wait for data/canplay
      }
      void video.play().catch(() => {});
      tryCaptureOrSchedule();
    };

    video.onloadeddata = () => {
      tryCaptureOrSchedule();
    };

    video.oncanplay = () => {
      tryCaptureOrSchedule();
    };

    video.onseeked = () => {
      void captureVideoFrameBlob(video).then((blob) => {
        if (blob) done(blob);
      });
    };

    video.onerror = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      cleanup();
      reject(new Error('Could not read this video file. Please pick an MP4, WebM, or MOV video.'));
    };

    video.src = url;
  });
}

function normalizeMime(file: File): string {
  const clean = (file.type || '').split(';')[0].trim().toLowerCase();
  const lower = (file.name || '').toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.3gp')) return 'video/3gpp';
  if (lower.endsWith('.3g2')) return 'video/3gpp2';
  if (lower.endsWith('.mkv')) return 'video/x-matroska';
  if (lower.endsWith('.avi')) return 'video/x-msvideo';
  if (clean === 'video/3gp') return 'video/3gpp';
  if (clean === 'video/mkv') return 'video/x-matroska';
  if (clean === 'video/hevc' || clean === 'video/h264' || clean === 'video/mp4v-es') return 'video/mp4';
  if (!clean || clean === 'application/octet-stream') return 'video/mp4';
  return clean;
}

export function CreateReelModal({
  open,
  mode = 'video',
  onClose,
  onCreated,
}: CreateReelModalProps) {
  const isDrillMode = mode === 'drill';
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [posterBlob, setPosterBlob] = useState<Blob | null>(null);
  const [coverTimestampSeconds, setCoverTimestampSeconds] = useState<number>(0.5);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [videoWidth, setVideoWidth] = useState<number | null>(null);
  const [videoHeight, setVideoHeight] = useState<number | null>(null);

  const [pendingTrimFile, setPendingTrimFile] = useState<File | null>(null);
  const [trimModalOpen, setTrimModalOpen] = useState(false);

  const draftStorageKey = `maidanlive_reel_draft_v1_${isDrillMode ? 'drill' : 'video'}`;
  const [caption, setCaption] = useState('');
  const [sportType, setSportType] = useState('Cricket');
  const [skillTag, setSkillTag] = useState('');
  const [draftRestored, setDraftRestored] = useState(false);

  const [stage, setStage] = useState<'idle' | 'uploading' | 'processing' | 'done' | 'error'>('idle');
  const [uploadPct, setUploadPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const configQuery = useQuery({
    queryKey: queryKeys.reelsConfig(),
    queryFn: () => reelService.getConfig(true),
    enabled: open,
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  const config = configQuery.data || DEFAULT_CONFIG;
  const quotaBlocked =
    Boolean(config.usage?.limitReached) &&
    (config.cloudinaryConfigured || !config.allowLocalFallback);
  const availableDrillTags = getSkillDrillTags(sportType);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      setSelectedFile(null);
      setPreviewUrl('');
      setPosterBlob(null);
      setCoverTimestampSeconds(0.5);
      setDurationSeconds(null);
      setVideoWidth(null);
      setVideoHeight(null);
      setPendingTrimFile(null);
      setTrimModalOpen(false);
      setDraftRestored(false);
      setStage('idle');
      setUploadPct(0);
      setErrorMsg(null);
      return;
    }

    try {
      const raw = window.localStorage.getItem(draftStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          caption?: string;
          sportType?: string;
          skillTag?: string;
        };
        if (parsed && (parsed.caption?.trim() || parsed.skillTag?.trim())) {
          if (typeof parsed.caption === 'string') setCaption(parsed.caption);
          if (typeof parsed.sportType === 'string' && SPORT_OPTIONS.includes(parsed.sportType as any)) {
            setSportType(parsed.sportType);
          }
          if (typeof parsed.skillTag === 'string') setSkillTag(parsed.skillTag);
          setDraftRestored(true);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    setCaption('');
    setDraftRestored(false);
    if (isDrillMode) {
      setSkillTag((prev) => prev || availableDrillTags[0] || '');
    } else {
      setSkillTag('');
    }
  }, [open, isDrillMode, draftStorageKey]);

  useEffect(() => {
    if (!open || stage === 'done') return;
    try {
      if (!caption.trim() && !skillTag.trim()) {
        window.localStorage.removeItem(draftStorageKey);
        return;
      }
      window.localStorage.setItem(
        draftStorageKey,
        JSON.stringify({ caption, sportType, skillTag })
      );
    } catch {
      // ignore storage errors
    }
  }, [open, stage, caption, sportType, skillTag, draftStorageKey]);

  function handleDiscardDraft() {
    setCaption('');
    setSportType('Cricket');
    setSkillTag(isDrillMode ? getSkillDrillTags('Cricket')[0] || '' : '');
    setDraftRestored(false);
    try {
      window.localStorage.removeItem(draftStorageKey);
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  if (!open) return null;

  async function handleFilePicked(file: File | undefined | null) {
    if (!file) return;
    setErrorMsg(null);
    const mime = normalizeMime(file);
    const looksLikeVideo =
      config.allowedMimeTypes.includes(mime) ||
      mime.startsWith('video/') ||
      /\.(mp4|m4v|mov|webm|3gp|3g2|mkv|avi)$/i.test(file.name || '');
    if (!looksLikeVideo) {
      setErrorMsg('Unsupported format. Please choose an MP4, WebM, MOV, 3GP, or MKV video.');
      return;
    }
    if (file.size > config.maxSizeBytes) {
      setErrorMsg(`Video size exceeds ${config.maxSizeMb} MB limit.`);
      return;
    }

    try {
      const meta = await readVideoFileMetadataAndPoster(file);
      if (meta.durationSeconds > 0 && meta.durationSeconds < config.minDurationSeconds) {
        setErrorMsg(`Skill video must be at least ${config.minDurationSeconds}s long.`);
        return;
      }
      if (meta.durationSeconds > config.maxDurationSeconds) {
        setPendingTrimFile(file);
        setTrimModalOpen(true);
        return;
      }
      setSelectedFile(file);
      setPosterBlob(meta.posterBlob);
      const initialCover =
        meta.durationSeconds > 0.7 ? 0.45 : 0;
      setCoverTimestampSeconds(initialCover);
      setDurationSeconds(meta.durationSeconds > 0 ? Number(meta.durationSeconds.toFixed(1)) : 2);
      setVideoWidth(meta.width || null);
      setVideoHeight(meta.height || null);
    } catch {
      // Allow fallback when synthetic stream duration is Infinity or unreadable metadata
      setSelectedFile(file);
      setPosterBlob(null);
      setCoverTimestampSeconds(0);
      setDurationSeconds(2);
      setErrorMsg(null);
      void extractVideoPosterBlob(file).then((blob) => {
        if (blob) setPosterBlob(blob);
      });
    }
  }

  function handleScrubCoverFrame(nextSec: number) {
    setCoverTimestampSeconds(nextSec);
    const vid = previewVideoRef.current;
    if (!vid) return;
    try {
      vid.pause();
      vid.currentTime = nextSec;
    } catch {
      // ignore seek errors
    }
  }

  async function handlePublish(e?: React.FormEvent) {
    e?.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Please select a vertical video first.');
      return;
    }
    if (stage === 'uploading' || stage === 'processing') return;

    const controller = new AbortController();
    abortRef.current = controller;
    setErrorMsg(null);
    setUploadPct(1);
    setStage('uploading');

    try {
      const mimeType = normalizeMime(selectedFile);
      const effectiveDuration =
        durationSeconds && Number.isFinite(durationSeconds) && durationSeconds > 0
          ? durationSeconds
          : 2;

      const safeCoverSeconds = Number(
        Math.max(0, Math.min(coverTimestampSeconds, Math.max(0, effectiveDuration - 0.1))).toFixed(1)
      );

      const signature = await reelService.requestUploadSignature({
        mimeType,
        bytes: selectedFile.size,
        durationSeconds: effectiveDuration,
        fileName: selectedFile.name,
        nativeUpload: Capacitor.isNativePlatform(),
      });

      let effectivePosterBlob = posterBlob;
      if (!effectivePosterBlob && signature.mode !== 'cloudinary_direct') {
        effectivePosterBlob = await extractVideoPosterBlob(selectedFile).catch(() => null);
      }

      const uploaded = await uploadVideoWithProgress(selectedFile, signature, {
        durationSeconds: effectiveDuration,
        width: videoWidth,
        height: videoHeight,
        thumbnailBlob: signature.mode === 'cloudinary_direct' ? null : effectivePosterBlob,
        coverTimestampSeconds: safeCoverSeconds,
        signal: controller.signal,
        onProgress: (pct) => setUploadPct(pct),
      });

      setUploadPct(100);
      setStage('processing');

      const created = await reelService.createReel({
        rawUrl: uploaded.rawUrl,
        publicId: uploaded.publicId,
        storageProvider: uploaded.storageProvider,
        thumbnailUrl: uploaded.thumbnailUrl || deriveVideoPosterUrl(uploaded.rawUrl) || undefined,
        durationSeconds: uploaded.durationSeconds ?? effectiveDuration,
        width: uploaded.width ?? videoWidth,
        height: uploaded.height ?? videoHeight,
        bytes: uploaded.bytes ?? selectedFile.size,
        mimeType: uploaded.mimeType || mimeType,
        caption: caption.trim(),
        sportType,
        skillTag: skillTag.trim() || undefined,
        coverTimestampSeconds: safeCoverSeconds,
      });

      setStage('done');
      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // ignore storage errors
      }
      setCaption('');
      setSkillTag('');
      setDraftRestored(false);
      onCreated(created);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setStage('idle');
        setUploadPct(0);
        return;
      }
      setStage('error');
      setErrorMsg(extractApiError(err, 'Failed to upload Skill. Please retry.'));
    } finally {
      abortRef.current = null;
    }
  }

  const busy = stage === 'uploading' || stage === 'processing';

  return (
    <>
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (e.target === e.currentTarget && !busy) onClose();
        }}
        className="fixed inset-0 z-[85] bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label={isDrillMode ? 'Add Skill Drill' : 'Upload Video'}
          className="w-full sm:max-w-lg bg-white text-slate-900 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
        >
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-[#EA580C]" />
              <span className="font-display font-bold text-sm">
                {isDrillMode ? 'Add Skill Drill' : 'Upload Video'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (busy) abortRef.current?.abort();
                onClose();
              }}
              aria-label="Close Skill uploader"
              className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handlePublish} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {draftRestored && (
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
                <span className="font-semibold">Caption draft restored</span>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="font-bold text-[#EA580C] hover:underline cursor-pointer"
                >
                  Discard
                </button>
              </div>
            )}

            {quotaBlocked && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Monthly Cloudinary free-tier safety limit ({config.usage.thresholdPercent}%) reached.
                  New uploads are temporarily paused to protect free usage.
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start justify-between gap-2">
                <span>{errorMsg}</span>
                {stage === 'error' && selectedFile && (
                  <button
                    type="button"
                    onClick={() => void handlePublish()}
                    className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv"
              onChange={(e) => {
                void handleFilePicked(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
              className="hidden"
            />

            {!selectedFile ? (
              <button
                type="button"
                disabled={quotaBlocked || busy}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[210px] rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#EA580C] bg-slate-50 hover:bg-orange-50/40 transition flex flex-col items-center justify-center gap-2.5 p-6 text-center disabled:opacity-50"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#EA580C]/10 text-[#EA580C] flex items-center justify-center">
                  <Upload className="w-6 h-6" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Select vertical video (9:16)</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    MP4, WebM or MOV · {config.minDurationSeconds}s–{config.maxDurationSeconds}s · Max{' '}
                    {config.maxSizeMb} MB
                  </p>
                </div>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                  <div className="w-36 aspect-[9/16] rounded-2xl bg-slate-950 overflow-hidden relative shrink-0 border border-slate-200">
                    {previewUrl && (
                      <video
                        ref={previewVideoRef}
                        src={previewUrl}
                        controls
                        muted
                        playsInline
                        onSeeked={(e) => {
                          const vid = e.currentTarget;
                          void captureVideoFrameBlob(vid).then((blob) => {
                            if (blob) setPosterBlob(blob);
                          });
                        }}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <p className="font-bold text-slate-900 truncate">{selectedFile.name}</p>
                      <p className="text-slate-500 tabular-nums">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                        {durationSeconds ? ` · ${durationSeconds}s` : ''}
                        {videoWidth && videoHeight ? ` · ${videoWidth}×${videoHeight}` : ''}
                      </p>
                    </div>

                    {!busy && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                        >
                          Change Video
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingTrimFile(selectedFile);
                            setTrimModalOpen(true);
                          }}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1"
                        >
                          <Scissors className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>Trim</span>
                        </button>
                      </div>
                    )}

                    {!busy && durationSeconds && durationSeconds > 0 && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <label
                            htmlFor="reel-cover-scrubber"
                            className="font-bold text-slate-700"
                          >
                            Cover Thumbnail Frame
                          </label>
                          <span className="font-mono font-semibold text-[#EA580C] tabular-nums">
                            {coverTimestampSeconds.toFixed(1)}s
                          </span>
                        </div>
                        <input
                          id="reel-cover-scrubber"
                          type="range"
                          min={0}
                          max={Math.max(0.5, Number(durationSeconds.toFixed(1)))}
                          step={0.1}
                          value={Math.min(coverTimestampSeconds, durationSeconds)}
                          onChange={(e) => handleScrubCoverFrame(Number(e.target.value))}
                          className="w-full accent-[#EA580C] cursor-pointer"
                        />
                        <p className="text-[11px] text-slate-500">
                          Slide to pick the sharpest action frame for your feed cover.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Separate Upload & Processing Status UI */}
            {(stage === 'uploading' || stage === 'processing' || stage === 'done') && (
              <div className="p-3.5 rounded-2xl bg-slate-900 text-white space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      {stage === 'uploading' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span>1. Video Upload</span>
                    </span>
                    <span className="font-mono tabular-nums">{uploadPct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#EA580C] transition-all duration-150"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    {stage === 'processing' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                    ) : stage === 'done' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>2. Optimization &amp; Thumbnail</span>
                  </span>
                  <span className="text-[11px] text-slate-300">
                    {stage === 'uploading'
                      ? 'Waiting...'
                      : stage === 'processing'
                        ? 'Optimizing MP4 & poster...'
                        : 'Ready'}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Caption</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  disabled={busy}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={
                    isDrillMode
                      ? 'Describe this training drill, coaching cue, or practice tips...'
                      : 'Describe this match moment, drill, or highlight...'
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sport</label>
                  <select
                    disabled={busy}
                    value={sportType}
                    onChange={(e) => {
                      const nextSport = e.target.value;
                      setSportType(nextSport);
                      if (isDrillMode) {
                        setSkillTag(getSkillDrillTags(nextSport)[0] || '');
                      } else {
                        setSkillTag('');
                      }
                    }}
                    className="w-full min-h-[44px] px-3 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                  >
                    {SPORT_OPTIONS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Skill Drill Tag{' '}
                    {!isDrillMode && <span className="font-normal text-slate-400">(Optional)</span>}
                  </label>
                  <select
                    disabled={busy}
                    value={skillTag}
                    onChange={(e) => setSkillTag(e.target.value)}
                    className="w-full min-h-[44px] px-3 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                  >
                    <option value="">General Highlight</option>
                    {availableDrillTags.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            </div>

            <div className="px-4 pt-3 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] border-t border-slate-200 bg-slate-50 sm:rounded-b-2xl flex flex-wrap items-center justify-between gap-2 shrink-0">
              <p className="text-[11px] text-slate-500">
                {busy
                  ? stage === 'uploading'
                    ? `Uploading video (${uploadPct}%)...`
                    : 'Optimizing MP4 & thumbnail...'
                  : 'Draft saves automatically.'}
              </p>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    if (busy) abortRef.current?.abort();
                    else onClose();
                  }}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  {busy ? 'Cancel Upload' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!selectedFile || busy || quotaBlocked}
                  className="min-h-[42px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {stage === 'uploading'
                      ? `Uploading ${uploadPct}%`
                      : stage === 'processing'
                        ? 'Optimizing...'
                        : isDrillMode
                          ? 'Publish Skill Drill'
                          : 'Publish Video'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {trimModalOpen && pendingTrimFile && (
        <VideoTrimmerModal
          open={trimModalOpen}
          file={pendingTrimFile}
          maxDurationSeconds={config.maxDurationSeconds}
          title={`Trim Skill (Max ${config.maxDurationSeconds}s)`}
          onCancel={() => {
            setTrimModalOpen(false);
            setPendingTrimFile(null);
          }}
          onApply={(trimmedFile, dur) => {
            setTrimModalOpen(false);
            setPendingTrimFile(null);
            setSelectedFile(trimmedFile);
            setDurationSeconds(Number(dur.toFixed(1)));
            setPosterBlob(null);
            void extractVideoPosterBlob(trimmedFile).then((blob) => {
              if (blob) setPosterBlob(blob);
            });
          }}
        />
      )}
    </>
  );
}

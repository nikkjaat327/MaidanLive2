import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Cloud,
  CloudUpload,
  Film,
  Layers,
  Loader2,
  Pencil,
  Play,
  Scissors,
  Send,
  Sparkles,
  Target,
  Trophy,
  Video,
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
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { extractApiError } from '../../services/api/httpClient.ts';
import { deriveVideoPosterUrl, extractVideoPosterBlob } from '../../utils/mediaProcessing.ts';
import cricketBannerImg from '../../assets/images/player_card_cricket_1797860700148.jpg';
import { BrandLogo } from '../common/BrandLogo.tsx';
import { VideoTrimmerModal } from './VideoTrimmerModal.tsx';
import { InAppGalleryPickerModal } from '../mediaPicker/InAppGalleryPickerModal.tsx';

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
  const { isDarkArena } = useCustomerTheme();
  const isDrillMode = mode === 'drill';
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [posterBlob, setPosterBlob] = useState<Blob | null>(null);
  const [coverTimestampSeconds, setCoverTimestampSeconds] = useState<number>(0.5);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [videoWidth, setVideoWidth] = useState<number | null>(null);
  const [videoHeight, setVideoHeight] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [pendingTrimFile, setPendingTrimFile] = useState<File | null>(null);
  const [trimModalOpen, setTrimModalOpen] = useState(false);
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);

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
      setDragActive(false);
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
      const initialCover = meta.durationSeconds > 0.7 ? 0.45 : 0;
      setCoverTimestampSeconds(initialCover);
      setDurationSeconds(meta.durationSeconds > 0 ? Number(meta.durationSeconds.toFixed(1)) : 2);
      setVideoWidth(meta.width || null);
      setVideoHeight(meta.height || null);
    } catch {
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
  const captionDisplayLimit = caption.length > 300 ? 500 : 300;

  const shellClass = isDarkArena
    ? 'bg-[#0C121D] border-white/12 text-white'
    : 'bg-white border-slate-200/90 text-slate-900';
  const labelClass = isDarkArena ? 'text-slate-100' : 'text-slate-800';
  const mutedLabelClass = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const fieldClass = isDarkArena
    ? 'bg-[#121927] border-slate-600/55 text-slate-100 placeholder:text-slate-400 focus:border-[#FF6B00] focus:ring-[#FF6B00]/30'
    : 'bg-slate-50/80 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FF6B00] focus:ring-[#FF6B00]/20';
  const panelBoxClass = isDarkArena
    ? 'bg-[#111826] border-white/10 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-700';

  return (
    <>
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (e.target === e.currentTarget && !busy) onClose();
        }}
        className="fixed inset-0 z-[85] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label={isDrillMode ? 'Add Skill Drill' : 'Upload Video'}
          className={`w-full sm:max-w-[500px] rounded-t-[26px] sm:rounded-[26px] max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl border ${shellClass}`}
        >
          {/* Athletic Hero Header with Cricket Silhouette & Orange Swoosh */}
          <div
            className={`relative px-4 sm:px-5 pt-3.5 pb-4 shrink-0 overflow-hidden ${
              isDarkArena
                ? 'bg-gradient-to-br from-[#0F172A] via-[#0C121D] to-[#1E130D]'
                : 'bg-gradient-to-br from-[#0F1B33] via-[#132240] to-[#231610]'
            }`}
          >
            {/* Right-side atmospheric cricket silhouette */}
            <img
              src={cricketBannerImg}
              alt=""
              aria-hidden="true"
              className="absolute right-0 top-0 bottom-0 w-[68%] h-full object-cover object-right opacity-55 pointer-events-none select-none"
            />
            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none ${
                isDarkArena
                  ? 'bg-gradient-to-r from-[#0C121D] via-[#0C121D]/82 to-transparent'
                  : 'bg-gradient-to-r from-[#0F1B33] via-[#0F1B33]/80 to-transparent'
              }`}
            />
            {/* Warm orange swoosh curve */}
            <svg
              viewBox="0 0 360 90"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute right-0 bottom-0 w-[260px] h-[52px] pointer-events-none select-none"
            >
              <path
                d="M10 90 C115 80, 235 55, 360 8 L360 90 Z"
                fill="url(#drill-hero-swoosh)"
                opacity="0.9"
              />
              <defs>
                <linearGradient id="drill-hero-swoosh" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FF6B00" stopOpacity="0" />
                  <stop offset="55%" stopColor="#FF6B00" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#FF8C24" stopOpacity="0.98" />
                </linearGradient>
              </defs>
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <BrandLogo variant="white" themeTone="dark" size="xs" />
              <button
                type="button"
                onClick={() => {
                  if (busy) abortRef.current?.abort();
                  onClose();
                }}
                aria-label="Close Skill uploader"
                className="w-8 h-8 rounded-full hover:bg-white/15 text-white/90 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative z-10 mt-3 max-w-[300px]">
              <h2 className="font-display font-extrabold text-white text-[20px] sm:text-[22px] tracking-tight leading-tight flex items-center gap-2">
                <Film className="w-5 h-5 text-[#FF6B00] shrink-0" />
                <span>{isDrillMode ? 'Add Skill Drill' : 'Upload Video'}</span>
              </h2>
              <p className="text-[12px] sm:text-[12.5px] text-slate-200/85 mt-1 leading-snug">
                {isDrillMode
                  ? 'Share a training drill, technique, or practice tip.'
                  : 'Share a match moment, skill drill, or highlight clip.'}
              </p>
            </div>
          </div>

          <form onSubmit={handlePublish} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
              {draftRestored && (
                <div
                  className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                    isDarkArena
                      ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <span className="font-semibold">Caption draft restored</span>
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="font-bold text-[#FF6B00] hover:underline cursor-pointer"
                  >
                    Discard
                  </button>
                </div>
              )}

              {quotaBlocked && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    isDarkArena
                      ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    Monthly Cloudinary free-tier safety limit ({config.usage.thresholdPercent}%) reached.
                    New uploads are temporarily paused to protect free usage.
                  </span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/12 border border-red-500/35 text-xs text-red-600 dark:text-red-300 flex items-start justify-between gap-2">
                  <span>{errorMsg}</span>
                  {stage === 'error' && selectedFile && (
                    <button
                      type="button"
                      onClick={() => void handlePublish()}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold shrink-0 cursor-pointer"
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
                <div
                  role="button"
                  tabIndex={0}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!quotaBlocked && !busy) setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (quotaBlocked || busy) return;
                    const dropped = e.dataTransfer.files?.[0];
                    if (dropped) void handleFilePicked(dropped);
                  }}
                  onClick={() => {
                    if (quotaBlocked || busy) return;
                    if (Capacitor.isNativePlatform()) {
                      setGalleryPickerOpen(true);
                    } else {
                      fileInputRef.current?.click();
                    }
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !quotaBlocked && !busy) {
                      e.preventDefault();
                      if (Capacitor.isNativePlatform()) {
                        setGalleryPickerOpen(true);
                      } else {
                        fileInputRef.current?.click();
                      }
                    }
                  }}
                  className={`relative w-full min-h-[212px] rounded-2xl border-[1.5px] border-dashed overflow-hidden flex flex-col items-center justify-center gap-2.5 p-6 text-center transition-all cursor-pointer select-none ${
                    quotaBlocked || busy ? 'opacity-50 pointer-events-none' : ''
                  } ${
                    dragActive
                      ? 'border-[#FF6B00] bg-[#FF6B00]/12 scale-[1.01]'
                      : isDarkArena
                        ? 'border-[#FF6B00]/55 bg-[#0D131F] hover:border-[#FF6B00]'
                        : 'border-[#FF6B00]/55 bg-gradient-to-b from-orange-50/60 via-white to-orange-50/40 hover:border-[#FF6B00]'
                  }`}
                >
                  {/* Subtle glowing bottom wave inside dropzone */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 h-20 pointer-events-none ${
                      isDarkArena
                        ? 'bg-[radial-gradient(ellipse_at_bottom,rgba(255,107,0,0.20),transparent_70%)]'
                        : 'bg-[radial-gradient(ellipse_at_bottom,rgba(255,107,0,0.14),transparent_70%)]'
                    }`}
                  />
                  {/* Faint decorative play triangle */}
                  <Play
                    aria-hidden="true"
                    className={`absolute right-6 top-1/2 -translate-y-1/2 w-16 h-16 fill-current pointer-events-none ${
                      isDarkArena ? 'text-white/[0.045]' : 'text-slate-900/[0.045]'
                    }`}
                  />

                  <span className="relative z-10 w-13 h-13 rounded-2xl bg-[#FF6B00]/14 border border-[#FF6B00]/25 text-[#FF6B00] flex items-center justify-center shadow-[0_0_24px_rgba(255,107,0,0.22)]">
                    <Video className="w-7 h-7" />
                  </span>

                  <div className="relative z-10 space-y-0.5">
                    <p className={`text-[16px] font-extrabold tracking-tight ${labelClass}`}>
                      Upload Vertical Video (9:16)
                    </p>
                    <p className={`text-[12px] ${mutedLabelClass}`}>
                      MP4, WebM or MOV • {config.minDurationSeconds}s – {config.maxDurationSeconds}s • Max{' '}
                      {config.maxSizeMb} MB
                    </p>
                  </div>

                  <span className="relative z-10 mt-1 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#F45A00] text-white text-[13.5px] font-extrabold shadow-[0_6px_20px_rgba(255,107,0,0.35)]">
                    <CloudUpload className="w-4 h-4" />
                    <span>Choose Video</span>
                  </span>

                  <span className={`relative z-10 text-[11.5px] ${mutedLabelClass}`}>
                    or drag &amp; drop here
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                    <div
                      className={`w-36 aspect-[9/16] rounded-2xl bg-slate-950 overflow-hidden relative shrink-0 border ${
                        isDarkArena ? 'border-white/15' : 'border-slate-200'
                      }`}
                    >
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
                      <div className={`p-3 rounded-xl border text-xs space-y-1 ${panelBoxClass}`}>
                        <p className={`font-bold truncate ${labelClass}`}>{selectedFile.name}</p>
                        <p className={`tabular-nums ${mutedLabelClass}`}>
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
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${panelBoxClass}`}
                          >
                            Change Video
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPendingTrimFile(selectedFile);
                              setTrimModalOpen(true);
                            }}
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${panelBoxClass}`}
                          >
                            <Scissors className="w-3.5 h-3.5 text-[#FF6B00]" />
                            <span>Trim</span>
                          </button>
                        </div>
                      )}

                      {!busy && durationSeconds && durationSeconds > 0 && (
                        <div className={`p-3 rounded-xl border space-y-1.5 ${panelBoxClass}`}>
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor="reel-cover-scrubber"
                              className={`font-bold ${labelClass}`}
                            >
                              Cover Thumbnail Frame
                            </label>
                            <span className="font-mono font-bold text-[#FF6B00] tabular-nums">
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
                            className="w-full accent-[#FF6B00] cursor-pointer"
                          />
                          <p className={`text-[11px] ${mutedLabelClass}`}>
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
                <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/10 text-white space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        {stage === 'uploading' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B00]" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        <span>1. Video Upload</span>
                      </span>
                      <span className="font-mono tabular-nums">{uploadPct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#FF6B00] transition-all duration-150"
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

              {/* Caption */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`inline-flex items-center gap-1.5 text-[12.5px] font-bold ${labelClass}`}>
                    <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>
                      Caption <span className="text-[#FF6B00]">*</span>
                    </span>
                  </label>
                  <span className={`text-[11px] font-medium tabular-nums ${mutedLabelClass}`}>
                    {caption.length} / {captionDisplayLimit}
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  disabled={busy}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={
                    isDrillMode
                      ? 'Describe this training drill, coaching cue, or practice tips...'
                      : 'Describe this match moment, drill, or highlight...'
                  }
                  className={`w-full px-3.5 py-2.5 text-[13px] border rounded-xl focus:outline-none focus:ring-2 resize-none ${fieldClass}`}
                />
              </div>

              {/* 2-Column Selects: Sport | Skill Drill Tag */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label className={`inline-flex items-center gap-1.5 text-[12.5px] font-bold mb-1.5 ${labelClass}`}>
                    <Trophy className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>
                      Sport <span className="text-[#FF6B00]">*</span>
                    </span>
                  </label>
                  <div className="relative">
                    <Trophy className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                      className={`w-full min-h-[44px] pl-9 pr-7 text-[13px] font-semibold border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`}
                    >
                      {SPORT_OPTIONS.map((sp) => (
                        <option key={sp} value={sp} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                          {sp}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                  </div>
                </div>

                <div>
                  <label className={`inline-flex items-center gap-1.5 text-[12.5px] font-bold mb-1.5 ${labelClass}`}>
                    <Layers className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>
                      Skill Drill Tag{' '}
                      {isDrillMode ? (
                        <span className="text-[#FF6B00]">*</span>
                      ) : (
                        <span className={`font-normal ${mutedLabelClass}`}>(Opt)</span>
                      )}
                    </span>
                  </label>
                  <div className="relative">
                    <Target className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      disabled={busy}
                      value={skillTag}
                      onChange={(e) => setSkillTag(e.target.value)}
                      className={`w-full min-h-[44px] pl-9 pr-7 text-[13px] font-semibold border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`}
                    >
                      <option value="" className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                        General Highlight
                      </option>
                      {availableDrillTags.map((tag) => (
                        <option key={tag} value={tag} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                          {tag}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Bottom Bar */}
            <div
              className={`px-4 sm:px-5 pt-2.5 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] space-y-2.5 shrink-0 border-t ${
                isDarkArena ? 'bg-[#0A0F18] border-white/10' : 'bg-white border-slate-200'
              }`}
            >
              <div
                className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-[11.5px] ${
                  isDarkArena
                    ? 'bg-[#191512] border-[#FF6B00]/22 text-slate-300'
                    : 'bg-orange-50/70 border-orange-200/80 text-slate-700'
                }`}
              >
                <Cloud className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span>
                  {busy
                    ? stage === 'uploading'
                      ? `Uploading video (${uploadPct}%)...`
                      : 'Optimizing MP4 & thumbnail...'
                    : 'Draft saves automatically.'}
                </span>
              </div>

              <div className="grid grid-cols-12 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (busy) abortRef.current?.abort();
                    else onClose();
                  }}
                  className={`col-span-5 min-h-[46px] rounded-2xl border text-[14px] font-bold transition-colors active:scale-[.98] cursor-pointer ${
                    isDarkArena
                      ? 'border-slate-600/70 bg-transparent hover:bg-white/5 text-white'
                      : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  {busy ? 'Cancel Upload' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!selectedFile || busy || quotaBlocked}
                  className="col-span-7 min-h-[46px] rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#F45A00] hover:brightness-105 disabled:opacity-50 text-white text-[14px] font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(255,107,0,0.35)] active:scale-[.98] transition-all cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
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
      <InAppGalleryPickerModal
        open={galleryPickerOpen}
        mode="video"
        multiple={false}
        maxSelection={1}
        maxFileSizeMb={config.maxSizeMb}
        maxVideoDurationSec={config.maxDurationSeconds}
        allowCamera={false}
        title={isDrillMode ? 'Select Skill Drill Video' : 'Select Skill Video'}
        onClose={() => setGalleryPickerOpen(false)}
        onConfirm={(files) => {
          const picked = files[0];
          if (picked) void handleFilePicked(picked);
        }}
      />
    </>
  );
}

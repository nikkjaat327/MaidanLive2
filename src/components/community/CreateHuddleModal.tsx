import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import { ArrowLeft, Camera, Film, ImagePlus, Loader2, Lock, Scissors, Sparkles, Type, X } from 'lucide-react';
import {
  communityService,
  type HuddleItem,
} from '../../services/community/communityService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { extractApiError, customerApi } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import {
  extractVideoPosterBlob,
  getVideoDurationSeconds,
  normalizeImageFileForUpload,
} from '../../utils/mediaProcessing.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import { ImageCropEditModal } from './ImageCropEditModal.tsx';
import { VideoTrimmerModal } from './VideoTrimmerModal.tsx';

interface CreateHuddleModalProps {
  open: boolean;
  initialMode?: 'pick' | 'text';
  onClose: () => void;
  onCreated: (huddle: HuddleItem) => void;
}

const TEXT_BG_STYLES = [
  { id: 'ember', label: 'Maidan Ember', className: 'bg-gradient-to-br from-[#EA580C] via-orange-600 to-amber-500' },
  { id: 'navy', label: 'Floodlight Navy', className: 'bg-gradient-to-br from-slate-950 via-slate-900 to-sky-900' },
  { id: 'turf', label: 'Turf Emerald', className: 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500' },
  { id: 'plum', label: 'Arena Dusk', className: 'bg-gradient-to-br from-rose-700 via-fuchsia-800 to-slate-900' },
];

export function CreateHuddleModal({
  open,
  initialMode = 'pick',
  onClose,
  onCreated,
}: CreateHuddleModalProps) {
  const { customerUser } = useAuth();
  const [phase, setPhase] = useState<'pick' | 'compose'>(initialMode === 'text' ? 'compose' : 'pick');
  const [mode, setMode] = useState<'image' | 'video' | 'text'>(initialMode === 'text' ? 'text' : 'image');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState('');
  const [pendingPosterBlob, setPendingPosterBlob] = useState<Blob | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [mediaDimensions, setMediaDimensions] = useState<{ width: number | null; height: number | null }>({
    width: null,
    height: null,
  });
  const [caption, setCaption] = useState('');
  const [cardText, setCardText] = useState('');
  const [bgStyle, setBgStyle] = useState('ember');
  const [sportType, setSportType] = useState('');
  const [privacy, setPrivacy] = useState<'public' | 'followers' | 'team_only'>('public');
  const [teamId, setTeamId] = useState('');
  const [myTeams, setMyTeams] = useState<Array<{ id: string; name: string }>>([]);

  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [pendingTrimFile, setPendingTrimFile] = useState<File | null>(null);

  const [preparing, setPreparing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewUrlRef = useRef('');
  previewUrlRef.current = pendingPreviewUrl;

  const revokePreview = (url?: string) => {
    const target = url ?? previewUrlRef.current;
    if (target && target.startsWith('blob:')) {
      URL.revokeObjectURL(target);
    }
  };

  useEffect(() => {
    return () => {
      revokePreview();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      revokePreview();
      setPendingFile(null);
      setPendingPreviewUrl('');
      setPendingPosterBlob(null);
      return;
    }
    revokePreview();
    setPhase(initialMode === 'text' ? 'compose' : 'pick');
    setMode(initialMode === 'text' ? 'text' : 'image');
    setPendingFile(null);
    setPendingPreviewUrl('');
    setPendingPosterBlob(null);
    setDurationSeconds(null);
    setMediaDimensions({ width: null, height: null });
    setCaption('');
    setCardText('');
    setBgStyle('ember');
    setSportType(customerUser?.favoriteSport || '');
    setPrivacy('public');
    setTeamId('');
    setPendingCropFile(null);
    setPendingTrimFile(null);
    setUploadProgress(null);
    setError(null);

    customerApi
      .get('/teams/my')
      .then(({ data }) => {
        if (Array.isArray(data?.teams)) {
          setMyTeams(data.teams.map((t: any) => ({ id: String(t.id || t._id), name: t.name })));
        }
      })
      .catch(() => {});
  }, [open, initialMode, customerUser?.favoriteSport]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prev = document.documentElement.dataset.modalOverlayOpen;
    document.documentElement.dataset.modalOverlayOpen = 'true';
    return () => {
      if (prev === 'true') {
        document.documentElement.dataset.modalOverlayOpen = 'true';
      } else {
        delete document.documentElement.dataset.modalOverlayOpen;
      }
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  function readImageDimensions(url: string): Promise<{ width: number | null; height: number | null }> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth > 0 ? img.naturalWidth : null,
          height: img.naturalHeight > 0 ? img.naturalHeight : null,
        });
      img.onerror = () => resolve({ width: null, height: null });
      img.src = url;
    });
  }

  function readVideoDimensions(url: string): Promise<{ width: number | null; height: number | null }> {
    return new Promise((resolve) => {
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      const cleanup = () => {
        vid.onloadedmetadata = null;
        vid.onerror = null;
        vid.removeAttribute('src');
        vid.load();
      };
      vid.onloadedmetadata = () => {
        const res = {
          width: vid.videoWidth > 0 ? vid.videoWidth : null,
          height: vid.videoHeight > 0 ? vid.videoHeight : null,
        };
        cleanup();
        resolve(res);
      };
      vid.onerror = () => {
        cleanup();
        resolve({ width: null, height: null });
      };
      vid.src = url;
    });
  }

  function deriveAspectRatio(width: number | null, height: number | null): string {
    if (!width || !height) return '';
    const ratio = width / height;
    if (ratio <= 0.68) return '9:16';
    if (ratio <= 0.88) return '4:5';
    if (ratio <= 1.15) return '1:1';
    return '16:9';
  }

  async function stageImageFile(rawFile: File) {
    setError(null);
    setPreparing(true);
    try {
      const normalized = await normalizeImageFileForUpload(rawFile, 1920, 0.88);
      const nextUrl = URL.createObjectURL(normalized);
      const dims = await readImageDimensions(nextUrl);
      revokePreview();
      setMode('image');
      setPendingFile(normalized);
      setPendingPreviewUrl(nextUrl);
      setPendingPosterBlob(null);
      setDurationSeconds(null);
      setMediaDimensions(dims);
      setPhase('compose');
    } catch (err) {
      setError(extractApiError(err, 'Failed to prepare Huddle photo.'));
    } finally {
      setPreparing(false);
    }
  }

  async function stageVideoFile(videoFile: File, dur: number) {
    setError(null);
    const nextUrl = URL.createObjectURL(videoFile);
    revokePreview();
    setMode('video');
    setPendingFile(videoFile);
    setPendingPreviewUrl(nextUrl);
    setPendingPosterBlob(null);
    setDurationSeconds(dur ?? null);
    setMediaDimensions({ width: null, height: null });
    setPhase('compose');
    void extractVideoPosterBlob(videoFile).then((blob) => {
      if (blob) setPendingPosterBlob(blob);
    });
    const dims = await readVideoDimensions(nextUrl);
    setMediaDimensions((prev) => (prev.width ? prev : dims));
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>, expected: 'image' | 'video') {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    if (expected === 'image') {
      setPendingCropFile(file);
      return;
    }

    const dur = await getVideoDurationSeconds(file);
    if (dur > 15.2) {
      setPendingTrimFile(file);
    } else {
      stageVideoFile(file, dur);
    }
  }

  async function handleNativePhotoSelect(source: 'CAMERA' | 'PHOTOS' | 'PROMPT') {
    setError(null);
    try {
      const file = await pickNativeImageAsFile({
        source,
        quality: 88,
        fileNamePrefix: 'huddle',
      });
      if (file) {
        setPendingCropFile(file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'text' && !cardText.trim()) {
      setError('Enter text for your Huddle card.');
      return;
    }
    if (mode !== 'text' && !pendingFile) {
      setError('Select a photo or short video (≤ 15s) first.');
      return;
    }
    if (privacy === 'team_only' && !teamId) {
      setError('Select which team can view this Team-only Huddle.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setUploadProgress(mode !== 'text' ? 1 : null);
      let uploadedUrl: string | undefined;
      let uploadedPublicId: string | undefined;
      let uploadedThumb: string | undefined;
      let uploadedDuration: number | null = mode === 'video' ? durationSeconds : null;
      let uploadedWidth: number | null = mediaDimensions.width;
      let uploadedHeight: number | null = mediaDimensions.height;

      if (mode !== 'text' && pendingFile) {
        const videoPosterBlob =
          mode === 'video'
            ? pendingPosterBlob || (await extractVideoPosterBlob(pendingFile).catch(() => null))
            : null;
        const uploaded = await communityService.uploadMedia(
          pendingFile,
          'huddle',
          mode === 'video' ? (durationSeconds ?? undefined) : undefined,
          (pct) => setUploadProgress(pct),
          videoPosterBlob
        );
        uploadedUrl = uploaded.url;
        uploadedPublicId = uploaded.publicId || '';
        uploadedThumb = uploaded.thumbnailUrl || '';
        uploadedWidth = uploaded.width ?? uploadedWidth;
        uploadedHeight = uploaded.height ?? uploadedHeight;
        if (mode === 'video') {
          uploadedDuration = uploaded.durationSeconds ?? durationSeconds ?? null;
        }
      }

      const aspectRatio =
        mode === 'text' ? '9:16' : deriveAspectRatio(uploadedWidth, uploadedHeight);

      const created = await communityService.createHuddle({
        mediaType: mode,
        mediaUrl: uploadedUrl,
        mediaPublicId: uploadedPublicId,
        thumbnailUrl: uploadedThumb,
        durationSeconds: uploadedDuration,
        mediaWidth: uploadedWidth,
        mediaHeight: uploadedHeight,
        aspectRatio,
        caption: caption.trim(),
        textCard: mode === 'text' ? { text: cardText.trim(), bgStyle } : undefined,
        sportType,
        privacy,
        teamId: privacy === 'team_only' ? teamId : null,
      });
      revokePreview();
      setPendingFile(null);
      setPendingPreviewUrl('');
      setMediaDimensions({ width: null, height: null });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Failed to publish Huddle.'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  }

  const activeBg = TEXT_BG_STYLES.find((s) => s.id === bgStyle) || TEXT_BG_STYLES[0];

  return createPortal(
    <>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !pendingCropFile && !pendingTrimFile && !submitting) onClose();
        }}
        className="fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      >
        <form
          onSubmit={handlePublish}
          className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90dvh] sm:max-h-[92dvh] overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {phase === 'compose' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setPhase('pick')}
                  aria-label="Back to media picker"
                  className="min-h-[34px] min-w-[34px] rounded-lg inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base text-slate-900 truncate">
                  {phase === 'pick' ? 'Add to Your Huddle' : 'Edit & Share Huddle'}
                </h2>
                <p className="text-[11px] text-slate-500">Visible to your network for 24 hours</p>
              </div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label="Close modal"
              className="min-h-[38px] min-w-[38px] rounded-xl inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            {(preparing || submitting) && (
              <div className="p-3.5 rounded-2xl bg-orange-50 border border-orange-200 space-y-2 text-xs font-bold text-[#EA580C]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      {submitting
                        ? uploadProgress !== null
                          ? 'Uploading Huddle media...'
                          : 'Publishing Huddle...'
                        : 'Preparing Huddle photo...'}
                    </span>
                  </span>
                  {submitting && uploadProgress !== null && (
                    <span className="font-mono tabular-nums">{uploadProgress}%</span>
                  )}
                </div>
                {submitting && uploadProgress !== null && (
                  <div className="w-full h-2 rounded-full bg-orange-200/70 overflow-hidden">
                    <div
                      className="h-full bg-[#EA580C] transition-all duration-150"
                      style={{ width: `${Math.min(100, Math.max(0, uploadProgress))}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            {phase === 'pick' ? (
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-600">
                  Choose a photo or video from your device first — then crop, filter, or trim your clip.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Capacitor.isNativePlatform() ? (
                    <div className="min-h-[120px] p-4 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/70 flex flex-col items-center justify-center text-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl bg-[#EA580C] text-white flex items-center justify-center shadow-sm">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold text-slate-900">Huddle Photo</p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={preparing || submitting}
                          onClick={() => void handleNativePhotoSelect('CAMERA')}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Camera</span>
                        </button>
                        <button
                          type="button"
                          disabled={preparing || submitting}
                          onClick={() => void handleNativePhotoSelect('PHOTOS')}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-orange-300 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>Gallery</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="min-h-[120px] p-4 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/70 hover:bg-orange-50 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition">
                      <div className="w-12 h-12 rounded-2xl bg-[#EA580C] text-white flex items-center justify-center shadow-sm">
                        <ImagePlus className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Select Photo</p>
                        <p className="text-[11px] text-slate-500">Crop, rotate &amp; apply filters</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={preparing || submitting}
                        onChange={(e) => handleFileSelect(e, 'image')}
                        className="hidden"
                      />
                    </label>
                  )}

                  <label className="min-h-[120px] p-4 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/70 hover:bg-sky-50 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
                      <Film className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">Select Video</p>
                      <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                        <Scissors className="w-3 h-3 text-sky-700" />
                        <span>Auto-trimmer if over 15s</span>
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv"
                      disabled={preparing || submitting}
                      onChange={(e) => handleFileSelect(e, 'video')}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    revokePreview();
                    setPendingFile(null);
                    setPendingPreviewUrl('');
                    setPendingPosterBlob(null);
                    setMediaDimensions({ width: null, height: null });
                    setMode('text');
                    setPhase('compose');
                  }}
                  className="w-full min-h-[54px] px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center gap-2.5 text-sm font-bold text-slate-800 transition"
                >
                  <Type className="w-4 h-4 text-[#EA580C]" />
                  <span>Create Styled Text Card</span>
                  <Sparkles className="w-4 h-4 text-amber-500" />
                </button>
              </div>
            ) : (
              <>
                {mode === 'text' ? (
                  <div className="space-y-3">
                    <div className={`rounded-2xl p-6 min-h-[220px] flex items-center justify-center text-center text-white shadow-inner ${activeBg.className}`}>
                      <textarea
                        rows={4}
                        maxLength={260}
                        value={cardText}
                        onChange={(e) => setCardText(e.target.value)}
                        placeholder="Write a quick match callout, score update, or ground announcement..."
                        className="w-full bg-transparent text-white placeholder-white/75 text-center font-display text-xl font-bold resize-none focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      {TEXT_BG_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          aria-label={st.label}
                          onClick={() => setBgStyle(st.id)}
                          className={`w-8 h-8 rounded-full ${st.className} ${
                            bgStyle === st.id ? 'ring-2 ring-offset-2 ring-slate-900' : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingPreviewUrl && (
                      <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 max-h-[290px] flex items-center justify-center">
                        {mode === 'video' ? (
                          <video
                            src={pendingPreviewUrl}
                            controls
                            muted
                            className="max-h-[290px] w-full object-contain"
                          />
                        ) : (
                          <img
                            src={pendingPreviewUrl}
                            alt="Huddle preview"
                            className="max-h-[290px] w-full object-contain"
                          />
                        )}
                      </div>
                    )}

                    <label className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer">
                      <span>{mode === 'video' ? 'Replace / Re-trim Video' : 'Change / Re-edit Photo'}</span>
                      <input
                        type="file"
                        accept={
                          mode === 'video'
                            ? 'video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv'
                            : 'image/*'
                        }
                        disabled={preparing || submitting}
                        onChange={(e) => handleFileSelect(e, mode)}
                        className="hidden"
                      />
                    </label>

                    <input
                      type="text"
                      maxLength={400}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Add a caption (optional)"
                      className="w-full min-h-[42px] px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                )}

                {/* Sport & Privacy */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sport</label>
                    <select
                      value={sportType}
                      onChange={(e) => setSportType(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="">General Sports</option>
                      {SPORT_OPTIONS.map((sp) => (
                        <option key={sp} value={sp}>{sp}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      <span>Who Can View</span>
                    </label>
                    <select
                      value={privacy}
                      onChange={(e) => setPrivacy(e.target.value as 'public' | 'followers' | 'team_only')}
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="public">Public (All MaidanLive Users)</option>
                      <option value="followers">Followers Only</option>
                      <option value="team_only">My Team Squad Only</option>
                    </select>
                  </div>
                </div>

                {privacy === 'team_only' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Select Team</label>
                    <select
                      value={teamId}
                      onChange={(e) => setTeamId(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="">Choose one of your teams...</option>
                      {myTeams.map((tm) => (
                        <option key={tm.id} value={tm.id}>{tm.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="px-4 pt-3 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] border-t border-slate-200 bg-slate-50 sm:rounded-b-2xl flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            {phase === 'compose' && (
              <button
                type="submit"
                disabled={submitting || preparing}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-orange-700 disabled:opacity-50 inline-flex items-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Publishing...' : 'Publish Huddle'}</span>
              </button>
            )}
          </div>
        </form>
      </div>

      <ImageCropEditModal
        open={Boolean(pendingCropFile)}
        file={pendingCropFile}
        title="Crop & Edit Huddle Photo"
        defaultAspect="9:16"
        allowAspectSwitch
        onCancel={() => setPendingCropFile(null)}
        onSkipOriginal={(orig) => {
          setPendingCropFile(null);
          stageImageFile(orig);
        }}
        onApply={(edited) => {
          setPendingCropFile(null);
          stageImageFile(edited);
        }}
      />

      <VideoTrimmerModal
        open={Boolean(pendingTrimFile)}
        file={pendingTrimFile}
        maxDurationSeconds={15}
        title="Select ≤ 15s Clip for Your Huddle"
        onCancel={() => setPendingTrimFile(null)}
        onApply={(trimmed, trimmedDur) => {
          setPendingTrimFile(null);
          stageVideoFile(trimmed, trimmedDur);
        }}
      />
    </>,
    document.body
  );
}

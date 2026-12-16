import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Camera,
  Eye,
  Film,
  ImagePlus,
  Loader2,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import {
  communityService,
  type EntityTagOptionsPayload,
  type SocialMediaItem,
  type SocialPostCategory,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import {
  deriveVideoPosterUrl,
  extractVideoPosterBlob,
  getVideoDurationSeconds,
  normalizeImageFileForUpload,
} from '../../utils/mediaProcessing.ts';
import {
  pickNativeGalleryImagesAsFiles,
  pickNativeImageAsFile,
} from '../../services/native/cameraMediaService.ts';
import { PostCard } from './PostCard.tsx';
import { ImageCropEditModal } from './ImageCropEditModal.tsx';
import { VideoTrimmerModal } from './VideoTrimmerModal.tsx';

interface CreatePostModalProps {
  open: boolean;
  editingPost?: SocialPostData | null;
  initialFocus?: 'default' | 'photo';
  onClose: () => void;
  onSaved: (post: SocialPostData, mode: 'create' | 'edit') => void;
}

const POST_CATEGORIES: Array<{ value: SocialPostCategory; label: string }> = [
  { value: 'SPORTS_POST', label: 'Sports Post' },
  { value: 'TEAM_UPDATE', label: 'Team Update' },
  { value: 'PLAYER_UPDATE', label: 'Player Update' },
  { value: 'TOURNAMENT_ANNOUNCEMENT', label: 'Tournament Announcement' },
  { value: 'ACADEMY_ANNOUNCEMENT', label: 'Academy Announcement' },
  { value: 'MATCH_MEDIA', label: 'Match Photos / Videos' },
  { value: 'SPORTS_EVENT', label: 'Sports Event' },
  { value: 'GENERAL', label: 'General Sports' },
];

interface PendingPostMediaItem {
  id: string;
  type: 'image' | 'video';
  file: File;
  previewUrl: string;
  posterBlob?: Blob | null;
  posterUrl?: string;
  durationSeconds?: number;
}

const POST_DRAFT_STORAGE_KEY = 'maidanlive_post_draft_v1';

interface SavedPostDraft {
  category?: SocialPostCategory;
  sportType?: string;
  caption?: string;
  location?: string;
  pamphletTitle?: string;
  scheduleSummary?: string;
  registrationNote?: string;
  updatedAt?: number;
}

export function CreatePostModal({
  open,
  editingPost,
  initialFocus = 'default',
  onClose,
  onSaved,
}: CreatePostModalProps) {
  const { customerUser } = useAuth();
  const [step, setStep] = useState<'edit' | 'preview'>('edit');
  const [category, setCategory] = useState<SocialPostCategory>('SPORTS_POST');
  const [sportType, setSportType] = useState('');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [mediaItems, setMediaItems] = useState<SocialMediaItem[]>([]);
  const [pendingMedia, setPendingMedia] = useState<PendingPostMediaItem[]>([]);
  const [linkedTournamentId, setLinkedTournamentId] = useState('');
  const [linkedAcademyId, setLinkedAcademyId] = useState('');
  const [linkedTeamId, setLinkedTeamId] = useState('');
  const [linkedPlayerId, setLinkedPlayerId] = useState('');
  const [pamphletTitle, setPamphletTitle] = useState('');
  const [scheduleSummary, setScheduleSummary] = useState('');
  const [registrationNote, setRegistrationNote] = useState('');

  const [options, setOptions] = useState<EntityTagOptionsPayload | null>(null);
  const [cropQueue, setCropQueue] = useState<File[]>([]);
  const [pendingTrimVideo, setPendingTrimVideo] = useState<File | null>(null);
  const [preparingMedia, setPreparingMedia] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingMediaRef = useRef<PendingPostMediaItem[]>([]);
  pendingMediaRef.current = pendingMedia;

  const clearPendingMediaUrls = (items: PendingPostMediaItem[]) => {
    for (const item of items) {
      if (item.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.previewUrl);
      }
      if (item.posterUrl && item.posterUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.posterUrl);
      }
    }
  };

  useEffect(() => {
    return () => {
      clearPendingMediaUrls(pendingMediaRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      if (pendingMediaRef.current.length > 0) {
        clearPendingMediaUrls(pendingMediaRef.current);
        setPendingMedia([]);
      }
      setUploadProgress(null);
      return;
    }
    setStep('edit');
    setCropQueue([]);
    setPendingTrimVideo(null);
    setError(null);
    setUploadProgress(null);
    setDraftRestored(false);
    clearPendingMediaUrls(pendingMediaRef.current);
    setPendingMedia([]);
    if (editingPost) {
      setCategory(editingPost.category);
      setSportType(editingPost.sportType || '');
      setCaption(editingPost.caption || '');
      setLocation(editingPost.location || '');
      setMediaItems(editingPost.mediaItems || []);
      setLinkedTournamentId(editingPost.linkedTournament?.id || '');
      setLinkedAcademyId(editingPost.linkedAcademy?.id || '');
      setLinkedTeamId(editingPost.linkedTeam?.id || '');
      setLinkedPlayerId(editingPost.linkedPlayer?.id || '');
      setPamphletTitle(editingPost.tournamentMeta?.pamphletTitle || '');
      setScheduleSummary(editingPost.tournamentMeta?.scheduleSummary || '');
      setRegistrationNote(editingPost.tournamentMeta?.registrationNote || '');
    } else {
      let restored: SavedPostDraft | null = null;
      try {
        const raw = localStorage.getItem(POST_DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedPostDraft;
          if (
            parsed &&
            (parsed.caption?.trim() ||
              parsed.pamphletTitle?.trim() ||
              parsed.scheduleSummary?.trim() ||
              parsed.registrationNote?.trim())
          ) {
            restored = parsed;
          }
        }
      } catch {
        restored = null;
      }

      if (restored) {
        setCategory(restored.category || 'SPORTS_POST');
        setSportType(restored.sportType ?? customerUser?.favoriteSport ?? '');
        setCaption(restored.caption || '');
        setLocation(restored.location ?? customerUser?.city ?? '');
        setPamphletTitle(restored.pamphletTitle || '');
        setScheduleSummary(restored.scheduleSummary || '');
        setRegistrationNote(restored.registrationNote || '');
        setDraftRestored(true);
      } else {
        setCategory(initialFocus === 'photo' ? 'MATCH_MEDIA' : 'SPORTS_POST');
        setSportType(customerUser?.favoriteSport || '');
        setCaption('');
        setLocation(customerUser?.city || '');
        setPamphletTitle('');
        setScheduleSummary('');
        setRegistrationNote('');
      }
      setMediaItems([]);
      setLinkedTournamentId('');
      setLinkedAcademyId('');
      setLinkedTeamId('');
      setLinkedPlayerId('');
    }
    communityService
      .getEntityOptions()
      .then(setOptions)
      .catch(() => {});
  }, [open, editingPost?.id, initialFocus]);

  useEffect(() => {
    if (!open || editingPost) return;
    const hasDraftText = Boolean(
      caption.trim() ||
        pamphletTitle.trim() ||
        scheduleSummary.trim() ||
        registrationNote.trim()
    );
    try {
      if (!hasDraftText) {
        localStorage.removeItem(POST_DRAFT_STORAGE_KEY);
      } else {
        const payload: SavedPostDraft = {
          category,
          sportType,
          caption,
          location,
          pamphletTitle,
          scheduleSummary,
          registrationNote,
          updatedAt: Date.now(),
        };
        localStorage.setItem(POST_DRAFT_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [
    open,
    editingPost,
    category,
    sportType,
    caption,
    location,
    pamphletTitle,
    scheduleSummary,
    registrationNote,
  ]);

  function handleDiscardDraft() {
    try {
      localStorage.removeItem(POST_DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setDraftRestored(false);
    setCategory('SPORTS_POST');
    setSportType(customerUser?.favoriteSport || '');
    setCaption('');
    setLocation(customerUser?.city || '');
    setPamphletTitle('');
    setScheduleSummary('');
    setRegistrationNote('');
  }

  if (!open) return null;

  const totalMediaCount = mediaItems.length + pendingMedia.length;

  async function stagePostImage(file: File) {
    setError(null);
    setPreparingMedia(true);
    try {
      const normalized = await normalizeImageFileForUpload(file, 1600, 0.88);
      const previewUrl = URL.createObjectURL(normalized);
      setPendingMedia((prev) => {
        if (mediaItems.length + prev.length >= 10) {
          URL.revokeObjectURL(previewUrl);
          return prev;
        }
        return [
          ...prev,
          {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            type: 'image',
            file: normalized,
            previewUrl,
          },
        ];
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to process selected photo.'));
    } finally {
      setPreparingMedia(false);
    }
  }

  function stagePostVideo(file: File, duration: number) {
    setError(null);
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const previewUrl = URL.createObjectURL(file);
    let accepted = false;
    setPendingMedia((prev) => {
      if (mediaItems.length + prev.length >= 10) {
        URL.revokeObjectURL(previewUrl);
        return prev;
      }
      accepted = true;
      return [
        ...prev,
        {
          id,
          type: 'video',
          file,
          previewUrl,
          durationSeconds: duration,
        },
      ];
    });
    void extractVideoPosterBlob(file).then((blob) => {
      if (!blob) return;
      const posterObjectUrl = URL.createObjectURL(blob);
      setPendingMedia((prev) => {
        const exists = prev.some((item) => item.id === id);
        if (!exists && accepted) {
          URL.revokeObjectURL(posterObjectUrl);
          return prev;
        }
        return prev.map((item) =>
          item.id === id ? { ...item, posterBlob: blob, posterUrl: posterObjectUrl } : item
        );
      });
    });
  }

  function removeExistingMedia(idx: number) {
    setMediaItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function removePendingMedia(id: string) {
    setPendingMedia((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      if (target && target.posterUrl && target.posterUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.posterUrl);
      }
      return prev.filter((m) => m.id !== id);
    });
  }

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>, expected: 'image' | 'video') {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setError(null);
    const remainingSlots = Math.max(0, 10 - totalMediaCount);
    if (remainingSlots <= 0) {
      setError('Maximum 10 media items allowed per update.');
      return;
    }

    if (expected === 'image') {
      setCropQueue((prev) => [...prev, ...files.slice(0, remainingSlots)]);
      return;
    }

    const firstVideo = files[0];
    if (!firstVideo) return;
    const duration = await getVideoDurationSeconds(firstVideo);
    if (duration > 15.2) {
      setPendingTrimVideo(firstVideo);
    } else {
      stagePostVideo(firstVideo, duration);
    }
  }

  async function handleNativeImagePick(source: 'CAMERA' | 'PHOTOS') {
    setError(null);
    const remainingSlots = Math.max(0, 10 - totalMediaCount);
    if (remainingSlots <= 0) {
      setError('Maximum 10 media items allowed per update.');
      return;
    }
    try {
      if (source === 'CAMERA') {
        const file = await pickNativeImageAsFile({
          source: 'CAMERA',
          quality: 88,
          fileNamePrefix: 'post',
        });
        if (file) {
          setCropQueue((prev) => [...prev, file].slice(0, remainingSlots));
        }
      } else {
        const files = await pickNativeGalleryImagesAsFiles({
          limit: remainingSlots,
          quality: 88,
          fileNamePrefix: 'post',
        });
        if (files.length > 0) {
          setCropQueue((prev) => [...prev, ...files.slice(0, remainingSlots)]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  async function handleSubmit() {
    const hasContent = Boolean(
      caption.trim() ||
        mediaItems.length > 0 ||
        pendingMedia.length > 0 ||
        linkedTournamentId ||
        linkedAcademyId ||
        linkedTeamId ||
        linkedPlayerId
    );

    if (!hasContent) {
      setError('Add a caption, photo/video, or linked tournament/academy/team/player.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setUploadProgress(pendingMedia.length > 0 ? 1 : null);

      const uploadedItems: SocialMediaItem[] = [];
      for (let i = 0; i < pendingMedia.length; i += 1) {
        const item = pendingMedia[i];
        const uploaded = await communityService.uploadMedia(
          item.file,
          'post',
          item.durationSeconds,
          (pct) => {
            const overall = Math.round(((i + pct / 100) / pendingMedia.length) * 100);
            setUploadProgress(overall);
          },
          item.type === 'video' ? item.posterBlob : null
        );
        uploadedItems.push(uploaded);
      }

      if (editingPost) {
        const nextMediaItems = [...mediaItems, ...uploadedItems];
        const updated = await communityService.updatePost(editingPost.id, {
          category,
          sportType,
          caption: caption.trim(),
          location: location.trim(),
          mediaItems: nextMediaItems,
          tournamentMeta:
            category === 'TOURNAMENT_ANNOUNCEMENT'
              ? { pamphletTitle, scheduleSummary, registrationNote }
              : undefined,
        });
        clearPendingMediaUrls(pendingMedia);
        setPendingMedia([]);
        onSaved(updated, 'edit');
      } else {
        const created = await communityService.createPost({
          category,
          sportType,
          caption: caption.trim(),
          location: location.trim(),
          mediaItems: uploadedItems,
          linkedTournamentId: linkedTournamentId || null,
          linkedAcademyId: linkedAcademyId || null,
          linkedTeamId: linkedTeamId || null,
          linkedPlayerId: linkedPlayerId || null,
          tournamentMeta:
            category === 'TOURNAMENT_ANNOUNCEMENT'
              ? { pamphletTitle, scheduleSummary, registrationNote }
              : undefined,
        });
        try {
          localStorage.removeItem(POST_DRAFT_STORAGE_KEY);
        } catch {
          // ignore
        }
        setDraftRestored(false);
        clearPendingMediaUrls(pendingMedia);
        setPendingMedia([]);
        onSaved(created, 'create');
      }
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to publish post.'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  }

  const previewMediaItems: SocialMediaItem[] = [
    ...mediaItems,
    ...pendingMedia.map((m) => ({
      type: m.type,
      url: m.previewUrl,
      thumbnailUrl: m.posterUrl || undefined,
      durationSeconds: m.durationSeconds ?? null,
    })),
  ];

  const previewPost: SocialPostData = {
    id: 'preview',
    authorUserId: customerUser?.id || '',
    author: customerUser
      ? {
          id: customerUser.id,
          name: customerUser.name,
          username: customerUser.username || '',
          avatarUrl: customerUser.avatarUrl || '',
          city: customerUser.city,
          favoriteSport: customerUser.favoriteSport,
        }
      : null,
    category,
    sportType,
    caption,
    location,
    mediaItems: previewMediaItems,
    linkedTournament: linkedTournamentId
      ? options?.tournaments.find((t) => t.id === linkedTournamentId)
        ? {
            ...(options!.tournaments.find((t) => t.id === linkedTournamentId)!),
            logoUrl: options!.tournaments.find((t) => t.id === linkedTournamentId)!.logoUrl || '',
            registrationOpen: true,
            organizerName: '',
          }
        : null
      : null,
    linkedAcademy: linkedAcademyId
      ? options?.academies.find((a) => a.id === linkedAcademyId)
        ? {
            ...(options!.academies.find((a) => a.id === linkedAcademyId)!),
            logoUrl: options!.academies.find((a) => a.id === linkedAcademyId)!.logoUrl || '',
            admissionOpen: true,
          }
        : null
      : null,
    linkedTeam: linkedTeamId
      ? options?.teams.find((t) => t.id === linkedTeamId)
        ? {
            ...(options!.teams.find((t) => t.id === linkedTeamId)!),
            logoUrl: options!.teams.find((t) => t.id === linkedTeamId)!.logoUrl || '',
            captainName: '',
          }
        : null
      : null,
    linkedPlayer: linkedPlayerId
      ? options?.players.find((p) => p.id === linkedPlayerId)
        ? {
            ...(options!.players.find((p) => p.id === linkedPlayerId)!),
            avatarUrl: options!.players.find((p) => p.id === linkedPlayerId)!.avatarUrl || '',
            isVerified: true,
          }
        : null
      : null,
    tournamentMeta:
      category === 'TOURNAMENT_ANNOUNCEMENT'
        ? { pamphletTitle, scheduleSummary, registrationNote }
        : {},
    targetRoute: '/updates',
    hashtags: [],
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    bookmarksCount: 0,
    likedByMe: false,
    bookmarkedByMe: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const activeCropFile = cropQueue[0] || null;

  return (
    <>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !activeCropFile && !pendingTrimVideo && !submitting) onClose();
        }}
        className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      >
        <div className="w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90dvh] sm:max-h-[92dvh] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <h2 className="font-display font-bold text-slate-900 text-base">
            {editingPost ? 'Edit Sports Update' : 'Create Sports Update'}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(step === 'edit' ? 'preview' : 'edit')}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>{step === 'edit' ? 'Preview' : 'Back to Edit'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {draftRestored && !editingPost && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
              <span className="font-semibold">Draft restored</span>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="font-bold text-[#EA580C] hover:underline cursor-pointer"
              >
                Discard draft
              </button>
            </div>
          )}

          {submitting && uploadProgress !== null && (
            <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#EA580C]">
                <span>Uploading media...</span>
                <span className="font-mono tabular-nums">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-orange-200/70 overflow-hidden">
                <div
                  className="h-full bg-[#EA580C] transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(0, uploadProgress))}%` }}
                />
              </div>
            </div>
          )}

          {step === 'preview' ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Feed Preview
              </p>
              <PostCard
                post={previewPost}
                isPreview
                onToggleLike={() => {}}
                onToggleBookmark={() => {}}
                onOpenComments={() => {}}
                onShare={() => {}}
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Post Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SocialPostCategory)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    {POST_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sport (Optional)
                  </label>
                  <select
                    value={sportType}
                    onChange={(e) => setSportType(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="">All / General</option>
                    {SPORT_OPTIONS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Caption &amp; Details
                </label>
                <textarea
                  rows={4}
                  maxLength={2200}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Share match highlights, team news, training updates, or tag @teammates and #hashtags..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location (Optional)
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Stadium, ground, or city"
                    className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              {/* Media Staging (uploads only when user saves/publishes) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {Capacitor.isNativePlatform() ? (
                    <>
                      <button
                        type="button"
                        disabled={preparingMedia || submitting}
                        onClick={() => void handleNativeImagePick('CAMERA')}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 disabled:opacity-50"
                      >
                        <Camera className="w-4 h-4 text-[#EA580C]" />
                        <span>Take Photo</span>
                      </button>
                      <button
                        type="button"
                        disabled={preparingMedia || submitting}
                        onClick={() => void handleNativeImagePick('PHOTOS')}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 disabled:opacity-50"
                      >
                        <ImagePlus className="w-4 h-4 text-[#EA580C]" />
                        <span>Add Photos</span>
                      </button>
                    </>
                  ) : (
                    <label
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        initialFocus === 'photo'
                          ? 'border-[#EA580C] bg-orange-50 hover:bg-orange-100 text-[#EA580C] ring-2 ring-orange-200'
                          : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <ImagePlus className="w-4 h-4 text-[#EA580C]" />
                      <span>Add Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={preparingMedia || submitting}
                        onChange={(e) => handleFilesSelected(e, 'image')}
                        className="hidden"
                      />
                    </label>
                  )}
                  <label className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 cursor-pointer">
                    <Film className="w-4 h-4 text-[#EA580C]" />
                    <span>Add Short Video (≤ 15s)</span>
                    <input
                      type="file"
                      accept="video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv"
                      disabled={preparingMedia || submitting}
                      onChange={(e) => handleFilesSelected(e, 'video')}
                      className="hidden"
                    />
                  </label>
                  {preparingMedia && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                      <span>Preparing photo...</span>
                    </span>
                  )}
                </div>

                {(mediaItems.length > 0 || pendingMedia.length > 0) && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {mediaItems.map((item, idx) => {
                      const existingThumb =
                        item.type === 'video'
                          ? deriveVideoPosterUrl(item.url, item.thumbnailUrl)
                          : item.url;
                      return (
                      <div
                        key={`${item.url}_${idx}`}
                        className="relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-200"
                      >
                        {item.type === 'video' ? (
                          existingThumb ? (
                            <img
                              src={resolveApiMediaUrl(existingThumb)}
                              alt={`Video ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-300 gap-1">
                              <Film className="w-6 h-6 text-[#EA580C]" />
                              <span className="text-[10px] font-semibold">Video</span>
                            </div>
                          )
                        ) : (
                          <img
                            src={resolveApiMediaUrl(item.url)}
                            alt={`Media ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {item.type === 'video' && (
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                            {item.durationSeconds ? `${Math.round(item.durationSeconds)}s` : 'VIDEO'}
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label="Remove existing media"
                          disabled={submitting}
                          onClick={() => removeExistingMedia(idx)}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      );
                    })}
                    {pendingMedia.map((item, idx) => (
                      <div
                        key={item.id}
                        className="relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-200"
                      >
                        {item.type === 'video' ? (
                          item.posterUrl ? (
                            <img
                              src={item.posterUrl}
                              alt={`Selected video ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-300 gap-1">
                              <Film className="w-6 h-6 text-[#EA580C]" />
                              <span className="text-[10px] font-semibold">Video ready</span>
                            </div>
                          )
                        ) : (
                          <img
                            src={item.previewUrl}
                            alt={`Selected ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {item.type === 'video' && (
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                            {item.durationSeconds ? `${Math.round(item.durationSeconds)}s` : 'VIDEO'}
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label="Remove media"
                          disabled={submitting}
                          onClick={() => removePendingMedia(item.id)}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Entity Tagging */}
              {!editingPost && options && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Link Tournament / Academy / Team / Player
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={linkedTournamentId}
                      onChange={(e) => setLinkedTournamentId(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Tag Tournament (None)</option>
                      {options.tournaments.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.sportType})
                        </option>
                      ))}
                    </select>
                    <select
                      value={linkedAcademyId}
                      onChange={(e) => setLinkedAcademyId(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Tag Academy (None)</option>
                      {options.academies.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.city})
                        </option>
                      ))}
                    </select>
                    <select
                      value={linkedTeamId}
                      onChange={(e) => setLinkedTeamId(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Tag Team (None)</option>
                      {options.teams.map((tm) => (
                        <option key={tm.id} value={tm.id}>
                          {tm.name} ({tm.sportType})
                        </option>
                      ))}
                    </select>
                    <select
                      value={linkedPlayerId}
                      onChange={(e) => setLinkedPlayerId(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Tag Player (None)</option>
                      {options.players.map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.name} ({pl.sportType})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {category === 'TOURNAMENT_ANNOUNCEMENT' && (
                <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 space-y-2.5">
                  <p className="text-xs font-bold text-[#EA580C] uppercase tracking-wider">
                    Tournament Pamphlet &amp; Schedule Details
                  </p>
                  <input
                    type="text"
                    value={pamphletTitle}
                    onChange={(e) => setPamphletTitle(e.target.value)}
                    placeholder="Pamphlet / Poster Headline (optional)"
                    className="w-full min-h-[40px] px-3 py-2 text-xs border border-orange-200 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={scheduleSummary}
                    onChange={(e) => setScheduleSummary(e.target.value)}
                    placeholder="Key dates, timings & venue info"
                    className="w-full min-h-[40px] px-3 py-2 text-xs border border-orange-200 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={registrationNote}
                    onChange={(e) => setRegistrationNote(e.target.value)}
                    placeholder="Entry fee / prize / registration deadline"
                    className="w-full min-h-[40px] px-3 py-2 text-xs border border-orange-200 rounded-lg bg-white"
                  />
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-4 pt-3 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] border-t border-slate-200 bg-slate-50 sm:rounded-b-2xl flex flex-wrap items-center justify-between gap-2 shrink-0">
          {!editingPost ? (
            <p className="text-[11px] text-slate-500">
              {submitting
                ? uploadProgress !== null
                  ? `Uploading media (${uploadProgress}%) & publishing live...`
                  : 'Publishing live...'
                : 'Drafts save automatically · Publishes live immediately.'}
            </p>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || preparingMedia}
              onClick={handleSubmit}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-orange-700 disabled:opacity-50 inline-flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingPost ? 'Save Changes' : submitting ? 'Publishing...' : 'Publish Live'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

      <ImageCropEditModal
        open={Boolean(activeCropFile)}
        file={activeCropFile}
        title={
          cropQueue.length > 1
            ? `Crop & Edit Photo (${cropQueue.length} remaining)`
            : 'Crop & Edit Post Photo'
        }
        defaultAspect="original"
        allowAspectSwitch
        onCancel={() => setCropQueue((prev) => prev.slice(1))}
        onSkipOriginal={(orig) => {
          setCropQueue((prev) => prev.slice(1));
          stagePostImage(orig);
        }}
        onApply={(edited) => {
          setCropQueue((prev) => prev.slice(1));
          stagePostImage(edited);
        }}
      />

      <VideoTrimmerModal
        open={Boolean(pendingTrimVideo)}
        file={pendingTrimVideo}
        maxDurationSeconds={15}
        title="Choose 15s Clip Segment for Post"
        onCancel={() => setPendingTrimVideo(null)}
        onApply={(trimmed, trimmedDur) => {
          setPendingTrimVideo(null);
          stagePostVideo(trimmed, trimmedDur);
        }}
      />
    </>
  );
}

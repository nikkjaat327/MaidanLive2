import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  BadgeCheck,
  Camera,
  ChevronDown,
  ChevronUp,
  Cloud,
  Crosshair,
  Eye,
  EyeOff,
  FileText,
  Film,
  GraduationCap,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Send,
  Tag,
  Trash2,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  communityService,
  type EntityTagOptionsPayload,
  type SocialCaptionMention,
  type SocialEntitySearchResult,
  type SocialMediaItem,
  type SocialMediaTag,
  type SocialPostCategory,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import {
  extractVideoPosterBlob,
  getVideoDurationSeconds,
  normalizeImageFileForUpload,
} from '../../utils/mediaProcessing.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import kabaddiBannerImg from '../../assets/images/player_card_kabaddi_1797860701866.jpg';
import { BrandLogo } from '../common/BrandLogo.tsx';
import { VideoThumbnail } from '../common/VideoThumbnail.tsx';
import { PostCard } from './PostCard.tsx';
import { PostMediaTagEditorModal } from './PostMediaTagEditorModal.tsx';
import { ImageCropEditModal } from './ImageCropEditModal.tsx';
import { VideoTrimmerModal } from './VideoTrimmerModal.tsx';
import { InAppGalleryPicker } from './InAppGalleryPicker.tsx';
import { InAppGalleryPickerModal } from '../mediaPicker/InAppGalleryPickerModal.tsx';
import {
  addFilesToRecentGallery,
  listRecentGalleryMedia,
  type RecentGalleryItem,
} from '../../utils/recentGalleryStorage.ts';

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
  const { isDarkArena } = useCustomerTheme();
  const [step, setStep] = useState<'edit' | 'preview'>('edit');
  const [category, setCategory] = useState<SocialPostCategory>('SPORTS_POST');
  const [sportType, setSportType] = useState('');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [locating, setLocating] = useState(false);
  const [linksExpanded, setLinksExpanded] = useState(true);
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
  const [recentGallery, setRecentGallery] = useState<RecentGalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryPickerMode, setGalleryPickerMode] = useState<'both' | 'image' | 'video' | null>(null);
  const [captionMentions, setCaptionMentions] = useState<SocialCaptionMention[]>([]);
  const [mediaTags, setMediaTags] = useState<SocialMediaTag[]>([]);
  const [showMediaTags, setShowMediaTags] = useState(true);
  const [mediaTagEditorOpen, setMediaTagEditorOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStartIdx, setMentionStartIdx] = useState<number | null>(null);
  const [mentionResults, setMentionResults] = useState<SocialEntitySearchResult[]>([]);
  const [mentionSearching, setMentionSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const captionInputRef = useRef<HTMLTextAreaElement>(null);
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
    setLinksExpanded(true);
    setCropQueue([]);
    setGalleryLoading(true);
    void listRecentGalleryMedia()
      .then((list) => setRecentGallery(list))
      .finally(() => setGalleryLoading(false));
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
      setCaptionMentions(editingPost.captionMentions || []);
      setMediaTags(editingPost.mediaTags || []);
      setShowMediaTags(editingPost.showMediaTags !== false);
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
      setCaptionMentions([]);
      setMediaTags([]);
      setShowMediaTags(true);
    }
    setMediaTagEditorOpen(false);
    setMentionQuery(null);
    setMentionStartIdx(null);
    setMentionResults([]);
    communityService
      .getEntityOptions()
      .then(setOptions)
      .catch(() => {});
  }, [open, editingPost?.id, initialFocus]);

  useEffect(() => {
    if (!open || mentionQuery === null) {
      setMentionResults([]);
      setMentionSearching(false);
      return;
    }
    const q = mentionQuery.trim();
    if (!q) {
      setMentionResults([]);
      setMentionSearching(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setMentionSearching(true);
      try {
        const list = await communityService.searchSocialEntities(q, 'all', 8);
        if (!cancelled) setMentionResults(list);
      } catch {
        if (!cancelled) setMentionResults([]);
      } finally {
        if (!cancelled) setMentionSearching(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, mentionQuery]);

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

  function handleUseCurrentLocation() {
    if (customerUser?.city && !location.trim()) {
      setLocation(customerUser.city);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      if (customerUser?.city) setLocation(customerUser.city);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const city =
              data?.address?.city ||
              data?.address?.town ||
              data?.address?.village ||
              data?.address?.state_district ||
              '';
            const state = data?.address?.state || '';
            const label = [city, state].filter(Boolean).join(', ');
            if (label) {
              setLocation(label);
            } else if (customerUser?.city) {
              setLocation(customerUser.city);
            }
          } else if (customerUser?.city) {
            setLocation(customerUser.city);
          }
        } catch {
          if (customerUser?.city) setLocation(customerUser.city);
        } finally {
          setLocating(false);
        }
      },
      () => {
        if (customerUser?.city) setLocation(customerUser.city);
        setLocating(false);
      },
      { timeout: 6000 }
    );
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

  function remapMediaTagsOnRemove(removedCombinedIndex: number) {
    setMediaTags((prev) =>
      prev
        .filter((t) => t.mediaIndex !== removedCombinedIndex)
        .map((t) =>
          t.mediaIndex > removedCombinedIndex
            ? { ...t, mediaIndex: t.mediaIndex - 1 }
            : t
        )
    );
  }

  function removeExistingMedia(idx: number) {
    setMediaItems((prev) => prev.filter((_, i) => i !== idx));
    remapMediaTagsOnRemove(idx);
  }

  function removePendingMedia(id: string) {
    const pIdx = pendingMediaRef.current.findIndex((m) => m.id === id);
    if (pIdx >= 0) {
      remapMediaTagsOnRemove(mediaItems.length + pIdx);
    }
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

  function detectCaptionMentionToken(value: string, cursorPos: number) {
    const before = value.slice(0, cursorPos);
    const match = /(^|[\s\n])@([^\s@]{1,32})$/.exec(before);
    if (match) {
      const atOffset = before.lastIndexOf('@');
      setMentionStartIdx(atOffset);
      setMentionQuery(match[2]);
    } else {
      setMentionStartIdx(null);
      setMentionQuery(null);
    }
  }

  function handleSelectCaptionMention(item: SocialEntitySearchResult) {
    const tokenText = item.username
      ? `@${item.username}`
      : `@${item.displayName.trim()}`;
    const el = captionInputRef.current;
    const cursorPos = el?.selectionStart ?? caption.length;
    const start = mentionStartIdx !== null ? mentionStartIdx : cursorPos;
    const before = caption.slice(0, start);
    const after = caption.slice(cursorPos);
    const needsSpace = after.length === 0 || !/^[\s.,!?;:]/.test(after);
    const nextCaption = `${before}${tokenText}${needsSpace ? ' ' : ''}${after}`.slice(0, 2200);
    setCaption(nextCaption);
    setCaptionMentions((prev) => {
      const exists = prev.some(
        (m) => m.entityType === item.entityType && m.entityId === item.entityId
      );
      if (exists) return prev;
      return [
        ...prev,
        {
          entityType: item.entityType,
          entityId: item.entityId,
          displayName: item.displayName,
          username: item.username || undefined,
          avatarUrl: item.avatarUrl || undefined,
          isVerified: item.isVerified,
        },
      ];
    });
    setMentionQuery(null);
    setMentionStartIdx(null);
    setMentionResults([]);
    window.requestAnimationFrame(() => {
      const nextCursor = Math.min(nextCaption.length, before.length + tokenText.length + (needsSpace ? 1 : 0));
      el?.focus();
      el?.setSelectionRange(nextCursor, nextCursor);
    });
  }

  async function handleUnifiedGalleryFile(file: File) {
    setError(null);
    const remainingSlots = Math.max(0, 10 - totalMediaCount);
    if (remainingSlots <= 0) {
      setError('Maximum 10 media items allowed per update.');
      return;
    }
    if (file.type.startsWith('video/')) {
      const duration = await getVideoDurationSeconds(file);
      if (duration > 15.2) {
        setPendingTrimVideo(file);
      } else {
        stagePostVideo(file, duration);
      }
      return;
    }
    setCropQueue((prev) => [...prev, file].slice(0, remainingSlots));
  }

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>, expected: 'image' | 'video') {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    void addFilesToRecentGallery(files).then((updated) => setRecentGallery(updated));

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
        setGalleryPickerMode('image');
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
        const videoPosterBlob =
          item.type === 'video'
            ? item.posterBlob || (await extractVideoPosterBlob(item.file).catch(() => null))
            : null;
        const uploaded = await communityService.uploadMedia(
          item.file,
          'post',
          item.durationSeconds,
          (pct) => {
            const overall = Math.round(((i + pct / 100) / pendingMedia.length) * 100);
            setUploadProgress(overall);
          },
          videoPosterBlob
        );
        uploadedItems.push(uploaded);
      }

      if (editingPost) {
        const nextMediaItems = [...mediaItems, ...uploadedItems];
        const validMediaTags = mediaTags.filter(
          (t) => t.mediaIndex >= 0 && t.mediaIndex < nextMediaItems.length
        );
        const updated = await communityService.updatePost(editingPost.id, {
          category,
          sportType,
          caption: caption.trim(),
          location: location.trim(),
          mediaItems: nextMediaItems,
          captionMentions,
          mediaTags: validMediaTags,
          showMediaTags,
          tournamentMeta:
            category === 'TOURNAMENT_ANNOUNCEMENT'
              ? { pamphletTitle, scheduleSummary, registrationNote }
              : undefined,
        });
        clearPendingMediaUrls(pendingMedia);
        setPendingMedia([]);
        onSaved(updated, 'edit');
      } else {
        const validMediaTags = mediaTags.filter(
          (t) => t.mediaIndex >= 0 && t.mediaIndex < uploadedItems.length
        );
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
          captionMentions,
          mediaTags: validMediaTags,
          showMediaTags,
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
    captionMentions,
    mediaTags,
    showMediaTags,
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
  const captionDisplayLimit = caption.length > 500 ? 2200 : 500;

  const modalShellClass = isDarkArena
    ? 'bg-[#0C121D] border-white/12 text-white'
    : 'bg-white border-slate-200/90 text-slate-900';
  const labelClass = isDarkArena ? 'text-slate-100' : 'text-slate-800';
  const mutedLabelClass = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const fieldClass = isDarkArena
    ? 'bg-[#121927] border-slate-600/55 text-slate-100 placeholder:text-slate-400 focus:border-[#FF6B00] focus:ring-[#FF6B00]/30'
    : 'bg-slate-50/80 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FF6B00] focus:ring-[#FF6B00]/20';
  const dropCardClass = isDarkArena
    ? 'bg-[#111826]/90 border-slate-600/60 hover:border-[#FF6B00]/80 hover:bg-[#1A1A26] text-white'
    : 'bg-slate-50/90 border-slate-300 hover:border-[#FF6B00] hover:bg-orange-50/60 text-slate-900';
  const panelBoxClass = isDarkArena
    ? 'bg-[#0F1624] border-slate-700/70'
    : 'bg-slate-50/90 border-slate-200/90';

  return (
    <>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !activeCropFile && !pendingTrimVideo && !submitting) onClose();
        }}
        className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      >
        <div
          className={`w-full sm:max-w-[540px] rounded-t-[26px] sm:rounded-[26px] shadow-2xl border flex flex-col max-h-[92dvh] overflow-hidden ${modalShellClass}`}
        >
          {/* Athletic Hero Header with Kabaddi Silhouette & Orange Swoosh */}
          <div
            className={`relative px-4 sm:px-5 pt-2.5 pb-4 shrink-0 overflow-hidden ${
              isDarkArena
                ? 'bg-gradient-to-br from-[#0F172A] via-[#0C121D] to-[#1A1310]'
                : 'bg-gradient-to-br from-[#0F1B33] via-[#132240] to-[#231610]'
            }`}
          >
            {/* Right-side atmospheric sport silhouette */}
            <img
              src={kabaddiBannerImg}
              alt=""
              aria-hidden="true"
              className="absolute right-0 top-0 bottom-0 w-[68%] h-full object-cover object-right opacity-50 pointer-events-none select-none"
            />
            {/* Smooth left-to-right navy gradient fade */}
            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none ${
                isDarkArena
                  ? 'bg-gradient-to-r from-[#0C121D] via-[#0C121D]/82 to-transparent'
                  : 'bg-gradient-to-r from-[#0F1B33] via-[#0F1B33]/80 to-transparent'
              }`}
            />
            {/* Warm orange glow swoosh at bottom-right */}
            <svg
              viewBox="0 0 360 90"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute right-0 bottom-0 w-[260px] h-[54px] pointer-events-none select-none"
            >
              <path
                d="M20 90 C120 82, 230 56, 360 12 L360 90 Z"
                fill="url(#post-hero-swoosh)"
                opacity="0.88"
              />
              <defs>
                <linearGradient id="post-hero-swoosh" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FF6B00" stopOpacity="0" />
                  <stop offset="55%" stopColor="#FF6B00" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#FF8C24" stopOpacity="0.98" />
                </linearGradient>
              </defs>
            </svg>

            {/* Top drag pill */}
            <div className="relative z-10 flex justify-center mb-2">
              <span className="w-10 h-1 rounded-full bg-white/30" />
            </div>

            {/* Brand bar + Preview + Close */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <BrandLogo variant="white" themeTone="dark" size="xs" />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStep(step === 'edit' ? 'preview' : 'edit')}
                  className="min-h-[34px] px-3 rounded-full border border-[#FF6B00]/65 bg-black/35 hover:bg-black/55 text-xs font-bold text-white inline-flex items-center gap-1.5 backdrop-blur-xs transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#FF8A33]" />
                  <span>{step === 'edit' ? 'Preview' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full inline-flex items-center justify-center text-white/90 hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Title & Subtitle */}
            <div className="relative z-10 mt-3 max-w-[330px]">
              <h2 className="font-display font-extrabold text-white text-[20px] sm:text-[22px] tracking-tight leading-tight">
                {editingPost ? 'Edit Sports Update' : 'Create Sports Update'}
              </h2>
              <p className="text-[12px] sm:text-[12.5px] text-slate-200/85 mt-1 leading-snug">
                Share match highlights, team news, or training updates with your sports community.
              </p>
            </div>
          </div>

          {/* Scrollable Form Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/12 border border-red-500/35 text-xs text-red-600 dark:text-red-300 font-semibold">
                {error}
              </div>
            )}

            {draftRestored && !editingPost && (
              <div
                className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                  isDarkArena
                    ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <span className="font-semibold">Draft restored</span>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="font-bold text-[#FF6B00] hover:underline cursor-pointer"
                >
                  Discard draft
                </button>
              </div>
            )}

            {submitting && uploadProgress !== null && (
              <div
                className={`p-3 rounded-xl border space-y-1.5 ${
                  isDarkArena
                    ? 'bg-orange-500/10 border-orange-500/30'
                    : 'bg-orange-50 border-orange-200'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#FF6B00]">
                  <span>Uploading media...</span>
                  <span className="font-mono tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#FF6B00]/20 overflow-hidden">
                  <div
                    className="h-full bg-[#FF6B00] transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.max(0, uploadProgress))}%` }}
                  />
                </div>
              </div>
            )}

            {step === 'preview' ? (
              <div className="space-y-3">
                <p className={`text-xs font-bold uppercase tracking-wider ${mutedLabelClass}`}>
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
                {/* 2-Column Selects: Post Category | Sport */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div>
                    <label className={`block text-[12px] font-bold mb-1.5 ${labelClass}`}>
                      Post Category <span className="text-[#FF6B00]">*</span>
                    </label>
                    <div className="relative">
                      <FileText className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as SocialPostCategory)}
                        className={`w-full min-h-[42px] pl-9 pr-7 py-2 text-[12.5px] font-semibold border rounded-xl focus:outline-none focus:ring-2 appearance-none cursor-pointer ${fieldClass}`}
                      >
                        {POST_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                    </div>
                  </div>
                  <div>
                    <label className={`block text-[12px] font-bold mb-1.5 ${labelClass}`}>
                      Sport <span className={`font-normal ${mutedLabelClass}`}>(Optional)</span>
                    </label>
                    <div className="relative">
                      <Trophy className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={sportType}
                        onChange={(e) => setSportType(e.target.value)}
                        className={`w-full min-h-[42px] pl-9 pr-7 py-2 text-[12.5px] font-semibold border rounded-xl focus:outline-none focus:ring-2 appearance-none cursor-pointer ${fieldClass}`}
                      >
                        <option value="" className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                          All / General
                        </option>
                        {SPORT_OPTIONS.map((sp) => (
                          <option key={sp} value={sp} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                            {sp}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                    </div>
                  </div>
                </div>

                {/* Caption & Details with @Caption Mentions (Separate from Media Tags) */}
                <div>
                  <label className={`block text-[12px] font-bold mb-1.5 ${labelClass}`}>
                    Caption &amp; Details <span className="text-[#FF6B00]">*</span>
                  </label>
                  <div className="relative">
                    <Pencil className={`w-4 h-4 absolute left-3 top-3.5 pointer-events-none ${mutedLabelClass}`} />
                    <textarea
                      ref={captionInputRef}
                      rows={3}
                      maxLength={2200}
                      value={caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCaption(val);
                        detectCaptionMentionToken(val, e.target.selectionStart ?? val.length);
                      }}
                      onClick={(e) =>
                        detectCaptionMentionToken(
                          e.currentTarget.value,
                          e.currentTarget.selectionStart ?? e.currentTarget.value.length
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Escape' && mentionQuery !== null) {
                          setMentionQuery(null);
                          setMentionResults([]);
                        }
                      }}
                      placeholder="Type @ to mention players, teams, tournaments, academies, or matches..."
                      className={`w-full pl-9 pr-3.5 py-2.5 text-[13px] border rounded-xl focus:outline-none focus:ring-2 resize-none ${fieldClass}`}
                    />
                    {mentionQuery !== null && (mentionSearching || mentionResults.length > 0) && (
                      <div
                        className={`mt-1.5 rounded-xl border shadow-xl overflow-hidden max-h-48 overflow-y-auto divide-y z-30 ${
                          isDarkArena
                            ? 'bg-[#121927] border-white/15 divide-white/10'
                            : 'bg-white border-slate-200 divide-slate-100'
                        }`}
                      >
                        {mentionSearching && mentionResults.length === 0 ? (
                          <div className={`px-3 py-2.5 text-xs flex items-center gap-2 ${mutedLabelClass}`}>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B00]" />
                            <span>Searching mentions...</span>
                          </div>
                        ) : (
                          mentionResults.map((item) => (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => handleSelectCaptionMention(item)}
                              className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer ${
                                isDarkArena ? 'hover:bg-white/5' : 'hover:bg-orange-50/70'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold truncate flex items-center gap-1">
                                  <span className="truncate">{item.displayName}</span>
                                  {item.isVerified && (
                                    <BadgeCheck className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                                  )}
                                </p>
                                <p className={`text-[10.5px] truncate capitalize ${mutedLabelClass}`}>
                                  {item.entityType}
                                  {item.subtitle ? ` · ${item.subtitle}` : ''}
                                </p>
                              </div>
                              <span className="text-[11px] font-bold text-[#FF6B00] shrink-0">
                                @Mention
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className={`text-[10.5px] ${mutedLabelClass}`}>
                      Tip: type <span className="font-bold text-[#FF6B00]">@</span> to link entities inside caption
                    </span>
                    <p className={`text-right text-[11px] font-medium tabular-nums shrink-0 ${mutedLabelClass}`}>
                      {caption.length} / {captionDisplayLimit}
                    </p>
                  </div>
                  {captionMentions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {captionMentions.map((m) => (
                        <span
                          key={`${m.entityType}_${m.entityId}`}
                          className={`inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full border text-[11px] font-bold ${
                            isDarkArena
                              ? 'bg-[#FF6B00]/15 border-[#FF6B00]/40 text-orange-200'
                              : 'bg-orange-50 border-orange-200 text-orange-900'
                          }`}
                        >
                          <span>@{m.username || m.displayName}</span>
                          <span className={`text-[9.5px] uppercase opacity-75`}>{m.entityType}</span>
                          <button
                            type="button"
                            aria-label="Remove mention"
                            onClick={() =>
                              setCaptionMentions((prev) =>
                                prev.filter(
                                  (x) => !(x.entityType === m.entityType && x.entityId === m.entityId)
                                )
                              )
                            }
                            className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-black/15 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Location */}
                <div>
                  <label className={`block text-[12px] font-bold mb-1.5 ${labelClass}`}>
                    Location <span className={`font-normal ${mutedLabelClass}`}>(Optional)</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Stadium, ground, or city"
                      className={`w-full min-h-[42px] pl-9 pr-10 py-2 text-[13px] border rounded-xl focus:outline-none focus:ring-2 ${fieldClass}`}
                    />
                    <button
                      type="button"
                      disabled={locating}
                      onClick={handleUseCurrentLocation}
                      aria-label="Use current location"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#FF6B00] hover:bg-[#FF6B00]/12 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {locating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Crosshair className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* 2-Column Dashed Media Cards */}
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    {Capacitor.isNativePlatform() ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={preparingMedia || submitting}
                          onClick={() => void handleNativeImagePick('CAMERA')}
                          className={`min-h-[60px] px-2 py-2 rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 ${dropCardClass}`}
                        >
                          <Camera className="w-4 h-4 text-[#FF6B00]" />
                          <span className="text-[11px] font-bold">Camera</span>
                        </button>
                        <button
                          type="button"
                          disabled={preparingMedia || submitting}
                          onClick={() => void handleNativeImagePick('PHOTOS')}
                          className={`min-h-[60px] px-2 py-2 rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50 ${dropCardClass}`}
                        >
                          <ImagePlus className="w-4 h-4 text-[#FF6B00]" />
                          <span className="text-[11px] font-bold">Photos</span>
                        </button>
                      </div>
                    ) : (
                      <label
                        className={`min-h-[62px] px-3 py-2.5 rounded-xl border border-dashed flex items-center gap-2.5 cursor-pointer transition-colors ${
                          initialFocus === 'photo'
                            ? 'border-[#FF6B00] bg-[#FF6B00]/10 ring-2 ring-[#FF6B00]/20'
                            : dropCardClass
                        }`}
                      >
                        <span className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 flex items-center justify-center shrink-0">
                          <ImagePlus className="w-5 h-5 text-[#FF6B00]" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[12.5px] font-extrabold leading-tight truncate">
                            Add Photos
                          </span>
                          <span className={`block text-[10.5px] mt-0.5 truncate ${mutedLabelClass}`}>
                            Up to 10 photos
                          </span>
                        </span>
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

                    {Capacitor.isNativePlatform() ? (
                      <button
                        type="button"
                        disabled={preparingMedia || submitting}
                        onClick={() => setGalleryPickerMode('video')}
                        className={`min-h-[62px] px-3 py-2.5 rounded-xl border border-dashed flex items-center gap-2.5 cursor-pointer transition-colors disabled:opacity-50 ${dropCardClass}`}
                      >
                        <span className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 flex items-center justify-center shrink-0">
                          <Film className="w-5 h-5 text-[#FF6B00]" />
                        </span>
                        <span className="min-w-0 text-left">
                          <span className="block text-[12.5px] font-extrabold leading-tight truncate">
                            Add Short Video
                          </span>
                          <span className={`block text-[10.5px] mt-0.5 truncate ${mutedLabelClass}`}>
                            ≤ 15 seconds
                          </span>
                        </span>
                      </button>
                    ) : (
                      <label
                        className={`min-h-[62px] px-3 py-2.5 rounded-xl border border-dashed flex items-center gap-2.5 cursor-pointer transition-colors ${dropCardClass}`}
                      >
                        <span className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 flex items-center justify-center shrink-0">
                          <Film className="w-5 h-5 text-[#FF6B00]" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[12.5px] font-extrabold leading-tight truncate">
                            Add Short Video
                          </span>
                          <span className={`block text-[10.5px] mt-0.5 truncate ${mutedLabelClass}`}>
                            ≤ 15 seconds
                          </span>
                        </span>
                        <input
                          type="file"
                          accept="video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv"
                          disabled={preparingMedia || submitting}
                          onChange={(e) => handleFilesSelected(e, 'video')}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* In-app Instagram-style recent photos & videos gallery */}
                  <div className={`rounded-2xl border pt-2 pb-1 overflow-hidden ${isDarkArena ? 'border-white/10 bg-white/[0.02]' : 'border-slate-200 bg-slate-50/60'}`}>
                    <InAppGalleryPicker
                      isDarkArena={isDarkArena}
                      items={recentGallery}
                      loading={galleryLoading}
                      compact={true}
                      allowMultiple={true}
                      onOpenFullPicker={() => setGalleryPickerMode('both')}
                      onSelectFile={(f) => void handleUnifiedGalleryFile(f)}
                      onAddDeviceFiles={(files) => {
                        void addFilesToRecentGallery(files).then((updated) => setRecentGallery(updated));
                        if (files.length === 1) {
                          void handleUnifiedGalleryFile(files[0]);
                        }
                      }}
                    />
                  </div>

                  {preparingMedia && (
                    <span className={`inline-flex items-center gap-1.5 text-xs ${mutedLabelClass}`}>
                      <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />
                      <span>Preparing photo...</span>
                    </span>
                  )}

                  {(mediaItems.length > 0 || pendingMedia.length > 0) && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                      {mediaItems.map((item, idx) => (
                        <div
                          key={`${item.url}_${idx}`}
                          className={`relative aspect-[4/5] rounded-xl overflow-hidden border ${
                            isDarkArena ? 'bg-slate-900 border-white/15' : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          {item.type === 'video' ? (
                            <VideoThumbnail
                              videoUrl={item.url}
                              thumbnailUrl={item.thumbnailUrl}
                              alt={`Video ${idx + 1}`}
                              maxWidth={360}
                              className="w-full h-full"
                              imgClassName="w-full h-full object-cover"
                              fallbackClassName="bg-slate-900 text-slate-300"
                            />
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
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {pendingMedia.map((item, idx) => (
                        <div
                          key={item.id}
                          className={`relative aspect-[4/5] rounded-xl overflow-hidden border ${
                            isDarkArena ? 'bg-slate-900 border-white/15' : 'bg-slate-100 border-slate-200'
                          }`}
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
                                <Film className="w-6 h-6 text-[#FF6B00]" />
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
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {(mediaItems.length > 0 || pendingMedia.length > 0) && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMediaTagEditorOpen(true)}
                        className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition ${
                          mediaTags.length > 0
                            ? 'bg-[#FF6B00]/12 border-[#FF6B00]/50 text-[#FF6B00]'
                            : isDarkArena
                            ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <Tag className="w-3.5 h-3.5" />
                        <span>
                          {mediaTags.length > 0
                            ? `Manage Media Tags (${mediaTags.length})`
                            : 'Tag Photo / Video'}
                        </span>
                      </button>
                      {mediaTags.length > 0 && !showMediaTags && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500">
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>All hidden</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Collapsible Entity Tagging Card */}
                {!editingPost && options && (
                  <div className={`rounded-2xl border overflow-hidden ${panelBoxClass}`}>
                    <button
                      type="button"
                      onClick={() => setLinksExpanded((v) => !v)}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className={`inline-flex items-center gap-2 text-[12.5px] font-extrabold ${labelClass}`}>
                        <Link2 className="w-4 h-4 text-[#FF6B00]" />
                        <span>Link Tournament / Academy / Team / Player</span>
                      </span>
                      {linksExpanded ? (
                        <ChevronUp className={`w-4 h-4 shrink-0 ${mutedLabelClass}`} />
                      ) : (
                        <ChevronDown className={`w-4 h-4 shrink-0 ${mutedLabelClass}`} />
                      )}
                    </button>

                    {linksExpanded && (
                      <div className="px-3.5 pb-3.5 space-y-2">
                        <div className="relative">
                          <Trophy className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={linkedTournamentId}
                            onChange={(e) => setLinkedTournamentId(e.target.value)}
                            className={`w-full min-h-[40px] pl-9 pr-8 py-1.5 text-[12.5px] font-medium border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`}
                          >
                            <option value="" className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                              Tag Tournament (None)
                            </option>
                            {options.tournaments.map((t) => (
                              <option key={t.id} value={t.id} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                                {t.name} ({t.sportType})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                        </div>

                        <div className="relative">
                          <GraduationCap className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={linkedAcademyId}
                            onChange={(e) => setLinkedAcademyId(e.target.value)}
                            className={`w-full min-h-[40px] pl-9 pr-8 py-1.5 text-[12.5px] font-medium border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`}
                          >
                            <option value="" className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                              Tag Academy (None)
                            </option>
                            {options.academies.map((a) => (
                              <option key={a.id} value={a.id} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                                {a.name} ({a.city})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                        </div>

                        <div className="relative">
                          <Users className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={linkedTeamId}
                            onChange={(e) => setLinkedTeamId(e.target.value)}
                            className={`w-full min-h-[40px] pl-9 pr-8 py-1.5 text-[12.5px] font-medium border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`}
                          >
                            <option value="" className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                              Tag Team (None)
                            </option>
                            {options.teams.map((tm) => (
                              <option key={tm.id} value={tm.id} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                                {tm.name} ({tm.sportType})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                        </div>

                        <div className="relative">
                          <User className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={linkedPlayerId}
                            onChange={(e) => setLinkedPlayerId(e.target.value)}
                            className={`w-full min-h-[40px] pl-9 pr-8 py-1.5 text-[12.5px] font-medium border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`}
                          >
                            <option value="" className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                              Tag Player (None)
                            </option>
                            {options.players.map((pl) => (
                              <option key={pl.id} value={pl.id} className={isDarkArena ? 'bg-[#0F172A] text-white' : ''}>
                                {pl.name} ({pl.sportType})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}`} />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {category === 'TOURNAMENT_ANNOUNCEMENT' && (
                  <div
                    className={`p-3.5 rounded-2xl border space-y-2.5 ${
                      isDarkArena
                        ? 'bg-orange-500/10 border-orange-500/30'
                        : 'bg-orange-50/70 border-orange-200'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#FF6B00] uppercase tracking-wider">
                      Tournament Pamphlet &amp; Schedule Details
                    </p>
                    <input
                      type="text"
                      value={pamphletTitle}
                      onChange={(e) => setPamphletTitle(e.target.value)}
                      placeholder="Pamphlet / Poster Headline (optional)"
                      className={`w-full min-h-[40px] px-3 py-2 text-xs border rounded-xl focus:outline-none focus:ring-2 ${fieldClass}`}
                    />
                    <input
                      type="text"
                      value={scheduleSummary}
                      onChange={(e) => setScheduleSummary(e.target.value)}
                      placeholder="Key dates, timings & venue info"
                      className={`w-full min-h-[40px] px-3 py-2 text-xs border rounded-xl focus:outline-none focus:ring-2 ${fieldClass}`}
                    />
                    <input
                      type="text"
                      value={registrationNote}
                      onChange={(e) => setRegistrationNote(e.target.value)}
                      placeholder="Entry fee / prize / registration deadline"
                      className={`w-full min-h-[40px] px-3 py-2 text-xs border rounded-xl focus:outline-none focus:ring-2 ${fieldClass}`}
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sticky Bottom Bar */}
          <div
            className={`px-4 sm:px-5 pt-2.5 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] space-y-2.5 shrink-0 border-t ${
              isDarkArena ? 'bg-[#0A0F18] border-white/10' : 'bg-white border-slate-200'
            }`}
          >
            {!editingPost && (
              <div
                className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-[11.5px] ${
                  isDarkArena
                    ? 'bg-[#111826] border-white/10 text-slate-300'
                    : 'bg-slate-50 border-slate-200/90 text-slate-600'
                }`}
              >
                <Cloud className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span>
                  {submitting
                    ? uploadProgress !== null
                      ? `Uploading media (${uploadProgress}%) & publishing live...`
                      : 'Publishing live...'
                    : 'Drafts save automatically · Publishes live immediately.'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-12 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className={`col-span-5 min-h-[46px] rounded-2xl border text-[14px] font-bold transition-colors active:scale-[.98] cursor-pointer disabled:opacity-50 ${
                  isDarkArena
                    ? 'border-slate-600/70 bg-transparent hover:bg-white/5 text-white'
                    : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || preparingMedia}
                onClick={handleSubmit}
                className="col-span-7 min-h-[46px] rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#F45A00] hover:brightness-105 text-white text-[14px] font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(255,107,0,0.35)] active:scale-[.98] transition-all cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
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
            ? `Edit Photo (${cropQueue.length} left)`
            : 'Edit Photo'
        }
        defaultAspect="4:5"
        allowedAspects={['original', '1:1', '4:5', '3:4', '1.91:1', '9:16']}
        autoSelectClosestAspect
        allowAspectSwitch
        onCancel={() => setCropQueue((prev) => prev.slice(1))}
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

      <InAppGalleryPickerModal
        open={Boolean(galleryPickerMode)}
        mode={galleryPickerMode || 'both'}
        multiple={galleryPickerMode !== 'video'}
        maxSelection={Math.max(1, 10 - totalMediaCount)}
        maxVideoDurationSec={15}
        title={
          galleryPickerMode === 'video'
            ? 'Select Short Video'
            : galleryPickerMode === 'image'
              ? 'Select Photos'
              : 'Select Media'
        }
        onClose={() => setGalleryPickerMode(null)}
        onConfirm={(files) => {
          if (!files.length) return;
          void addFilesToRecentGallery(files).then((updated) => setRecentGallery(updated));
          setError(null);
          const remainingSlots = Math.max(0, 10 - totalMediaCount);
          if (remainingSlots <= 0) {
            setError('Maximum 10 media items allowed per update.');
            return;
          }
          const videos = files.filter((f) => f.type.startsWith('video/'));
          const images = files.filter((f) => !f.type.startsWith('video/'));
          if (images.length > 0) {
            setCropQueue((prev) => [...prev, ...images].slice(0, remainingSlots));
          }
          if (videos.length > 0) {
            const firstVideo = videos[0];
            void getVideoDurationSeconds(firstVideo).then((duration) => {
              if (duration > 15.2) {
                setPendingTrimVideo(firstVideo);
              } else {
                stagePostVideo(firstVideo, duration);
              }
            });
          }
        }}
      />
      <PostMediaTagEditorModal
        open={mediaTagEditorOpen}
        slides={[
          ...mediaItems
            .filter((m): m is SocialMediaItem & { type: 'image' | 'video' } => m.type === 'image' || m.type === 'video')
            .map((m, idx) => ({
              id: `existing_${idx}_${m.url}`,
              type: m.type,
              previewUrl: resolveApiMediaUrl(m.url),
              posterUrl: m.thumbnailUrl ? resolveApiMediaUrl(m.thumbnailUrl) : undefined,
            })),
          ...pendingMedia.map((m) => ({
            id: m.id,
            type: m.type,
            previewUrl: m.previewUrl,
            posterUrl: m.posterUrl,
          })),
        ]}
        mediaTags={mediaTags}
        showMediaTags={showMediaTags}
        isDarkArena={isDarkArena}
        onClose={() => setMediaTagEditorOpen(false)}
        onChangeTags={setMediaTags}
        onChangeShowMediaTags={setShowMediaTags}
      />
    </>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  AtSign,
  BadgeCheck,
  Bookmark,
  Camera,
  Check,
  Download,
  Eye,
  EyeOff,
  Film,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  Mic,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Settings,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  communityService,
  type FollowUserItem,
  type HuddleItem,
} from '../../services/community/communityService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { extractApiError, customerApi, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { enqueueFailedUpload } from '../../utils/uploadRetryQueue.ts';
import { scrollTabIntoSmartView } from '../../utils/smartTabScroll.ts';
import { computeReshareLayerLayout } from '../../utils/huddleReshareLayout.ts';
import {
  extractVideoPosterBlob,
  getVideoDurationSeconds,
  normalizeImageFileForUpload,
} from '../../utils/mediaProcessing.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import { VideoTrimmerModal } from './VideoTrimmerModal.tsx';
import { StorySettingsModal } from './StorySettingsModal.tsx';
import {
  DEFAULT_STORY_ADJUST,
  FONT_STYLE_OPTIONS,
  MEDIA_SHAPE_CYCLE,
  MEDIA_SHAPE_LABELS,
  STORY_ADJUST_ITEMS,
  STORY_EFFECT_PRESETS,
  STORY_FILTER_PRESETS,
  buildStoryCssFilter,
  type StoryAdjustKey,
  type StoryAdjustValues,
  type StoryFontStyle,
  type StoryLayerItem,
  type StoryMediaLayer,
  type StoryMediaShape,
  type StoryStickerLayer,
  type StoryTextAlign,
  type StoryTextBgStyle,
  ENTITY_STYLE_VARIANTS,
  type EntityMentionStyleVariant,
  type StoryTextLayer,
} from './huddleEditor/types.ts';
import { StoryTextEditOverlay } from './huddleEditor/StoryTextEditOverlay.tsx';
import { StoryStickerDrawer } from './huddleEditor/StoryStickerDrawer.tsx';
import {
  StoryStickerCardView,
  drawStickerOnCanvas,
} from './huddleEditor/StoryStickerCardView.tsx';
import { UniversalMentionModal } from './huddleEditor/UniversalMentionModal.tsx';
import { LiveScorePickerModal } from './huddleEditor/LiveScorePickerModal.tsx';
import { PlayerStatsPickerModal } from './huddleEditor/PlayerStatsPickerModal.tsx';
import { AcademySpotlightPickerModal } from './huddleEditor/AcademySpotlightPickerModal.tsx';
import {
  SportsEcosystemHubModal,
  type EcosystemHubTab,
} from './huddleEditor/SportsEcosystemHubModal.tsx';
import type { HuddleMentionSearchResult } from '../../services/community/communityService.ts';
import {
  buildDraftThumbnail,
  deleteHuddleDraft,
  listHuddleDrafts,
  saveHuddleDraft,
  type SavedHuddleDraft,
  type SavedHuddleDraftLayer,
} from './huddleEditor/draftStorage.ts';
import {
  getMediaShapeCss,
  traceMediaShapePath,
} from './huddleEditor/mediaShapeUtils.ts';
import { InAppGalleryPicker } from './InAppGalleryPicker.tsx';
import { InAppGalleryPickerModal } from '../mediaPicker/InAppGalleryPickerModal.tsx';
import {
  addFilesToRecentGallery,
  listRecentGalleryMedia,
  type RecentGalleryItem,
} from '../../utils/recentGalleryStorage.ts';

export interface HuddleReshareSource {
  huddleId: string;
  postId?: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
  aspectRatio?: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType?: string;
  creatorUserId: string;
  creatorName: string;
  creatorUsername: string;
  creatorAvatarUrl?: string;
}

interface CreateHuddleModalProps {
  open: boolean;
  initialMode?: 'pick' | 'text';
  reshareSource?: HuddleReshareSource | null;
  onClose: () => void;
  onCreated: (huddle: HuddleItem) => void;
}

interface MentionCandidate {
  key: string;
  id: string;
  kind: 'user' | 'player';
  name: string;
  username?: string;
  playerId?: string | null;
  avatarUrl?: string;
  subtitle?: string;
  isVerified?: boolean;
  source: 'following' | 'follower' | 'all';
}

interface BaseTransform {
  scale: number;
  panX: number; // % of stage width
  panY: number; // % of stage height
  rotation: number; // degrees
}

interface EditorSnapshot {
  baseTransform: BaseTransform;
  filterKey: string;
  effectKey: string;
  adjust: StoryAdjustValues;
  layers: StoryLayerItem[];
}

const DEFAULT_BASE_TRANSFORM: BaseTransform = {
  scale: 1,
  panX: 0,
  panY: 0,
  rotation: 0,
};

const TEXT_BG_STYLES = [
  { id: 'ember', label: 'Maidan Ember', className: 'bg-gradient-to-br from-[#EA580C] via-orange-600 to-amber-500' },
  { id: 'navy', label: 'Floodlight Navy', className: 'bg-gradient-to-br from-slate-950 via-slate-900 to-sky-900' },
  { id: 'turf', label: 'Turf Emerald', className: 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500' },
  { id: 'plum', label: 'Arena Dusk', className: 'bg-gradient-to-br from-rose-700 via-fuchsia-800 to-slate-900' },
];

const RULER_TICKS = Array.from({ length: 33 }, (_, i) => i);
const RECENT_STICKERS_KEY = 'maidanlive_huddle_recent_stickers_v1';
const LAST_MENTIONS_KEY = 'maidanlive_huddle_last_mentions_v1';

// Soft translucent black glass-drop button styling (subtle dark tint, stays clearly transparent)
const DROPLET_BTN =
  'w-11 h-11 rounded-full bg-black/32 hover:bg-black/48 active:scale-95 backdrop-blur-xl border border-white/22 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_8px_22px_rgba(0,0,0,0.3)] text-white flex items-center justify-center transition-all cursor-pointer disabled:opacity-45';
const DROPLET_BTN_ACTIVE =
  'w-11 h-11 rounded-full bg-[#FF6B00]/42 hover:bg-[#FF6B00]/55 active:scale-95 backdrop-blur-xl border border-[#FF8C33] shadow-[inset_0_1px_2px_rgba(255,255,255,0.35),0_0_20px_rgba(255,107,0,0.48)] text-white flex items-center justify-center transition-all cursor-pointer';
const DROPLET_SM =
  'w-9 h-9 rounded-full bg-black/32 hover:bg-black/48 active:scale-95 backdrop-blur-xl border border-white/22 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_6px_16px_rgba(0,0,0,0.28)] text-white flex items-center justify-center transition-all cursor-pointer disabled:opacity-40';

function followUserToCandidate(
  u: FollowUserItem,
  source: 'following' | 'follower' | 'all'
): MentionCandidate {
  return {
    key: `user:${u.id}`,
    id: u.id,
    kind: 'user',
    name: u.name || u.username || 'Player',
    username: u.username || '',
    avatarUrl: u.avatarUrl || '',
    subtitle: [u.username ? `@${u.username}` : '', u.favoriteSport || '', u.city || '']
      .filter(Boolean)
      .join(' · '),
    source,
  };
}

function matchesQuery(item: MentionCandidate, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase().replace(/^@/, '');
  if (!q) return true;
  return (
    item.name.toLowerCase().includes(q) ||
    (item.username || '').toLowerCase().includes(q) ||
    (item.playerId || '').toLowerCase().includes(q) ||
    (item.subtitle || '').toLowerCase().includes(q)
  );
}

function loadRecentStickers(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STICKERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 10) : [];
  } catch {
    return [];
  }
}

function saveRecentSticker(label: string) {
  try {
    const prev = loadRecentStickers().filter((x) => x !== label);
    window.localStorage.setItem(RECENT_STICKERS_KEY, JSON.stringify([label, ...prev].slice(0, 10)));
  } catch {
    // ignore storage errors
  }
}

function loadLastMentioned(): MentionCandidate[] {
  try {
    const raw = window.localStorage.getItem(LAST_MENTIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string')
      .slice(0, 15);
  } catch {
    return [];
  }
}

function saveLastMentioned(list: MentionCandidate[]) {
  try {
    window.localStorage.setItem(LAST_MENTIONS_KEY, JSON.stringify(list.slice(0, 15)));
  } catch {
    // ignore storage errors
  }
}

export function CreateHuddleModal({
  open,
  initialMode = 'pick',
  reshareSource = null,
  onClose,
  onCreated,
}: CreateHuddleModalProps) {
  const { customerUser } = useAuth();
  const { isDarkArena } = useCustomerTheme();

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

  // Base media freeform gesture transform (no forced crop!)
  const [baseTransform, setBaseTransform] = useState<BaseTransform>(DEFAULT_BASE_TRANSFORM);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 390, height: 680 });

  // Filters, Adjust, Effects
  const [filterKey, setFilterKey] = useState<string>('normal');
  const [effectKey, setEffectKey] = useState<string>('none');
  const [adjustKey, setAdjustKey] = useState<StoryAdjustKey>('brightness');
  const [adjust, setAdjust] = useState<StoryAdjustValues>(DEFAULT_STORY_ADJUST);
  const [isAdjustDragging, setIsAdjustDragging] = useState(false);
  const [filterToast, setFilterToast] = useState<string | null>(null);

  // Active sheet / mode
  const [activeSheet, setActiveSheet] = useState<'none' | 'adjust' | 'effects' | 'stickers'>('none');
  const [textEditOpen, setTextEditOpen] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [textDraftValue, setTextDraftValue] = useState('');
  const [textDraftColor, setTextDraftColor] = useState('#FFFFFF');
  const [textDraftFont, setTextDraftFont] = useState<StoryFontStyle>('classic');
  const [textDraftBg, setTextDraftBg] = useState<StoryTextBgStyle>('none');
  const [textDraftAlign, setTextDraftAlign] = useState<StoryTextAlign>('center');
  const [textTapPos, setTextTapPos] = useState<{ x: number; y: number }>({ x: 50, y: 46 });

  // Independent movable/resizable/rotatable layers (text, stickers, added photos/videos)
  const [layers, setLayers] = useState<StoryLayerItem[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [recentStickers, setRecentStickers] = useState<string[]>([]);

  // Smart alignment guides & trash target
  const [guides, setGuides] = useState<{
    active: boolean;
    xCenter: boolean;
    yCenter: boolean;
    leftEdge: boolean;
    rightEdge: boolean;
    topEdge: boolean;
    bottomEdge: boolean;
    overTrash: boolean;
  }>({
    active: false,
    xCenter: false,
    yCenter: false,
    leftEdge: false,
    rightEdge: false,
    topEdge: false,
    bottomEdge: false,
    overTrash: false,
  });

  // Undo / Redo snapshot history
  const [historyPast, setHistoryPast] = useState<EditorSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<EditorSnapshot[]>([]);

  // Saved Drafts & In-App Recent Gallery (IndexedDB)
  const [savedDrafts, setSavedDrafts] = useState<SavedHuddleDraft[]>([]);
  const [draftsViewOpen, setDraftsViewOpen] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [recentGallery, setRecentGallery] = useState<RecentGalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);

  // Mention search state
  const [mentionPromptOpen, setMentionPromptOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [lastMentionedUsers, setLastMentionedUsers] = useState<MentionCandidate[]>([]);
  const [followingList, setFollowingList] = useState<MentionCandidate[]>([]);
  const [followersList, setFollowersList] = useState<MentionCandidate[]>([]);
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [globalResults, setGlobalResults] = useState<MentionCandidate[]>([]);
  const [mentionLoadingSocial, setMentionLoadingSocial] = useState(false);
  const [mentionSearching, setMentionSearching] = useState(false);
  const [mentionedUsers, setMentionedUsers] = useState<MentionCandidate[]>([]);
  const [mentionedListOpen, setMentionedListOpen] = useState(false);
  const [hideMentionsForOthers, setHideMentionsForOthers] = useState(false);

  // Advanced Sports Huddle Ecosystem modal states
  const [liveScorePickerOpen, setLiveScorePickerOpen] = useState(false);
  const [playerStatsPickerOpen, setPlayerStatsPickerOpen] = useState(false);
  const [academySpotlightOpen, setAcademySpotlightOpen] = useState(false);
  const [ecosystemHubOpen, setEcosystemHubOpen] = useState(false);
  const [ecosystemHubTab, setEcosystemHubTab] = useState<EcosystemHubTab>('replay');

  // Toasts & auxiliary dialogs
  const [musicToast, setMusicToast] = useState(false);
  const [mentionToast, setMentionToast] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [shapeToast, setShapeToast] = useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storySettingsOpen, setStorySettingsOpen] = useState(false);

  // Video audio mute/unmute + user custom audio/voiceover (independent of Music button)
  const [muteOriginalAudio, setMuteOriginalAudio] = useState(false);
  const [customAudioFile, setCustomAudioFile] = useState<File | null>(null);
  const [customAudioPreviewUrl, setCustomAudioPreviewUrl] = useState('');
  const [customAudioDuration, setCustomAudioDuration] = useState<number>(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordElapsedSec, setRecordElapsedSec] = useState(0);
  const [isPreviewingAudio, setIsPreviewingAudio] = useState(false);
  const [audioControlsOpen, setAudioControlsOpen] = useState(false);
  const audioRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const audioRecordStartRef = useRef<number>(0);
  const audioRecordTimerRef = useRef<number | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const customAudioInputRef = useRef<HTMLInputElement | null>(null);
  const customAudioPreviewUrlRef = useRef('');
  customAudioPreviewUrlRef.current = customAudioPreviewUrl;

  // Story metadata
  const [caption, setCaption] = useState('');
  const [cardText, setCardText] = useState('');
  const [bgStyle, setBgStyle] = useState('ember');
  const [sportType, setSportType] = useState('');
  const [privacy, setPrivacy] = useState<'public' | 'followers' | 'team_only' | 'close_friends' | 'custom'>('public');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [teamId, setTeamId] = useState('');
  const [myTeams, setMyTeams] = useState<Array<{ id: string; name: string }>>([]);

  const [pendingTrimFile, setPendingTrimFile] = useState<File | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingLocal, setSavingLocal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewUrlRef = useRef('');
  previewUrlRef.current = pendingPreviewUrl;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const baseMediaWrapRef = useRef<HTMLDivElement | null>(null);
  const baseTransformRef = useRef<BaseTransform>(DEFAULT_BASE_TRANSFORM);
  const baseRafRef = useRef<number | null>(null);
  const wheelCommitRef = useRef<number | null>(null);
  const layerNodeMapRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const layerRafRef = useRef<number | null>(null);
  const layerLiveRef = useRef<{
    id: string;
    x: number;
    y: number;
    scale: number;
    rotation: number;
  } | null>(null);
  const addMediaInputRef = useRef<HTMLInputElement | null>(null);
  const addedMediaUrlsRef = useRef<string[]>([]);

  const musicTimerRef = useRef<number | null>(null);
  const mentionTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const filterTimerRef = useRef<number | null>(null);
  const shapeTimerRef = useRef<number | null>(null);
  const overTrashRef = useRef(false);
  const socialLoadedRef = useRef(false);

  // Base canvas multi-touch + swipe-filter / swipe-up drawer refs
  // (1 finger = swipe filter / swipe-up drawer ONLY; 2 fingers = pan + pinch zoom/shrink + rotate @ 120fps)
  const stagePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const stageGestureRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
  } | null>(null);
  const stagePinchRef = useRef<{
    startDist: number;
    startAngle: number;
    startMidX: number;
    startMidY: number;
    startScale: number;
    startRot: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  // Layer drag + pinch-rotate + tap-to-shape refs
  const layerPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const layerDragRef = useRef<{
    id: string;
    kind: StoryLayerItem['kind'];
    startX: number;
    startY: number;
    startTime: number;
    origX: number;
    origY: number;
    scale: number;
    rotation: number;
    moved: boolean;
    pushedHistory: boolean;
  } | null>(null);
  const layerPinchRef = useRef<{
    id: string;
    startDist: number;
    startAngle: number;
    startScale: number;
    startRot: number;
    x: number;
    y: number;
  } | null>(null);

  const revokePreview = (url?: string) => {
    const target = url ?? previewUrlRef.current;
    if (target && target.startsWith('blob:')) {
      URL.revokeObjectURL(target);
    }
  };

  const revokeAddedMediaUrls = () => {
    for (const u of addedMediaUrlsRef.current) {
      if (u.startsWith('blob:')) URL.revokeObjectURL(u);
    }
    addedMediaUrlsRef.current = [];
  };

  useEffect(() => {
    return () => {
      revokePreview();
      revokeAddedMediaUrls();
      if (musicTimerRef.current) window.clearTimeout(musicTimerRef.current);
      if (mentionTimerRef.current) window.clearTimeout(mentionTimerRef.current);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (filterTimerRef.current) window.clearTimeout(filterTimerRef.current);
      if (shapeTimerRef.current) window.clearTimeout(shapeTimerRef.current);
      if (wheelCommitRef.current) window.clearTimeout(wheelCommitRef.current);
      if (audioRecordTimerRef.current) window.clearInterval(audioRecordTimerRef.current);
      if (audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
        try {
          audioRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((t) => t.stop());
        audioStreamRef.current = null;
      }
      if (audioPreviewRef.current) {
        try {
          audioPreviewRef.current.pause();
        } catch {
          // ignore
        }
      }
      if (customAudioPreviewUrlRef.current && customAudioPreviewUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(customAudioPreviewUrlRef.current);
      }
      if (baseRafRef.current) cancelAnimationFrame(baseRafRef.current);
      if (layerRafRef.current) cancelAnimationFrame(layerRafRef.current);
    };
  }, []);

  // Keep ref in sync whenever React state commits a baseTransform change
  useEffect(() => {
    baseTransformRef.current = baseTransform;
  }, [baseTransform]);

  function scheduleBaseDomTransform() {
    if (baseRafRef.current !== null) return;
    baseRafRef.current = requestAnimationFrame(() => {
      baseRafRef.current = null;
      const el = baseMediaWrapRef.current;
      if (!el) return;
      const t = baseTransformRef.current;
      el.style.transform = `translate3d(${t.panX}%, ${t.panY}%, 0) scale(${t.scale}) rotate(${t.rotation}deg)`;
    });
  }

  function scheduleLayerDomTransform() {
    if (layerRafRef.current !== null) return;
    layerRafRef.current = requestAnimationFrame(() => {
      layerRafRef.current = null;
      const live = layerLiveRef.current;
      if (!live) return;
      const el = layerNodeMapRef.current.get(live.id);
      if (!el) return;
      el.style.left = `${live.x}%`;
      el.style.top = `${live.y}%`;
      el.style.transform = `translate3d(-50%, -50%, 0) scale(${live.scale}) rotate(${live.rotation}deg)`;
    });
  }

  const currentSnapshot = (): EditorSnapshot => ({
    baseTransform: { ...baseTransform },
    filterKey,
    effectKey,
    adjust: { ...adjust },
    layers: layers.map((l) => ({ ...l })),
  });

  const pushHistory = () => {
    const snap = currentSnapshot();
    setHistoryPast((prev) => [...prev.slice(-24), snap]);
    setHistoryFuture([]);
  };

  const handleUndo = () => {
    setHistoryPast((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setHistoryFuture((f) => [currentSnapshot(), ...f.slice(0, 24)]);
      setBaseTransform(last.baseTransform);
      setFilterKey(last.filterKey);
      setEffectKey(last.effectKey);
      setAdjust(last.adjust);
      setLayers(last.layers);
      setSelectedLayerId(null);
      return prev.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setHistoryFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setHistoryPast((p) => [...p.slice(-24), currentSnapshot()]);
      setBaseTransform(next.baseTransform);
      setFilterKey(next.filterKey);
      setEffectKey(next.effectKey);
      setAdjust(next.adjust);
      setLayers(next.layers);
      setSelectedLayerId(null);
      return prev.slice(1);
    });
  };

  const handleResetEdits = () => {
    pushHistory();
    setBaseTransform(DEFAULT_BASE_TRANSFORM);
    setFilterKey('normal');
    setEffectKey('none');
    setAdjust(DEFAULT_STORY_ADJUST);
    setLayers([]);
    setSelectedLayerId(null);
  };

  // Init / Reset on open
  useEffect(() => {
    if (!open) {
      revokePreview();
      revokeAddedMediaUrls();
      setPendingFile(null);
      setPendingPreviewUrl('');
      setPendingPosterBlob(null);
      return;
    }
    revokePreview();
    revokeAddedMediaUrls();
    setRecentStickers(loadRecentStickers());
    setLastMentionedUsers(loadLastMentioned());
    setDraftsViewOpen(false);
    void listHuddleDrafts().then((list) => setSavedDrafts(list));
    setGalleryLoading(true);
    void listRecentGalleryMedia()
      .then((list) => setRecentGallery(list))
      .finally(() => setGalleryLoading(false));

    if (reshareSource) {
      setPhase('compose');
      setMode(reshareSource.mediaType);
      setPendingFile(null);
      setPendingPreviewUrl(
        reshareSource.mediaType === 'text' ? '' : resolveApiMediaUrl(reshareSource.mediaUrl)
      );
      setPendingPosterBlob(null);
      setDurationSeconds(reshareSource.durationSeconds ?? null);
      setMediaDimensions({
        width: reshareSource.mediaWidth ?? null,
        height: reshareSource.mediaHeight ?? null,
      });
      setCardText(reshareSource.textCard?.text || '');
      setBgStyle(reshareSource.textCard?.bgStyle || 'ember');
      setSportType(reshareSource.sportType || customerUser?.favoriteSport || '');
    } else {
      setPhase(initialMode === 'text' ? 'compose' : 'pick');
      setMode(initialMode === 'text' ? 'text' : 'image');
      setPendingFile(null);
      setPendingPreviewUrl('');
      setPendingPosterBlob(null);
      setDurationSeconds(null);
      setMediaDimensions({ width: null, height: null });
      setCardText('');
      setBgStyle('ember');
      setSportType(customerUser?.favoriteSport || '');
    }
    baseTransformRef.current = DEFAULT_BASE_TRANSFORM;
    setBaseTransform(DEFAULT_BASE_TRANSFORM);
    setFilterKey('normal');
    setEffectKey('none');
    setAdjustKey('brightness');
    setAdjust(DEFAULT_STORY_ADJUST);
    setActiveSheet('none');
    setTextEditOpen(false);
    setEditingTextId(null);
    setLayers([]);
    setSelectedLayerId(null);
    setHistoryPast([]);
    setHistoryFuture([]);
    setMentionPromptOpen(false);
    setMentionQuery('');
    setGlobalResults([]);
    setMentionedUsers([]);
    setMentionedListOpen(false);
    setHideMentionsForOthers(false);
    setMusicToast(false);
    setMentionToast(null);
    setSaveToast(null);
    setShapeToast(null);
    setFilterToast(null);
    setDiscardConfirmOpen(false);
    setSettingsOpen(false);
    setCaption('');
    setPrivacy('public');
    setTeamId('');
    setPendingTrimFile(null);
    setMuteOriginalAudio(false);
    cleanupCustomAudio(true);
    setUploadProgress(null);
    setError(null);
    socialLoadedRef.current = false;

    customerApi
      .get('/teams/my')
      .then(({ data }) => {
        if (Array.isArray(data?.teams)) {
          setMyTeams(data.teams.map((t: any) => ({ id: String(t.id || t._id), name: t.name })));
        }
      })
      .catch(() => {});
  }, [
    open,
    initialMode,
    reshareSource?.huddleId,
    reshareSource?.postId,
    reshareSource?.mediaUrl,
    customerUser?.favoriteSport,
  ]);

  // Track stage size for exact WYSIWYG layout & reshare attribution
  useEffect(() => {
    if (!open || phase !== 'compose') return;
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setStageSize({ width: r.width, height: r.height });
      }
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [open, phase]);

  // Set overlay lock attr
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

  // Load Following & Followers for @ Mention search
  useEffect(() => {
    if (!mentionPromptOpen || !customerUser?.id || socialLoadedRef.current) return;
    socialLoadedRef.current = true;
    setMentionLoadingSocial(true);
    Promise.all([
      communityService.listFollowing(customerUser.id, true).catch(() => [] as FollowUserItem[]),
      communityService.listFollowers(customerUser.id, true).catch(() => [] as FollowUserItem[]),
    ])
      .then(([following, followers]) => {
        const mappedFollowing = following.map((u) => followUserToCandidate(u, 'following'));
        const followingIds = new Set(mappedFollowing.map((x) => x.id));
        const followerIdSet = new Set(followers.map((u) => u.id));
        const mutualIds = new Set<string>();
        following.forEach((u) => {
          if (u.isMutual || u.followsMe || followerIdSet.has(u.id)) {
            mutualIds.add(u.id);
          }
        });
        followers.forEach((u) => {
          if (u.isMutual || u.isFollowedByMe || followingIds.has(u.id)) {
            mutualIds.add(u.id);
          }
        });
        const mappedFollowers = followers
          .filter((u) => !followingIds.has(u.id))
          .map((u) => followUserToCandidate(u, 'follower'));
        setFollowingList(mappedFollowing);
        setFollowersList(mappedFollowers);
        setFriendIds(mutualIds);
      })
      .finally(() => setMentionLoadingSocial(false));
  }, [mentionPromptOpen, customerUser?.id]);

  // Global mention search debounced
  useEffect(() => {
    if (!mentionPromptOpen) return;
    const q = mentionQuery.trim().replace(/^@/, '');
    if (q.length < 1) {
      setGlobalResults([]);
      setMentionSearching(false);
      return;
    }
    let cancelled = false;
    setMentionSearching(true);
    const timer = window.setTimeout(() => {
      communityService
        .discover({ q, type: 'all' }, Boolean(customerUser))
        .then((res) => {
          if (cancelled) return;
          const mappedUsers: MentionCandidate[] = (res.users || []).map((u) =>
            followUserToCandidate(u, 'all')
          );
          const mappedPlayers: MentionCandidate[] = (res.players || []).map((p) => ({
            key: `player:${p.id}`,
            id: p.id,
            kind: 'player',
            name: p.name,
            playerId: p.uniquePlayerId || null,
            avatarUrl: p.avatarUrl || '',
            subtitle: [
              p.uniquePlayerId ? `ID: ${p.uniquePlayerId}` : '',
              ...(p.sports || []).slice(0, 1),
              p.city || '',
            ]
              .filter(Boolean)
              .join(' · '),
            isVerified: Boolean(p.isVerified),
            source: 'all',
          }));
          setGlobalResults([...mappedUsers, ...mappedPlayers]);
        })
        .catch(() => {
          if (!cancelled) setGlobalResults([]);
        })
        .finally(() => {
          if (!cancelled) setMentionSearching(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mentionPromptOpen, mentionQuery, customerUser]);

  const activeFilter = useMemo(
    () => STORY_FILTER_PRESETS.find((f) => f.key === filterKey) || STORY_FILTER_PRESETS[0],
    [filterKey]
  );
  const activeEffect = useMemo(
    () => STORY_EFFECT_PRESETS.find((ef) => ef.key === effectKey) || STORY_EFFECT_PRESETS[0],
    [effectKey]
  );
  const activeAdjustMeta = useMemo(
    () => STORY_ADJUST_ITEMS.find((a) => a.key === adjustKey) || STORY_ADJUST_ITEMS[0],
    [adjustKey]
  );
  const combinedCssFilter = useMemo(
    () => buildStoryCssFilter(activeFilter, activeEffect, adjust),
    [activeFilter, activeEffect, adjust]
  );

  const mentionSections = useMemo(() => {
    const shownKeys = new Set<string>();
    const selfId = customerUser?.id || '';
    const hasSearch = mentionQuery.trim().length > 0;

    if (!hasSearch) {
      // No search: show ONLY Last Mentioned first, then Friends (mutual); empty if neither exists
      const lastMentioned = lastMentionedUsers.filter((item) => {
        if (item.kind === 'user' && item.id === selfId) return false;
        if (shownKeys.has(item.key)) return false;
        shownKeys.add(item.key);
        return true;
      });
      const allKnownFriends = [...followingList, ...followersList].filter(
        (item) => item.id !== selfId && friendIds.has(item.id)
      );
      const friends = allKnownFriends.filter((item) => {
        if (shownKeys.has(item.key)) return false;
        shownKeys.add(item.key);
        return true;
      });
      return { lastMentioned, friends, following: [] as MentionCandidate[], followers: [] as MentionCandidate[], everyone: [] as MentionCandidate[] };
    }

    const following = followingList.filter((item) => {
      if (item.id === selfId || !matchesQuery(item, mentionQuery)) return false;
      shownKeys.add(item.key);
      return true;
    });
    const followers = followersList.filter((item) => {
      if (item.id === selfId || shownKeys.has(item.key) || !matchesQuery(item, mentionQuery))
        return false;
      shownKeys.add(item.key);
      return true;
    });
    const everyone = globalResults.filter((item) => {
      if (item.kind === 'user' && item.id === selfId) return false;
      if (shownKeys.has(item.key)) return false;
      shownKeys.add(item.key);
      return true;
    });
    return { lastMentioned: [] as MentionCandidate[], friends: [] as MentionCandidate[], following, followers, everyone };
  }, [lastMentionedUsers, followingList, followersList, friendIds, globalResults, mentionQuery, customerUser?.id]);

  const sortedLayers = useMemo(
    () => [...layers].sort((a, b) => a.zIndex - b.zIndex),
    [layers]
  );
  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) || null,
    [layers, selectedLayerId]
  );

  const hasAnyEdits =
    baseTransform.scale !== 1 ||
    baseTransform.panX !== 0 ||
    baseTransform.panY !== 0 ||
    baseTransform.rotation !== 0 ||
    filterKey !== 'normal' ||
    effectKey !== 'none' ||
    Object.values(adjust).some((v) => v !== 0) ||
    layers.length > 0;

  if (!open || typeof document === 'undefined') return null;

  function showFilterBadge(label: string) {
    setFilterToast(label);
    if (filterTimerRef.current) window.clearTimeout(filterTimerRef.current);
    filterTimerRef.current = window.setTimeout(() => setFilterToast(null), 1300);
  }

  function cycleFilter(dir: 1 | -1) {
    const idx = STORY_FILTER_PRESETS.findIndex((f) => f.key === filterKey);
    const nextIdx = (idx + dir + STORY_FILTER_PRESETS.length) % STORY_FILTER_PRESETS.length;
    pushHistory();
    const next = STORY_FILTER_PRESETS[nextIdx];
    setFilterKey(next.key);
    showFilterBadge(next.label);
  }

  function cleanupCustomAudio(closePanel = false) {
    if (audioRecordTimerRef.current) {
      window.clearInterval(audioRecordTimerRef.current);
      audioRecordTimerRef.current = null;
    }
    if (audioPreviewRef.current) {
      try {
        audioPreviewRef.current.pause();
        audioPreviewRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    setIsPreviewingAudio(false);
    if (audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
      try {
        audioRecorderRef.current.onstop = null;
        audioRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    audioRecorderRef.current = null;
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    if (customAudioPreviewUrlRef.current && customAudioPreviewUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(customAudioPreviewUrlRef.current);
    }
    setCustomAudioPreviewUrl('');
    setCustomAudioFile(null);
    setCustomAudioDuration(0);
    setIsRecordingAudio(false);
    setRecordElapsedSec(0);
    if (closePanel) setAudioControlsOpen(false);
  }

  function triggerMusicComingSoon() {
    setMusicToast(true);
    if (musicTimerRef.current) window.clearTimeout(musicTimerRef.current);
    musicTimerRef.current = window.setTimeout(() => setMusicToast(false), 2200);
  }

  function toggleAudioPreviewPlayback() {
    const el = audioPreviewRef.current;
    if (!el || !customAudioPreviewUrl) return;
    if (isPreviewingAudio) {
      el.pause();
      setIsPreviewingAudio(false);
    } else {
      el.play()
        .then(() => setIsPreviewingAudio(true))
        .catch(() => setIsPreviewingAudio(false));
    }
  }

  async function toggleCustomAudioRecording() {
    if (isRecordingAudio && audioRecorderRef.current) {
      if (audioRecordTimerRef.current) {
        window.clearInterval(audioRecordTimerRef.current);
        audioRecordTimerRef.current = null;
      }
      try {
        audioRecorderRef.current.stop();
      } catch {
        setIsRecordingAudio(false);
      }
      return;
    }
    if (audioPreviewRef.current) {
      try {
        audioPreviewRef.current.pause();
      } catch {
        // ignore
      }
    }
    setIsPreviewingAudio(false);
    setAudioControlsOpen(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Voice recording is not supported in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const preferredMime =
        typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      audioChunksRef.current = [];
      audioRecordStartRef.current = Date.now();
      setRecordElapsedSec(0);
      if (audioRecordTimerRef.current) window.clearInterval(audioRecordTimerRef.current);
      audioRecordTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - audioRecordStartRef.current) / 1000);
        setRecordElapsedSec(elapsed);
        if (elapsed >= 60 && audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
          try {
            audioRecorderRef.current.stop();
          } catch {
            // ignore
          }
        }
      }, 250);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (audioRecordTimerRef.current) {
          window.clearInterval(audioRecordTimerRef.current);
          audioRecordTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        if (audioStreamRef.current === stream) audioStreamRef.current = null;
        const mime = recorder.mimeType || 'audio/webm';
        const ext = mime.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size > 0) {
          const sec = Math.max(1, Math.min(60, (Date.now() - audioRecordStartRef.current) / 1000));
          const file = new File([blob], `huddle-voice-${Date.now()}.${ext}`, { type: mime });
          if (customAudioPreviewUrlRef.current && customAudioPreviewUrlRef.current.startsWith('blob:')) {
            URL.revokeObjectURL(customAudioPreviewUrlRef.current);
          }
          setCustomAudioPreviewUrl(URL.createObjectURL(blob));
          setCustomAudioFile(file);
          setCustomAudioDuration(Number(sec.toFixed(1)));
        }
        setIsRecordingAudio(false);
        audioRecorderRef.current = null;
      };
      audioRecorderRef.current = recorder;
      setIsRecordingAudio(true);
      recorder.start();
    } catch {
      setError('Microphone permission is required to record voice audio.');
      setIsRecordingAudio(false);
    }
  }

  function showMentionNotice(name: string) {
    setMentionToast(`${name} mentioned`);
    if (mentionTimerRef.current) window.clearTimeout(mentionTimerRef.current);
    mentionTimerRef.current = window.setTimeout(() => setMentionToast(null), 2200);
  }

  function showSaveNotice(msg: string) {
    setSaveToast(msg);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => setSaveToast(null), 2200);
  }

  function showShapeNotice(label: string) {
    setShapeToast(label);
    if (shapeTimerRef.current) window.clearTimeout(shapeTimerRef.current);
    shapeTimerRef.current = window.setTimeout(() => setShapeToast(null), 1100);
  }

  function cycleMediaLayerShape(id: string) {
    pushHistory();
    let nextLabel = '';
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== id || l.kind !== 'media') return l;
        const curr: StoryMediaShape = l.shape || 'rounded';
        const idx = MEDIA_SHAPE_CYCLE.indexOf(curr);
        const nextShape = MEDIA_SHAPE_CYCLE[(idx + 1) % MEDIA_SHAPE_CYCLE.length];
        nextLabel = MEDIA_SHAPE_LABELS[nextShape];
        return { ...l, shape: nextShape };
      })
    );
    if (nextLabel) showShapeNotice(nextLabel);
  }

  async function handleSaveDraftAndExit() {
    if (savingDraft) return;
    setSavingDraft(true);
    try {
      const thumb = await buildDraftThumbnail(mode, pendingPreviewUrl, bgStyle, cardText);
      const savedLayers: SavedHuddleDraftLayer[] = layers.map((l) => {
        if (l.kind === 'media') {
          return {
            layer: { ...l, previewUrl: '', file: undefined },
            blob: l.file || null,
            fileName: l.file?.name || `layer-${l.id}`,
            fileType: l.file?.type || (l.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
            shape: l.shape || 'rounded',
          };
        }
        return { layer: { ...l } };
      });
      const draft: SavedHuddleDraft = {
        id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        savedAt: Date.now(),
        mode,
        thumbnailDataUrl: thumb,
        mediaBlob: pendingFile || null,
        mediaFileName: pendingFile?.name || `huddle-${Date.now()}.${mode === 'video' ? 'mp4' : 'jpg'}`,
        mediaFileType: pendingFile?.type || (mode === 'video' ? 'video/mp4' : 'image/jpeg'),
        durationSeconds,
        mediaWidth: mediaDimensions.width,
        mediaHeight: mediaDimensions.height,
        baseTransform: { ...baseTransformRef.current },
        filterKey,
        effectKey,
        adjust: { ...adjust },
        caption,
        cardText,
        bgStyle,
        sportType,
        privacy,
        teamId,
        layers: savedLayers,
      };
      await saveHuddleDraft(draft);
      const updated = await listHuddleDrafts();
      setSavedDrafts(updated);
      resetDraftAndBackToPick();
      showSaveNotice('Saved to Drafts');
    } catch {
      showSaveNotice('Could not save draft');
    } finally {
      setSavingDraft(false);
    }
  }

  function handleResumeDraft(draft: SavedHuddleDraft) {
    revokePreview();
    revokeAddedMediaUrls();

    let nextFile: File | null = null;
    let nextUrl = '';
    if (draft.mediaBlob && draft.mode !== 'text') {
      nextFile = new File([draft.mediaBlob], draft.mediaFileName || 'draft-media', {
        type: draft.mediaFileType || draft.mediaBlob.type || (draft.mode === 'video' ? 'video/mp4' : 'image/jpeg'),
      });
      nextUrl = URL.createObjectURL(nextFile);
    }

    const hydratedLayers: StoryLayerItem[] = [];
    for (const entry of draft.layers || []) {
      if (entry.layer.kind === 'media') {
        if (!entry.blob) continue;
        const lFile = new File([entry.blob], entry.fileName || 'layer-media', {
          type: entry.fileType || entry.blob.type || 'image/jpeg',
        });
        const lUrl = URL.createObjectURL(lFile);
        addedMediaUrlsRef.current.push(lUrl);
        hydratedLayers.push({
          ...entry.layer,
          previewUrl: lUrl,
          file: lFile,
          shape: entry.shape || entry.layer.shape || 'rounded',
        });
      } else {
        hydratedLayers.push({ ...entry.layer });
      }
    }

    setMode(draft.mode);
    setPendingFile(nextFile);
    setPendingPreviewUrl(nextUrl);
    setPendingPosterBlob(null);
    setDurationSeconds(draft.durationSeconds ?? null);
    setMediaDimensions({
      width: draft.mediaWidth ?? null,
      height: draft.mediaHeight ?? null,
    });
    const restoredTransform = draft.baseTransform || DEFAULT_BASE_TRANSFORM;
    baseTransformRef.current = { ...restoredTransform };
    setBaseTransform({ ...restoredTransform });
    setFilterKey(draft.filterKey || 'normal');
    setEffectKey(draft.effectKey || 'none');
    setAdjust({ ...DEFAULT_STORY_ADJUST, ...(draft.adjust || {}) });
    setCaption(draft.caption || '');
    setCardText(draft.cardText || '');
    setBgStyle(draft.bgStyle || 'ember');
    setSportType(draft.sportType || customerUser?.favoriteSport || '');
    setPrivacy(draft.privacy || 'public');
    setTeamId(draft.teamId || '');
    setLayers(hydratedLayers);
    setSelectedLayerId(null);
    setHistoryPast([]);
    setHistoryFuture([]);
    setDraftsViewOpen(false);
    setActiveSheet('none');
    setPhase('compose');
  }

  async function handleDeleteDraft(id: string) {
    await deleteHuddleDraft(id);
    setSavedDrafts((prev) => prev.filter((d) => d.id !== id));
  }

  function resetDraftAndBackToPick() {
    if (reshareSource) {
      setDiscardConfirmOpen(false);
      onClose();
      return;
    }
    revokePreview();
    revokeAddedMediaUrls();
    setPendingFile(null);
    setPendingPreviewUrl('');
    setPendingPosterBlob(null);
    setDurationSeconds(null);
    setMediaDimensions({ width: null, height: null });
    setBaseTransform(DEFAULT_BASE_TRANSFORM);
    setFilterKey('normal');
    setEffectKey('none');
    setAdjust(DEFAULT_STORY_ADJUST);
    setLayers([]);
    setSelectedLayerId(null);
    setHistoryPast([]);
    setHistoryFuture([]);
    setMentionedUsers([]);
    setHideMentionsForOthers(false);
    setMentionPromptOpen(false);
    setMentionedListOpen(false);
    setActiveSheet('none');
    setTextEditOpen(false);
    setDiscardConfirmOpen(false);
    setSettingsOpen(false);
    setCaption('');
    setCardText('');
    setMuteOriginalAudio(false);
    cleanupCustomAudio(true);
    setError(null);
    setPhase('pick');
  }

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
      // Preserve full native image resolution for razor-sharp zooming!
      const isStandardWebImg = /^image\/(jpeg|jpg|png|webp|gif)$/i.test(rawFile.type);
      const sourceFile = isStandardWebImg
        ? rawFile
        : await normalizeImageFileForUpload(rawFile, 4096, 0.96);
      const nextUrl = URL.createObjectURL(sourceFile);
      const dims = await readImageDimensions(nextUrl);
      revokePreview();
      setMode('image');
      setPendingFile(sourceFile);
      setPendingPreviewUrl(nextUrl);
      setPendingPosterBlob(null);
      setDurationSeconds(null);
      setMediaDimensions(dims);
      baseTransformRef.current = DEFAULT_BASE_TRANSFORM;
      setBaseTransform(DEFAULT_BASE_TRANSFORM);
      setActiveSheet('none');
      setPhase('compose');
      void addFilesToRecentGallery([sourceFile]).then((updated) => setRecentGallery(updated));
    } catch (err) {
      setError(extractApiError(err, 'Failed to prepare Story photo.'));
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
    baseTransformRef.current = DEFAULT_BASE_TRANSFORM;
    setBaseTransform(DEFAULT_BASE_TRANSFORM);
    setActiveSheet('none');
    setPhase('compose');
    void addFilesToRecentGallery([videoFile]).then((updated) => setRecentGallery(updated));
    void extractVideoPosterBlob(videoFile).then((blob) => {
      if (blob) setPendingPosterBlob(blob);
    });
    const dims = await readVideoDimensions(nextUrl);
    setMediaDimensions((prev) => (prev.width ? prev : dims));
  }

  async function handleUnifiedMediaFile(file: File) {
    if (!file) return;
    setError(null);
    if (file.type.startsWith('video/')) {
      const dur = await getVideoDurationSeconds(file);
      if (dur > 15.2) {
        setPendingTrimFile(file);
      } else {
        await stageVideoFile(file, dur);
      }
      return;
    }
    await stageImageFile(file);
  }

  async function handleAddDeviceFilesToPicker(files: File[]) {
    if (files.length === 0) return;
    const updated = await addFilesToRecentGallery(files);
    setRecentGallery(updated);
    // If user selected a single photo/video, open it directly in the editor just like Instagram
    if (files.length === 1) {
      await handleUnifiedMediaFile(files[0]);
    }
  }

  // Add multiple independent photo/video layers without replacing base media
  async function handleAddGalleryLayers(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    pushHistory();
    let maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 10);
    const added: StoryMediaLayer[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const f = files[i];
      const isVid = f.type.startsWith('video/');
      try {
        if (isVid) {
          const url = URL.createObjectURL(f);
          addedMediaUrlsRef.current.push(url);
          const dims = await readVideoDimensions(url);
          const ar = dims.width && dims.height ? dims.width / dims.height : 9 / 16;
          maxZ += 1;
          added.push({
            id: `media_${Date.now()}_${i}`,
            kind: 'media',
            mediaType: 'video',
            previewUrl: url,
            file: f,
            aspectRatio: Math.max(0.45, Math.min(2.2, ar)),
            x: 50 + (i % 3) * 4,
            y: 48 + (i % 3) * 4,
            scale: 1,
            rotation: 0,
            zIndex: maxZ,
          });
        } else {
          const norm = await normalizeImageFileForUpload(f, 1600, 0.88);
          const url = URL.createObjectURL(norm);
          addedMediaUrlsRef.current.push(url);
          const dims = await readImageDimensions(url);
          const ar = dims.width && dims.height ? dims.width / dims.height : 1;
          maxZ += 1;
          added.push({
            id: `media_${Date.now()}_${i}`,
            kind: 'media',
            mediaType: 'image',
            previewUrl: url,
            file: norm,
            aspectRatio: Math.max(0.45, Math.min(2.2, ar)),
            x: 50 + (i % 3) * 4,
            y: 48 + (i % 3) * 4,
            scale: 1,
            rotation: 0,
            zIndex: maxZ,
          });
        }
      } catch {
        // skip unreadable file
      }
    }

    if (added.length > 0) {
      setLayers((prev) => [...prev, ...added]);
      setSelectedLayerId(added[added.length - 1].id);
      showSaveNotice(`${added.length} media layer${added.length > 1 ? 's' : ''} added`);
    }
  }

  async function handleNativePhotoSelect(source: 'CAMERA' | 'PHOTOS' | 'PROMPT') {
    setError(null);
    try {
      const file = await pickNativeImageAsFile({
        source,
        quality: 90,
        fileNamePrefix: 'huddle',
      });
      if (file) await stageImageFile(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  function handleSelectMention(candidate: MentionCandidate) {
    setMentionedUsers((prev) => {
      if (prev.some((m) => m.key === candidate.key)) return prev;
      return [...prev, candidate];
    });
    setLastMentionedUsers((prev) => {
      const next = [candidate, ...prev.filter((m) => m.key !== candidate.key)].slice(0, 15);
      saveLastMentioned(next);
      return next;
    });
    setMentionPromptOpen(false);
    setMentionQuery('');
    showMentionNotice(candidate.name);
  }

  function handleRemoveMention(key: string) {
    setMentionedUsers((prev) => prev.filter((m) => m.key !== key));
  }

  // Dedicated Text Editing Mode actions
  function openNewTextEditor(x = 50, y = 46) {
    setActiveSheet('none');
    setMentionPromptOpen(false);
    setMentionedListOpen(false);
    setSettingsOpen(false);
    setEditingTextId(null);
    setTextDraftValue('');
    setTextTapPos({ x, y });
    setTextEditOpen(true);
  }

  function openExistingTextEditor(item: StoryTextLayer) {
    setActiveSheet('none');
    setEditingTextId(item.id);
    setTextDraftValue(item.text);
    setTextDraftColor(item.color);
    setTextDraftFont(item.fontStyle);
    setTextDraftBg(item.bgStyle);
    setTextDraftAlign(item.align);
    setTextTapPos({ x: item.x, y: item.y });
    setTextEditOpen(true);
  }

  function confirmTextEdit() {
    const cleaned = textDraftValue.trim();
    if (!cleaned) {
      setTextEditOpen(false);
      setEditingTextId(null);
      return;
    }
    pushHistory();
    if (editingTextId) {
      setLayers((prev) =>
        prev.map((l) =>
          l.id === editingTextId && l.kind === 'text'
            ? {
                ...l,
                text: cleaned,
                color: textDraftColor,
                fontStyle: textDraftFont,
                bgStyle: textDraftBg,
                align: textDraftAlign,
              }
            : l
        )
      );
      setSelectedLayerId(editingTextId);
    } else {
      const nextZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 10) + 1;
      const newLayer: StoryTextLayer = {
        id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'text',
        text: cleaned,
        color: textDraftColor,
        fontStyle: textDraftFont,
        bgStyle: textDraftBg,
        align: textDraftAlign,
        x: textTapPos.x,
        y: textTapPos.y,
        scale: 1,
        rotation: 0,
        zIndex: nextZ,
      };
      setLayers((prev) => [...prev, newLayer]);
      setSelectedLayerId(newLayer.id);
    }
    setTextEditOpen(false);
    setEditingTextId(null);
    setTextDraftValue('');
  }

  function addStickerLayer(sticker: Omit<StoryStickerLayer, 'id' | 'zIndex'>) {
    pushHistory();
    const nextZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 10) + 1;
    const newItem: StoryStickerLayer = {
      ...sticker,
      id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      zIndex: nextZ,
    };
    setLayers((prev) => [...prev, newItem]);
    setSelectedLayerId(newItem.id);
    if (sticker.label) {
      saveRecentSticker(sticker.label);
      setRecentStickers(loadRecentStickers());
    }
  }

  function moveLayerZ(id: string, dir: 'up' | 'down') {
    pushHistory();
    setLayers((prev) => {
      const sorted = [...prev].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((l) => l.id === id);
      if (idx < 0) return prev;
      const swapIdx = dir === 'up' ? idx + 1 : idx - 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const copy = [...sorted];
      const temp = copy[idx];
      copy[idx] = copy[swapIdx];
      copy[swapIdx] = temp;
      return copy.map((item, i) => ({ ...item, zIndex: 10 + i }));
    });
  }

  function rotateLayer(id: string, delta: number) {
    pushHistory();
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, rotation: l.rotation + delta } : l))
    );
  }

  function deleteLayer(id: string) {
    pushHistory();
    setLayers((prev) => prev.filter((l) => l.id !== id));
    setSelectedLayerId(null);
  }

  function handleStickerSingleTap(id: string) {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== id || l.kind !== 'sticker') return l;
        if (l.stickerType === 'entity_mention') {
          const curIdx = ENTITY_STYLE_VARIANTS.indexOf(
            (l.styleVariant || 'glass-dark') as EntityMentionStyleVariant
          );
          const nextVariant = ENTITY_STYLE_VARIANTS[(curIdx + 1) % ENTITY_STYLE_VARIANTS.length];
          showSaveNotice(`Style: ${nextVariant.replace('-', ' ')}`);
          return { ...l, styleVariant: nextVariant };
        }
        if (l.stickerType === 'live_score') {
          const nextMode = l.displayMode === 'compact' ? 'expanded' : 'compact';
          showSaveNotice(nextMode === 'compact' ? 'Compact score view' : 'Expanded score view');
          return { ...l, displayMode: nextMode };
        }
        return l;
      })
    );
  }

  function handleUniversalMentionConfirm(selected: HuddleMentionSearchResult[]) {
    if (!selected.length) return;
    const peopleToAdd: MentionCandidate[] = [];
    let entityOffset = 0;

    for (const item of selected) {
      if (item.entityType === 'user' || item.entityType === 'player') {
        peopleToAdd.push({
          key: item.key,
          id: item.entityId,
          kind: item.entityType === 'player' ? 'player' : 'user',
          name: item.name,
          username: item.username || '',
          avatarUrl: item.avatarUrl || '',
          source: 'all',
        });
      } else {
        // Teams, Academies & Tournaments appear as draggable/style-cycleable/trash-deletable canvas stickers
        const exists = layers.some(
          (l) =>
            l.kind === 'sticker' &&
            l.stickerType === 'entity_mention' &&
            l.entityType === item.entityType &&
            l.entityId === item.entityId
        );
        if (!exists) {
          addStickerLayer({
            kind: 'sticker',
            stickerType: 'entity_mention',
            isInteractiveOverlay: true,
            entityType: item.entityType,
            entityId: item.entityId,
            label: item.name,
            logoUrl: item.avatarUrl || '',
            isVerified: item.isVerified,
            subtitle: item.subtitle,
            styleVariant: 'glass-dark',
            x: 50,
            y: Math.min(82, 54 + entityOffset * 9),
            scale: 1,
            rotation: 0,
          });
          entityOffset += 1;
        }
      }
    }

    if (peopleToAdd.length > 0) {
      setMentionedUsers((prev) => {
        const next = [...prev];
        for (const p of peopleToAdd) {
          if (!next.some((existing) => existing.key === p.key)) {
            next.push(p);
          }
        }
        return next;
      });
      showMentionNotice(
        peopleToAdd.length === 1 ? peopleToAdd[0].name : `${peopleToAdd.length} people`
      );
    }
  }

  // Base Canvas Gestures: pinch-zoom, pinch-shrink, twist-rotate, free pan, horizontal swipe filter, swipe-up drawer
  const isReshareActive = Boolean(reshareSource);

  function computeSmartSnap(nx: number, ny: number) {
    const xCenter = Math.abs(nx - 50) < 2.8;
    const yCenter = Math.abs(ny - 50) < 2.8;
    const leftEdge = Math.abs(nx - 10) < 2.4;
    const rightEdge = Math.abs(nx - 90) < 2.4;
    const topEdge = Math.abs(ny - 12) < 2.4;
    const bottomEdge = Math.abs(ny - 88) < 2.4;
    return {
      x: xCenter ? 50 : leftEdge ? 10 : rightEdge ? 90 : nx,
      y: yCenter ? 50 : topEdge ? 12 : bottomEdge ? 88 : ny,
      xCenter,
      yCenter,
      leftEdge,
      rightEdge,
      topEdge,
      bottomEdge,
    };
  }

  function handleStagePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (textEditOpen || activeSheet !== 'none' || mentionPromptOpen || discardConfirmOpen) return;
    if ((e.target as HTMLElement | null)?.closest('button, input, textarea, select, [data-layer-item]')) return;

    setSelectedLayerId(null);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    stagePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (stagePointersRef.current.size === 1) {
      stagePinchRef.current = null;
      stageGestureRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
      };
    } else if (stagePointersRef.current.size >= 2) {
      // Strictly 2 fingers move / zoom / shrink / rotate base media (just like Instagram!)
      stageGestureRef.current = null;
      const [p1, p2] = Array.from(stagePointersRef.current.values());
      pushHistory();
      stagePinchRef.current = {
        startDist: Math.max(16, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        startAngle: (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI,
        startMidX: (p1.x + p2.x) / 2,
        startMidY: (p1.y + p2.y) / 2,
        startScale: baseTransformRef.current.scale,
        startRot: baseTransformRef.current.rotation,
        startPanX: baseTransformRef.current.panX,
        startPanY: baseTransformRef.current.panY,
      };
    }
  }

  function handleStagePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!stagePointersRef.current.has(e.pointerId)) return;
    stagePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    // 1 finger NEVER moves base media — prevents accidental move when swiping bottom-to-top!
    if (stagePointersRef.current.size >= 2 && stagePinchRef.current) {
      const [p1, p2] = Array.from(stagePointersRef.current.values());
      const sp = stagePinchRef.current;
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;

      const nextScale = Math.min(5, Math.max(0.25, sp.startScale * (dist / sp.startDist)));
      let nextRot = sp.startRot + (angle - sp.startAngle);
      // Gentle magnetic snap near 0°, ±90°, ±180°
      const snapTargets = [-180, -90, 0, 90, 180];
      for (const target of snapTargets) {
        if (Math.abs(nextRot - target) < 3.5) {
          nextRot = target;
          break;
        }
      }

      const rawPanX = Math.max(-75, Math.min(75, sp.startPanX + ((midX - sp.startMidX) / rect.width) * 100));
      const rawPanY = Math.max(-75, Math.min(75, sp.startPanY + ((midY - sp.startMidY) / rect.height) * 100));
      const xCenter = Math.abs(rawPanX) < 2.2;
      const yCenter = Math.abs(rawPanY) < 2.2;

      baseTransformRef.current = {
        scale: nextScale,
        rotation: nextRot,
        panX: xCenter ? 0 : rawPanX,
        panY: yCenter ? 0 : rawPanY,
      };
      // Direct 120fps rAF DOM transform update — zero React re-render during gesture!
      scheduleBaseDomTransform();

      if (xCenter !== guides.xCenter || yCenter !== guides.yCenter || !guides.active) {
        setGuides({
          active: true,
          xCenter,
          yCenter,
          leftEdge: false,
          rightEdge: false,
          topEdge: false,
          bottomEdge: false,
          overTrash: false,
        });
      }
    }
  }

  function handleStagePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const g = stageGestureRef.current;
    const wasPinching = Boolean(stagePinchRef.current);
    const rect = stageRef.current?.getBoundingClientRect();
    stagePointersRef.current.delete(e.pointerId);

    if (stagePointersRef.current.size < 2 && wasPinching) {
      stagePinchRef.current = null;
      // Commit silky 120fps transform snapshot back into React state once fingers lift
      setBaseTransform({ ...baseTransformRef.current });
      setGuides({
        active: false,
        xCenter: false,
        yCenter: false,
        leftEdge: false,
        rightEdge: false,
        topEdge: false,
        bottomEdge: false,
        overTrash: false,
      });
    }

    if (g && rect && stagePointersRef.current.size === 0) {
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      const elapsed = performance.now() - g.startTime;
      const fromBottomZone = g.startY - rect.top > rect.height * 0.64;

      if (elapsed < 420 && dy <= -52 && Math.abs(dy) > Math.abs(dx) * 1.25 && fromBottomZone) {
        // Swipe up from bottom → open expandable Media & Sticker drawer (image never moved!)
        setActiveSheet('stickers');
      } else if (
        elapsed < 360 &&
        Math.abs(dx) >= 48 &&
        Math.abs(dx) > Math.abs(dy) * 1.35
      ) {
        // Horizontal swipe → switch filter smoothly one by one
        cycleFilter(dx < 0 ? 1 : -1);
      }
    }

    stageGestureRef.current = null;
  }

  function handleStageWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (textEditOpen || activeSheet !== 'none') return;
    e.preventDefault();
    const nextScale = Math.min(5, Math.max(0.25, baseTransformRef.current.scale - e.deltaY * 0.0025));
    baseTransformRef.current = { ...baseTransformRef.current, scale: nextScale };
    scheduleBaseDomTransform();
    if (wheelCommitRef.current) window.clearTimeout(wheelCommitRef.current);
    wheelCommitRef.current = window.setTimeout(() => {
      setBaseTransform({ ...baseTransformRef.current });
    }, 90);
  }

  // Independent Layer drag (1 finger), pinch/rotate (2 fingers), & single-tap shape cycle (media layers) @ 120fps
  function handleLayerPointerDown(e: React.PointerEvent<HTMLDivElement>, item: StoryLayerItem) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    setSelectedLayerId(item.id);
    layerPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (layerPointersRef.current.size === 1) {
      layerPinchRef.current = null;
      layerDragRef.current = {
        id: item.id,
        kind: item.kind,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        origX: item.x,
        origY: item.y,
        scale: item.scale,
        rotation: item.rotation,
        moved: false,
        pushedHistory: false,
      };
      layerLiveRef.current = {
        id: item.id,
        x: item.x,
        y: item.y,
        scale: item.scale,
        rotation: item.rotation,
      };
    } else if (layerPointersRef.current.size >= 2) {
      layerDragRef.current = null;
      const [p1, p2] = Array.from(layerPointersRef.current.values());
      pushHistory();
      const curX = layerLiveRef.current?.id === item.id ? layerLiveRef.current.x : item.x;
      const curY = layerLiveRef.current?.id === item.id ? layerLiveRef.current.y : item.y;
      layerPinchRef.current = {
        id: item.id,
        startDist: Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        startAngle: (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI,
        startScale: item.scale,
        startRot: item.rotation,
        x: curX,
        y: curY,
      };
    }
  }

  function handleLayerPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!layerPointersRef.current.has(e.pointerId)) return;
    e.stopPropagation();
    layerPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (layerPointersRef.current.size >= 2 && layerPinchRef.current) {
      const lp = layerPinchRef.current;
      const [p1, p2] = Array.from(layerPointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      const nextScale = Math.min(4, Math.max(0.32, lp.startScale * (dist / lp.startDist)));
      let nextRot = lp.startRot + (angle - lp.startAngle);
      if (Math.abs(nextRot) < 4) nextRot = 0;
      layerLiveRef.current = {
        id: lp.id,
        x: lp.x,
        y: lp.y,
        scale: nextScale,
        rotation: nextRot,
      };
      scheduleLayerDomTransform();
      return;
    }

    const drag = layerDragRef.current;
    if (!drag) return;
    const dxPx = e.clientX - drag.startX;
    const dyPx = e.clientY - drag.startY;
    if (Math.hypot(dxPx, dyPx) > 7) drag.moved = true;
    if (!drag.moved) return;

    const dxPct = (dxPx / rect.width) * 100;
    const dyPct = (dyPx / rect.height) * 100;
    if (!drag.pushedHistory) {
      drag.pushedHistory = true;
      pushHistory();
    }
    const rawX = Math.max(4, Math.min(96, drag.origX + dxPct));
    const rawY = Math.max(6, Math.min(92, drag.origY + dyPct));
    const snapped = computeSmartSnap(rawX, rawY);
    const overTrash = rawY > 81 && Math.abs(rawX - 50) < 18;
    overTrashRef.current = overTrash;

    layerLiveRef.current = {
      id: drag.id,
      x: snapped.x,
      y: snapped.y,
      scale: drag.scale,
      rotation: drag.rotation,
    };
    scheduleLayerDomTransform();

    if (
      overTrash !== guides.overTrash ||
      snapped.xCenter !== guides.xCenter ||
      snapped.yCenter !== guides.yCenter ||
      !guides.active
    ) {
      setGuides({
        active: true,
        xCenter: snapped.xCenter,
        yCenter: snapped.yCenter,
        leftEdge: snapped.leftEdge,
        rightEdge: snapped.rightEdge,
        topEdge: snapped.topEdge,
        bottomEdge: snapped.bottomEdge,
        overTrash,
      });
    }
  }

  function handleLayerPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    const drag = layerDragRef.current;
    const pinch = layerPinchRef.current;
    const live = layerLiveRef.current;
    layerPointersRef.current.delete(e.pointerId);

    if (pinch && layerPointersRef.current.size < 2) {
      layerPinchRef.current = null;
      if (live && live.id === pinch.id) {
        setLayers((prev) =>
          prev.map((l) =>
            l.id === live.id ? { ...l, scale: live.scale, rotation: live.rotation } : l
          )
        );
      }
      layerLiveRef.current = null;
      return;
    }

    if (drag) {
      const elapsed = performance.now() - drag.startTime;
      if (overTrashRef.current) {
        deleteLayer(drag.id);
      } else if (!drag.moved && elapsed < 320 && drag.kind === 'media') {
        // Single tap on additional image cycles its shape style (like Instagram!)
        cycleMediaLayerShape(drag.id);
      } else if (!drag.moved && elapsed < 320 && drag.kind === 'sticker') {
        // Single tap cycles entity_mention style variant or live_score compact/expanded
        handleStickerSingleTap(drag.id);
      } else if (drag.moved && live && live.id === drag.id) {
        setLayers((prev) =>
          prev.map((l) => (l.id === live.id ? { ...l, x: live.x, y: live.y } : l))
        );
      }
    }

    overTrashRef.current = false;
    layerDragRef.current = null;
    layerLiveRef.current = null;
    setGuides({
      active: false,
      xCenter: false,
      yCenter: false,
      leftEdge: false,
      rightEdge: false,
      topEdge: false,
      bottomEdge: false,
      overTrash: false,
    });
  }

  // Exact WYSIWYG 1080×1920 image bake — preserves exact media scale, position, rotation, filters, layers, stickers, texts!
  const LIVE_OVERLAY_STICKER_TYPES = new Set([
    'entity_mention',
    'live_score',
    'player_stats',
    'poll',
    'match_prediction',
    'questions',
    'watch_live',
    'join_tournament',
    'academy_spotlight',
    'challenge_card',
    'sports_moment',
    'match_memory_card',
  ]);

  async function bakeComposedPhotoFile(skipInteractiveOverlays = false): Promise<File | null> {
    if (!pendingPreviewUrl && mode !== 'text') return pendingFile;
    const hasEdits =
      hasAnyEdits || Boolean(reshareSource) || mode === 'text';
    if (!hasEdits && pendingFile) return pendingFile;

    try {
      const outW = 1080;
      const outH = 1920;
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return pendingFile;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Ambient dark canvas fill
      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, outW, outH);

      if (mode === 'text') {
        const g = ctx.createLinearGradient(0, 0, outW, outH);
        if (bgStyle === 'navy') {
          g.addColorStop(0, '#020617');
          g.addColorStop(1, '#0C4A6E');
        } else if (bgStyle === 'turf') {
          g.addColorStop(0, '#047857');
          g.addColorStop(1, '#14B8A6');
        } else if (bgStyle === 'plum') {
          g.addColorStop(0, '#BE123C');
          g.addColorStop(1, '#0F172A');
        } else {
          g.addColorStop(0, '#EA580C');
          g.addColorStop(1, '#F59E0B');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, outW, outH);
        if (cardText.trim()) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 72px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const words = cardText.trim().split(/\s+/);
          const lines: string[] = [];
          let line = '';
          for (const w of words) {
            const test = line ? `${line} ${w}` : w;
            if (ctx.measureText(test).width > outW - 160 && line) {
              lines.push(line);
              line = w;
            } else {
              line = test;
            }
          }
          if (line) lines.push(line);
          const lh = 92;
          const startY = outH / 2 - ((lines.length - 1) * lh) / 2;
          lines.forEach((ln, idx) => ctx.fillText(ln, outW / 2, startY + idx * lh));
        }
      } else if (pendingPreviewUrl) {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = 'anonymous';
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('load failed'));
          el.src = pendingPreviewUrl;
        });

        // Subtle blurred ambient fill behind shrunk media
        if (baseTransform.scale < 0.99 || Math.abs(baseTransform.rotation) > 1 || reshareSource) {
          ctx.save();
          ctx.filter = 'blur(42px) brightness(0.45)';
          const bgScale = Math.max(outW / img.naturalWidth, outH / img.naturalHeight) * 1.1;
          const bgW = img.naturalWidth * bgScale;
          const bgH = img.naturalHeight * bgScale;
          ctx.drawImage(img, (outW - bgW) / 2, (outH - bgH) / 2, bgW, bgH);
          ctx.restore();
        }

        ctx.save();
        try {
          ctx.filter = combinedCssFilter;
        } catch {
          // ignore
        }

        if (reshareSource) {
          const layout = computeReshareLayerLayout({
            stageWidth: outW,
            stageHeight: outH,
            mediaWidth: img.naturalWidth || reshareSource.mediaWidth,
            mediaHeight: img.naturalHeight || reshareSource.mediaHeight,
            aspectRatio: reshareSource.aspectRatio,
            transform: {
              scale: baseTransform.scale,
              panX: baseTransform.panX,
              panY: baseTransform.panY,
            },
            safeTop: 180,
            safeBottom: 200,
            safeSide: 40,
            badgeInset: 28,
          });
          const cx = layout.rect.left + layout.rect.width / 2;
          const cy = layout.rect.top + layout.rect.height / 2;
          ctx.translate(cx, cy);
          ctx.rotate((baseTransform.rotation * Math.PI) / 180);
          ctx.beginPath();
          ctx.roundRect(-layout.rect.width / 2, -layout.rect.height / 2, layout.rect.width, layout.rect.height, 44);
          ctx.clip();
          ctx.drawImage(img, -layout.rect.width / 2, -layout.rect.height / 2, layout.rect.width, layout.rect.height);
        } else {
          // Full-width cover fit multiplied by user scale + pan + rotation with crisp rounded corners!
          const iw = img.naturalWidth || 1;
          const ih = img.naturalHeight || 1;
          const fitScale = Math.max(outW / iw, outH / ih) * baseTransform.scale;
          const dw = iw * fitScale;
          const dh = ih * fitScale;
          const cx = outW / 2 + (baseTransform.panX / 100) * outW;
          const cy = outH / 2 + (baseTransform.panY / 100) * outH;
          ctx.translate(cx, cy);
          ctx.rotate((baseTransform.rotation * Math.PI) / 180);
          // Clip outer canvas rounded frame when at full size, or image itself when zoomed out
          if (baseTransform.scale <= 1.01 && Math.abs(baseTransform.rotation) < 0.5 && baseTransform.panX === 0 && baseTransform.panY === 0) {
            ctx.beginPath();
            ctx.roundRect(-outW / 2, -outH / 2, outW, outH, 56);
            ctx.clip();
          } else {
            ctx.beginPath();
            ctx.roundRect(-dw / 2, -dh / 2, dw, dh, Math.min(dw, dh) * 0.055);
            ctx.clip();
          }
          ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        }
        ctx.restore();
      }

      if (adjust.fade > 0) {
        ctx.fillStyle = `rgba(255,255,255,${(adjust.fade / 100) * 0.35})`;
        ctx.fillRect(0, 0, outW, outH);
      }

      if (adjust.vignette > 0) {
        const grad = ctx.createRadialGradient(
          outW / 2,
          outH / 2,
          outW * 0.25,
          outW / 2,
          outH / 2,
          outH * 0.62
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${(adjust.vignette / 100) * 0.85})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, outW, outH);
      }

      // Render independent layers in exact zIndex order
      for (const layer of sortedLayers) {
        if (layer.kind === 'media' && layer.mediaType === 'image') {
          try {
            const lImg = await new Promise<HTMLImageElement>((resolve, reject) => {
              const el = new Image();
              el.crossOrigin = 'anonymous';
              el.onload = () => resolve(el);
              el.onerror = () => reject(new Error('layer img failed'));
              el.src = layer.previewUrl;
            });
            const shape: StoryMediaShape = layer.shape || 'rounded';
            const natAr = lImg.naturalWidth && lImg.naturalHeight ? lImg.naturalWidth / lImg.naturalHeight : 1;
            const effectiveAr =
              shape === 'circle' || shape === 'heart' || shape === 'star'
                ? 1
                : shape === 'pill'
                  ? layer.aspectRatio >= 1 ? 1.55 : 0.68
                  : layer.aspectRatio || 1;
            const baseW = outW * 0.54;
            const lw = baseW * layer.scale;
            const lh = lw / effectiveAr;
            // Cover-fit image inside shaped box without stretching
            const boxAr = lw / lh;
            let sx = 0;
            let sy = 0;
            let sw = lImg.naturalWidth || 1;
            let sh = lImg.naturalHeight || 1;
            if (natAr > boxAr) {
              sw = sh * boxAr;
              sx = ((lImg.naturalWidth || sw) - sw) / 2;
            } else {
              sh = sw / boxAr;
              sy = ((lImg.naturalHeight || sh) - sh) / 2;
            }
            ctx.save();
            ctx.translate((layer.x / 100) * outW, (layer.y / 100) * outH);
            ctx.rotate((layer.rotation * Math.PI) / 180);
            traceMediaShapePath(ctx, lw, lh, shape);
            ctx.clip();
            ctx.drawImage(lImg, sx, sy, sw, sh, -lw / 2, -lh / 2, lw, lh);
            ctx.restore();
          } catch {
            // skip broken media layer
          }
        } else if (layer.kind === 'sticker') {
          if (skipInteractiveOverlays && LIVE_OVERLAY_STICKER_TYPES.has(layer.stickerType)) {
            continue;
          }
          drawStickerOnCanvas(ctx, layer, outW, outH);
        } else if (layer.kind === 'text') {
          const fontOpt =
            FONT_STYLE_OPTIONS.find((f) => f.key === layer.fontStyle) || FONT_STYLE_OPTIONS[0];
          const fontSize = Math.round(78 * layer.scale);
          ctx.save();
          ctx.translate((layer.x / 100) * outW, (layer.y / 100) * outH);
          ctx.rotate((layer.rotation * Math.PI) / 180);
          ctx.font = fontOpt.canvasFont(fontSize);
          ctx.textAlign = layer.align;
          ctx.textBaseline = 'middle';
          const lines = layer.text.split('\n');
          const lh = fontSize * 1.18;
          const maxW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), 40);
          const totalH = lines.length * lh;
          const padX = 40;
          const padY = 26;
          if (layer.bgStyle === 'solid' || layer.bgStyle === 'translucent' || layer.bgStyle === 'warm') {
            ctx.fillStyle =
              layer.bgStyle === 'warm'
                ? '#FF6B00'
                : layer.bgStyle === 'translucent'
                  ? 'rgba(255,255,255,0.2)'
                  : 'rgba(15,23,42,0.92)';
            ctx.beginPath();
            ctx.roundRect(-maxW / 2 - padX, -totalH / 2 - padY, maxW + padX * 2, totalH + padY * 2, 28);
            ctx.fill();
          }
          ctx.fillStyle = layer.bgStyle === 'warm' ? '#FFFFFF' : layer.color;
          if (layer.bgStyle === 'neon') {
            ctx.shadowColor = '#FF6B00';
            ctx.shadowBlur = 28;
          } else if (layer.bgStyle === 'none') {
            ctx.shadowColor = 'rgba(0,0,0,0.65)';
            ctx.shadowBlur = 16;
          }
          const xOffset = layer.align === 'left' ? -maxW / 2 : layer.align === 'right' ? maxW / 2 : 0;
          const startY = -((lines.length - 1) * lh) / 2;
          lines.forEach((ln, idx) => ctx.fillText(ln, xOffset, startY + idx * lh));
          ctx.restore();
        }
      }

      // Permanent top-left creator attribution pill on baked reshare exports
      if (reshareSource) {
        const badgeText = reshareSource.creatorUsername
          ? `@${reshareSource.creatorUsername}`
          : `@${reshareSource.creatorName}`;
        const layout = computeReshareLayerLayout({
          stageWidth: outW,
          stageHeight: outH,
          mediaWidth: reshareSource.mediaWidth,
          mediaHeight: reshareSource.mediaHeight,
          aspectRatio: reshareSource.aspectRatio,
          transform: { scale: baseTransform.scale, panX: baseTransform.panX, panY: baseTransform.panY },
          safeTop: 180,
          safeBottom: 200,
          safeSide: 40,
          badgeInset: 28,
        });
        ctx.save();
        ctx.font = '800 38px system-ui, -apple-system, sans-serif';
        const tw = ctx.measureText(badgeText).width;
        const bw = tw + 52;
        const bh = 74;
        const bx = layout.attribution.left;
        const by = layout.attribution.top;
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 37);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, bx + bw / 2, by + bh / 2 + 2);
        ctx.restore();
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.96)
      );
      if (!blob) return pendingFile;
      return new File([blob], `maidanlive-huddle-${Date.now()}.jpg`, { type: 'image/jpeg' });
    } catch {
      return pendingFile;
    }
  }

  async function handleSaveLocally() {
    if (savingLocal || (mode === 'video' && !pendingFile)) return;
    setSavingLocal(true);
    try {
      const file = mode === 'video' ? pendingFile : await bakeComposedPhotoFile();
      if (!file) {
        showSaveNotice('Could not save Huddle');
        return;
      }
      const dlUrl = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = file.name || `huddle-${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
      showSaveNotice('Saved to device');
    } catch {
      showSaveNotice('Could not save');
    } finally {
      setSavingLocal(false);
    }
  }

  async function handlePublish(e?: React.FormEvent) {
    e?.preventDefault();
    if (mode === 'text' && !cardText.trim() && !reshareSource && layers.length === 0) {
      setError('Add text or a sticker for your Huddle.');
      return;
    }
    if (mode !== 'text' && !pendingFile && !reshareSource) {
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

      const stickerLayers = layers.filter((l): l is StoryStickerLayer => l.kind === 'sticker');
      const staticBakedLayersCount = layers.filter(
        (l) => l.kind !== 'sticker' || !LIVE_OVERLAY_STICKER_TYPES.has(l.stickerType)
      ).length;

      const entityMentionsPayload = stickerLayers
        .filter(
          (s): s is StoryStickerLayer & { entityType: 'team' | 'academy' | 'tournament'; entityId: string } =>
            s.stickerType === 'entity_mention' && Boolean(s.entityType && s.entityId)
        )
        .map((s) => ({
          entityType: s.entityType,
          entityId: s.entityId,
          x: s.x,
          y: s.y,
          scale: s.scale,
          rotation: s.rotation,
          styleVariant: s.styleVariant || 'glass-dark',
        }));

      const interactiveStickersPayload = stickerLayers
        .filter((s) => s.stickerType !== 'entity_mention' && LIVE_OVERLAY_STICKER_TYPES.has(s.stickerType))
        .map((s) => ({
          id: s.id,
          type: s.stickerType,
          x: s.x,
          y: s.y,
          scale: s.scale,
          rotation: s.rotation,
          styleVariant: s.styleVariant || 'glass-dark',
          displayMode: s.displayMode,
          matchId: s.matchId,
          streamId: s.streamId,
          tournamentId: s.tournamentId,
          academyId: s.academyId,
          teamId: s.teamId,
          playerProfileId: s.playerProfileId,
          challengeId: s.challengeId,
          matchMemoryId: s.matchMemoryId,
          question: s.primaryText || s.label,
          optionA: s.optionA,
          optionB: s.optionB,
          title: s.primaryText || s.label,
          subtitle: s.subtitle || s.secondaryText,
          ctaLabel: s.ctaLabel,
          ctaType: s.ctaType,
          templateId: s.templateId,
          sport: s.sport,
          selectedStatKeys: s.selectedStatKeys,
          accent: s.accentColor,
        }));

      const spotlightSticker = stickerLayers.find((s) => s.stickerType === 'academy_spotlight' && s.academyId);
      const challengeSticker = stickerLayers.find((s) => s.stickerType === 'challenge_card' && s.challengeId);
      const memorySticker = stickerLayers.find((s) => s.stickerType === 'match_memory_card' && s.matchMemoryId);
      const momentSticker = stickerLayers.find((s) => s.stickerType === 'sports_moment' && s.matchId);

      const hasDestructivePhotoEdits =
        filterKey !== 'normal' ||
        effectKey !== 'none' ||
        Object.values(adjust).some((v) => v !== 0) ||
        staticBakedLayersCount > 0 ||
        Math.abs(baseTransform.rotation) > 1 ||
        (!reshareSource && (baseTransform.scale !== 1 || baseTransform.panX !== 0 || baseTransform.panY !== 0));

      const shouldReuseReshareMedia = Boolean(
        reshareSource && (mode !== 'image' || !hasDestructivePhotoEdits)
      );
      const shouldBakeTextAsImage = mode === 'text' && staticBakedLayersCount > 0;

      setUploadProgress((mode !== 'text' || shouldBakeTextAsImage) && !shouldReuseReshareMedia ? 1 : null);
      let uploadedUrl: string | undefined;
      let uploadedPublicId: string | undefined;
      let uploadedThumb: string | undefined;
      let uploadedDuration: number | null = mode === 'video' ? durationSeconds : null;
      let uploadedWidth: number | null = mediaDimensions.width;
      let uploadedHeight: number | null = mediaDimensions.height;
      let effectiveMediaType: 'image' | 'video' | 'text' = shouldBakeTextAsImage ? 'image' : mode;

      if (shouldReuseReshareMedia && reshareSource) {
        uploadedUrl = undefined;
        uploadedPublicId = '';
        uploadedThumb = reshareSource.thumbnailUrl || '';
        uploadedWidth = reshareSource.mediaWidth ?? uploadedWidth;
        uploadedHeight = reshareSource.mediaHeight ?? uploadedHeight;
      } else if (shouldBakeTextAsImage || (mode !== 'text' && (pendingFile || reshareSource))) {
        const finalFile =
          mode === 'video' ? pendingFile : (await bakeComposedPhotoFile(true)) || pendingFile;
        if (finalFile) {
          const videoPosterBlob =
            mode === 'video'
              ? pendingPosterBlob || (await extractVideoPosterBlob(finalFile).catch(() => null))
              : null;
          const uploaded = await communityService.uploadMedia(
            finalFile,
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
      }

      const aspectRatio =
        effectiveMediaType === 'text' || shouldBakeTextAsImage
          ? '9:16'
          : reshareSource && shouldReuseReshareMedia
            ? reshareSource.aspectRatio || deriveAspectRatio(uploadedWidth, uploadedHeight)
            : '9:16';

      let uploadedAudioUrl: string | undefined;
      let uploadedAudioPublicId: string | undefined;
      if (customAudioFile) {
        const audioRes = await communityService.uploadMedia(
          customAudioFile,
          'chat_audio',
          customAudioDuration || undefined
        );
        uploadedAudioUrl = audioRes.url;
        uploadedAudioPublicId = audioRes.publicId;
      }

      const created = await communityService.createHuddle({
        mediaType: effectiveMediaType,
        mediaUrl: uploadedUrl,
        mediaPublicId: uploadedPublicId,
        thumbnailUrl: uploadedThumb,
        durationSeconds: uploadedDuration,
        mediaWidth: uploadedWidth,
        mediaHeight: uploadedHeight,
        aspectRatio,
        muteOriginalAudio: effectiveMediaType === 'video' ? muteOriginalAudio : false,
        audioUrl: uploadedAudioUrl,
        audioPublicId: uploadedAudioPublicId,
        caption: caption.trim(),
        textCard: effectiveMediaType === 'text' ? { text: cardText.trim() || 'Huddle', bgStyle } : undefined,
        sportType,
        privacy,
        teamId: privacy === 'team_only' ? teamId : null,
        ...(/^https?:\/\//i.test(linkUrl.trim())
          ? {
              linkSticker: {
                url: linkUrl.trim(),
                label: linkLabel.trim().slice(0, 48) || 'Open Link',
              },
            }
          : {}),
        mentionedUsers: mentionedUsers.map((m) => ({ id: m.id, kind: m.kind })),
        showMentionedPeople: !hideMentionsForOthers,
        entityMentions: entityMentionsPayload,
        interactiveStickers: interactiveStickersPayload,
        ...(challengeSticker?.challengeId ? { challengeId: challengeSticker.challengeId } : {}),
        ...(memorySticker?.matchMemoryId ? { matchMemoryId: memorySticker.matchMemoryId } : {}),
        ...(spotlightSticker?.academyId
          ? {
              academySpotlight: {
                academyId: spotlightSticker.academyId,
                templateId: spotlightSticker.templateId || 'training_session',
                ctaType: spotlightSticker.ctaType || 'view_academy',
                ctaLabel: spotlightSticker.ctaLabel || 'View Academy',
              },
            }
          : {}),
        ...(momentSticker?.matchId
          ? {
              achievementMeta: {
                sourceMatchId: momentSticker.matchId,
                milestoneKey: momentSticker.milestoneKey || '',
                title: momentSticker.primaryText || momentSticker.label,
                sport: momentSticker.sport || '',
              },
            }
          : {}),
        ...(reshareSource
          ? {
              ...(reshareSource.postId
                ? { sharedPostId: reshareSource.postId }
                : { sharedHuddleId: reshareSource.huddleId }),
              reshareTransform: shouldReuseReshareMedia
                ? { scale: baseTransform.scale, panX: baseTransform.panX, panY: baseTransform.panY }
                : null,
            }
          : {}),
      });

      revokePreview();
      revokeAddedMediaUrls();
      setPendingFile(null);
      setPendingPreviewUrl('');
      setMediaDimensions({ width: null, height: null });
      onCreated(created);
      onClose();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to publish Huddle.');
      setError(msg);
      enqueueFailedUpload({
        kind: 'story',
        label: caption.trim() || cardText.trim() || 'Huddle story',
        errorMessage: msg,
      });
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  }

  const activeBg = TEXT_BG_STYLES.find((s) => s.id === bgStyle) || TEXT_BG_STYLES[0];
  const userAvatar = customerUser?.avatarUrl ? resolveApiMediaUrl(customerUser.avatarUrl) : '';
  const userInitial = (customerUser?.name || 'M').trim().charAt(0).toUpperCase();
  const currentAdjustValue = adjust[adjustKey];
  const adjustRange = activeAdjustMeta.max - activeAdjustMeta.min;
  const zeroPct = ((0 - activeAdjustMeta.min) / adjustRange) * 100;
  const valPct = ((currentAdjustValue - activeAdjustMeta.min) / adjustRange) * 100;
  const fillLeft = Math.min(zeroPct, valPct);
  const fillWidth = Math.abs(valPct - zeroPct);
  const currentFilterIdx = Math.max(0, STORY_FILTER_PRESETS.findIndex((f) => f.key === filterKey));

  const outerBackdrop = isDarkArena ? 'bg-black/85' : 'bg-slate-900/55';
  const sheetClass = isDarkArena
    ? 'bg-[#12151B] border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';
  const mutedText = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const modalPanelClass = 'bg-[#101520]/94 border-white/18 text-white';

  const renderMentionRow = (c: MentionCandidate) => {
    const already = mentionedUsers.some((m) => m.key === c.key);
    const av = c.avatarUrl ? resolveApiMediaUrl(c.avatarUrl) : '';
    return (
      <button
        key={c.key}
        type="button"
        onClick={() => handleSelectMention(c)}
        className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
      >
        <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-[#FF6B00] text-white flex items-center justify-center font-extrabold text-xs">
          {av ? <img src={av} alt="" className="w-full h-full object-cover" /> : (c.name || 'M').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[13px] font-bold truncate">{c.name}</span>
            {c.isVerified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
          </div>
          {c.subtitle && <p className="text-[11px] truncate text-slate-400">{c.subtitle}</p>}
        </div>
        {already ? (
          <span className="text-[10.5px] font-bold text-[#FF6B00] px-2 py-0.5 rounded-full bg-[#FF6B00]/15 shrink-0">
            Added
          </span>
        ) : (
          <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-200 shrink-0">
            Mention
          </span>
        )}
      </button>
    );
  };

  // Phase 1: Instagram-Style In-App Gallery Picker Sheet (unified photo + video + Drafts)
  if (phase === 'pick') {
    return createPortal(
      <>
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !pendingTrimFile && !submitting) onClose();
          }}
          className={`fixed inset-0 z-[90] backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 ${outerBackdrop}`}
        >
          <div className={`w-full sm:max-w-[440px] h-[82dvh] sm:h-[min(86dvh,740px)] rounded-t-[28px] sm:rounded-[28px] border shadow-2xl overflow-hidden flex flex-col ${sheetClass}`}>
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
              <span className={`w-10 h-1 rounded-full ${isDarkArena ? 'bg-white/25' : 'bg-slate-300'}`} />
            </div>
            <div className={`px-4 pt-2 pb-3 border-b flex items-center justify-between shrink-0 ${isDarkArena ? 'border-white/10' : 'border-slate-200'}`}>
              <div className="flex items-center gap-2 min-w-0">
                {draftsViewOpen && (
                  <button
                    type="button"
                    onClick={() => setDraftsViewOpen(false)}
                    aria-label="Back to gallery"
                    className={`w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer ${
                      isDarkArena ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate">
                    {draftsViewOpen ? `Drafts (${savedDrafts.length})` : 'Add to Your Huddle'}
                  </h2>
                  <p className={`text-[11px] truncate ${mutedText}`}>
                    {draftsViewOpen ? 'Tap any draft to continue editing' : 'Pick any photo or video from your gallery'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!draftsViewOpen && (
                  <>
                    <button
                      type="button"
                      onClick={() => setDraftsViewOpen(true)}
                      className={`h-8 px-3 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 border transition cursor-pointer ${
                        savedDrafts.length > 0
                          ? 'bg-[#0095F6] hover:bg-[#0081D6] border-[#0095F6] text-white'
                          : isDarkArena
                            ? 'bg-white/8 border-white/15 text-slate-200 hover:bg-white/12'
                            : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <Bookmark className="w-3 h-3" />
                      <span>Drafts{savedDrafts.length > 0 ? ` (${savedDrafts.length})` : ''}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStorySettingsOpen(true)}
                      aria-label="Story Settings"
                      title="Story Settings"
                      className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition cursor-pointer ${
                        isDarkArena
                          ? 'bg-white/10 hover:bg-white/18 border-white/15 text-slate-200 hover:text-[#FF6B00]'
                          : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 hover:text-[#EA580C]'
                      }`}
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className={`w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer ${
                    isDarkArena ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {(error || saveToast || preparing) && (
              <div className="px-3 pt-2.5 space-y-2 shrink-0">
                {error && (
                  <div className="p-2.5 rounded-xl bg-red-500/12 border border-red-500/35 text-xs text-red-500 font-semibold">
                    {error}
                  </div>
                )}
                {saveToast && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{saveToast}</span>
                  </div>
                )}
                {preparing && (
                  <div className="p-2.5 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 text-xs font-bold text-[#FF6B00] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Opening Huddle Editor...</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 min-h-0 flex flex-col pt-2.5">
              <InAppGalleryPicker
                isDarkArena={isDarkArena}
                items={recentGallery}
                loading={galleryLoading}
                allowMultiple={true}
                onOpenFullPicker={() => setGalleryPickerOpen(true)}
                onSelectFile={(f) => void handleUnifiedMediaFile(f)}
                onAddDeviceFiles={(files) => void handleAddDeviceFilesToPicker(files)}
                onOpenCamera={
                  Capacitor.isNativePlatform()
                    ? () => void handleNativePhotoSelect('CAMERA')
                    : undefined
                }
                onOpenText={() => {
                  revokePreview();
                  setPendingFile(null);
                  setPendingPreviewUrl('');
                  setPendingPosterBlob(null);
                  setMediaDimensions({ width: null, height: null });
                  setMode('text');
                  baseTransformRef.current = DEFAULT_BASE_TRANSFORM;
                  setBaseTransform(DEFAULT_BASE_TRANSFORM);
                  setActiveSheet('none');
                  setPhase('compose');
                }}
                drafts={savedDrafts.map((d) => ({
                  id: d.id,
                  thumbnailDataUrl: d.thumbnailDataUrl,
                  mode: d.mode,
                  cardText: d.cardText,
                  savedAt: d.savedAt,
                }))}
                draftsOpen={draftsViewOpen}
                onToggleDrafts={(v) => setDraftsViewOpen(v)}
                onResumeDraft={(id) => {
                  const found = savedDrafts.find((d) => d.id === id);
                  if (found) handleResumeDraft(found);
                }}
                onDeleteDraft={(id) => void handleDeleteDraft(id)}
              />
            </div>
          </div>
        </div>

        <VideoTrimmerModal
          open={Boolean(pendingTrimFile)}
          file={pendingTrimFile}
          maxDurationSeconds={15}
          title="Select ≤ 15s Clip for Your Huddle"
          onCancel={() => setPendingTrimFile(null)}
          onApply={(trimmed, trimmedDur) => {
            setPendingTrimFile(null);
            void stageVideoFile(trimmed, trimmedDur);
          }}
        />

        <InAppGalleryPickerModal
          open={galleryPickerOpen}
          mode="both"
          multiple={false}
          maxSelection={1}
          maxVideoDurationSec={15}
          title="Select Media for Huddle"
          onClose={() => setGalleryPickerOpen(false)}
          onConfirm={(files) => {
            const first = files[0];
            if (first) void handleUnifiedMediaFile(first);
          }}
        />

        <StorySettingsModal
          open={storySettingsOpen}
          onClose={() => setStorySettingsOpen(false)}
        />
      </>,
      document.body
    );
  }

  // Phase 2: Fullscreen Gesture-First Story Editor
  return createPortal(
    <>
      <div className="fixed inset-0 z-[90] flex items-center justify-center sm:p-4 select-none bg-black">
        <div className="relative w-full h-[100dvh] sm:w-[420px] sm:h-[min(92dvh,860px)] sm:rounded-[30px] sm:border sm:border-white/15 bg-black flex flex-col overflow-hidden shadow-2xl text-white">
          {/* Hidden multi-select gallery input for independent Add Media layers */}
          <input
            ref={addMediaInputRef}
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={(e) => void handleAddGalleryLayers(e)}
            className="hidden"
          />

          {/* FULL-SCREEN IMMERSIVE MEDIA CANVAS */}
          <div
            ref={stageRef}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            onWheel={handleStageWheel}
            className="relative flex-1 min-h-0 overflow-hidden rounded-[24px] bg-[#090B10] touch-none"
          >
            {/* Ambient blurred backdrop shown behind shrunk/panned/rotated media */}
            {mode !== 'text' && pendingPreviewUrl && (baseTransform.scale < 0.99 || baseTransform.panX !== 0 || baseTransform.panY !== 0 || Math.abs(baseTransform.rotation) > 0.5 || isReshareActive) && (
              <div
                aria-hidden="true"
                style={{
                  backgroundImage:
                    mode === 'image'
                      ? `url(${pendingPreviewUrl})`
                      : reshareSource?.thumbnailUrl
                        ? `url(${resolveApiMediaUrl(reshareSource.thumbnailUrl)})`
                        : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
                className="absolute inset-0 scale-110 blur-2xl opacity-40 pointer-events-none"
              />
            )}

            {/* Base Media Layer (Reshare fitted card OR freeform gesture-transformed media) */}
            {reshareSource ? (
              (() => {
                const layout = computeReshareLayerLayout({
                  stageWidth: stageSize.width,
                  stageHeight: stageSize.height,
                  mediaWidth: mediaDimensions.width || reshareSource.mediaWidth,
                  mediaHeight: mediaDimensions.height || reshareSource.mediaHeight,
                  aspectRatio: reshareSource.aspectRatio,
                  transform: {
                    scale: baseTransform.scale,
                    panX: baseTransform.panX,
                    panY: baseTransform.panY,
                  },
                  safeTop: 68,
                  safeBottom: 70,
                  safeSide: 14,
                  badgeInset: 10,
                });
                const creatorTag = reshareSource.creatorUsername
                  ? `@${reshareSource.creatorUsername}`
                  : `@${reshareSource.creatorName}`;
                return (
                  <>
                    <div
                      style={{
                        left: `${layout.rect.left}px`,
                        top: `${layout.rect.top}px`,
                        width: `${layout.rect.width}px`,
                        height: `${layout.rect.height}px`,
                        transform: `rotate(${baseTransform.rotation}deg)`,
                      }}
                      className="absolute rounded-2xl overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.55)] border border-white/15 bg-black transition-[filter] duration-200"
                    >
                      {mode === 'text' ? (
                        <div className={`w-full h-full flex items-center justify-center p-6 text-center ${activeBg.className}`}>
                          <p className="text-white font-display text-xl sm:text-2xl font-extrabold leading-snug break-words">
                            {cardText || reshareSource.textCard?.text}
                          </p>
                        </div>
                      ) : mode === 'video' ? (
                        pendingPreviewUrl ? (
                          <video
                            src={pendingPreviewUrl}
                            autoPlay
                            loop
                            muted={muteOriginalAudio}
                            playsInline
                            style={{ filter: combinedCssFilter }}
                            className="w-full h-full object-cover"
                          />
                        ) : null
                      ) : pendingPreviewUrl ? (
                        <img
                          src={pendingPreviewUrl}
                          alt="Reshared Huddle preview"
                          draggable={false}
                          style={{ filter: combinedCssFilter }}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>

                    {/* Permanent top-left creator attribution pill + icon-only mute/unmute directly to its right */}
                    <div
                      style={{
                        top: `${layout.attribution.top}px`,
                        left: `${layout.attribution.left}px`,
                      }}
                      className="absolute z-[35] flex items-center gap-1.5 max-w-[78%]"
                    >
                      <div className="pointer-events-none px-2.5 py-1 rounded-full bg-black/68 backdrop-blur-md border border-white/25 text-white text-[11px] font-extrabold tracking-tight shadow-lg flex items-center gap-1 min-w-0 truncate transition-[top,left] duration-75">
                        <AtSign className="w-3 h-3 text-[#FF6B00] shrink-0" />
                        <span className="truncate">{creatorTag.replace(/^@/, '')}</span>
                      </div>
                      {mode === 'video' && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setMuteOriginalAudio((prev) => !prev);
                          }}
                          aria-label={muteOriginalAudio ? 'Unmute story audio' : 'Mute story audio'}
                          className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center border backdrop-blur-md transition cursor-pointer ${
                            muteOriginalAudio
                              ? 'bg-red-500/85 border-red-300/60 text-white'
                              : 'bg-black/68 hover:bg-black/85 border-white/25 text-white'
                          }`}
                        >
                          {muteOriginalAudio ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </>
                );
              })()
            ) : mode === 'text' ? (
              <div className={`w-full h-full flex flex-col items-center justify-center p-8 text-center ${activeBg.className}`}>
                <textarea
                  rows={5}
                  maxLength={260}
                  value={cardText}
                  onChange={(e) => setCardText(e.target.value)}
                  placeholder="Type your Huddle update..."
                  className="w-full bg-transparent text-white placeholder-white/75 text-center font-display text-2xl sm:text-3xl font-extrabold leading-snug resize-none focus:outline-none"
                />
                <div className="mt-4 flex items-center gap-2">
                  {TEXT_BG_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBgStyle(st.id);
                      }}
                      aria-label={st.label}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${st.className} ${
                        bgStyle === st.id ? 'border-white scale-110' : 'border-white/40 opacity-80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div
                ref={baseMediaWrapRef}
                style={{
                  transform: `translate(${baseTransform.panX}%, ${baseTransform.panY}%) scale(${baseTransform.scale}) rotate(${baseTransform.rotation}deg)`,
                  transformOrigin: 'center center',
                }}
                className="w-full h-full flex items-center justify-center"
              >
                {mode === 'video' ? (
                  pendingPreviewUrl ? (
                    <video
                      src={pendingPreviewUrl}
                      autoPlay
                      loop
                      muted={muteOriginalAudio}
                      playsInline
                      style={{ filter: combinedCssFilter }}
                      className="w-full h-full object-cover rounded-[24px] shadow-[0_20px_54px_rgba(0,0,0,0.52)]"
                    />
                  ) : null
                ) : pendingPreviewUrl ? (
                  <img
                    src={pendingPreviewUrl}
                    alt="Huddle preview"
                    draggable={false}
                    style={{ filter: combinedCssFilter }}
                    className="w-full h-full object-cover rounded-[24px] shadow-[0_20px_54px_rgba(0,0,0,0.52)]"
                  />
                ) : null}
              </div>
            )}

            {/* Hidden audio input + preview player element for custom story voiceover */}
            <input
              ref={customAudioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  if (customAudioPreviewUrlRef.current && customAudioPreviewUrlRef.current.startsWith('blob:')) {
                    URL.revokeObjectURL(customAudioPreviewUrlRef.current);
                  }
                  setCustomAudioPreviewUrl(URL.createObjectURL(f));
                  setCustomAudioFile(f);
                  setCustomAudioDuration(0);
                  setIsPreviewingAudio(false);
                  setAudioControlsOpen(true);
                }
                e.target.value = '';
              }}
            />
            {customAudioPreviewUrl && (
              <audio
                ref={audioPreviewRef}
                src={customAudioPreviewUrl}
                onEnded={() => setIsPreviewingAudio(false)}
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0 && customAudioDuration <= 0) {
                    setCustomAudioDuration(Number(d.toFixed(1)));
                  }
                }}
                className="hidden"
              />
            )}

            {/* Compact Voice Audio Preview / Recording Bar (works on ALL story types) */}
            {(isRecordingAudio || (audioControlsOpen && customAudioFile)) && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-20 left-1/2 -translate-x-1/2 z-[42] flex items-center gap-2 px-3 py-2 rounded-full bg-black/80 backdrop-blur-xl border border-white/25 shadow-2xl text-white max-w-[92%]"
              >
                {isRecordingAudio ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                    <span className="text-[11px] font-bold tabular-nums whitespace-nowrap">
                      Recording {recordElapsedSec}s
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleCustomAudioRecording()}
                      aria-label="Stop recording"
                      className="w-7 h-7 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-white text-white" />
                    </button>
                  </>
                ) : customAudioFile ? (
                  <>
                    <button
                      type="button"
                      onClick={toggleAudioPreviewPlayback}
                      aria-label={isPreviewingAudio ? 'Pause voice preview' : 'Play voice preview'}
                      className="w-7 h-7 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {isPreviewingAudio ? (
                        <Pause className="w-3.5 h-3.5 fill-white text-white" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
                      )}
                    </button>
                    <span className="text-[11px] font-bold tabular-nums whitespace-nowrap">
                      {customAudioDuration > 0 ? `${Math.round(customAudioDuration)}s` : 'Audio'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleCustomAudioRecording()}
                      aria-label="Re-record voice audio"
                      title="Re-record"
                      className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cleanupCustomAudio(true)}
                      aria-label="Discard voice audio"
                      title="Discard"
                      className="w-7 h-7 rounded-full bg-white/15 hover:bg-red-500/80 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : null}
              </div>
            )}

            {/* Effect Tint Veil */}
            {activeEffect.tint && (
              <div aria-hidden="true" style={{ background: activeEffect.tint }} className="absolute inset-0 pointer-events-none" />
            )}

            {/* Fade Veil */}
            {adjust.fade > 0 && (
              <div
                aria-hidden="true"
                style={{ backgroundColor: `rgba(255,255,255,${(adjust.fade / 100) * 0.35})` }}
                className="absolute inset-0 pointer-events-none"
              />
            )}

            {/* Vignette Veil */}
            {adjust.vignette > 0 && (
              <div
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle, transparent 36%, rgba(0,0,0,${(adjust.vignette / 100) * 0.85}) 100%)`,
                }}
                className="absolute inset-0 pointer-events-none"
              />
            )}

            {/* Smart Alignment Guides (Center + Edges) */}
            {guides.active && (
              <div className="pointer-events-none absolute inset-0 z-30">
                <div className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1.5px] transition-opacity ${guides.xCenter ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8] opacity-100' : 'opacity-0'}`} />
                <div className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1.5px] transition-opacity ${guides.yCenter ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8] opacity-100' : 'opacity-0'}`} />
                <div className={`absolute top-0 bottom-0 left-[10%] w-px transition-opacity ${guides.leftEdge ? 'bg-orange-400 opacity-90' : 'opacity-0'}`} />
                <div className={`absolute top-0 bottom-0 right-[10%] w-px transition-opacity ${guides.rightEdge ? 'bg-orange-400 opacity-90' : 'opacity-0'}`} />
                <div className={`absolute left-0 right-0 top-[12%] h-px transition-opacity ${guides.topEdge ? 'bg-orange-400 opacity-90' : 'opacity-0'}`} />
                <div className={`absolute left-0 right-0 bottom-[12%] h-px transition-opacity ${guides.bottomEdge ? 'bg-orange-400 opacity-90' : 'opacity-0'}`} />
              </div>
            )}

            {/* Independent Movable / Resizable / Rotatable Layers (Added Media, Stickers, Texts) */}
            {sortedLayers.map((layer) => {
              const isSelected = selectedLayerId === layer.id;
              const isMediaLayer = layer.kind === 'media';
              const mediaShape: StoryMediaShape = isMediaLayer ? layer.shape || 'rounded' : 'rounded';
              const mediaAspect = isMediaLayer
                ? mediaShape === 'circle' || mediaShape === 'heart' || mediaShape === 'star'
                  ? '1'
                  : mediaShape === 'pill'
                    ? layer.aspectRatio >= 1 ? '1.55' : '0.68'
                    : String(layer.aspectRatio || 1)
                : '1';
              return (
                <div
                  key={layer.id}
                  ref={(el) => {
                    if (el) layerNodeMapRef.current.set(layer.id, el);
                    else layerNodeMapRef.current.delete(layer.id);
                  }}
                  data-layer-item="true"
                  onPointerDown={(e) => handleLayerPointerDown(e, layer)}
                  onPointerMove={handleLayerPointerMove}
                  onPointerUp={handleLayerPointerUp}
                  onPointerCancel={handleLayerPointerUp}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (layer.kind === 'text') openExistingTextEditor(layer);
                  }}
                  style={{
                    left: `${layer.x}%`,
                    top: `${layer.y}%`,
                    zIndex: layer.zIndex,
                    transform: `translate(-50%, -50%) scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                    touchAction: 'none',
                  }}
                  className={`absolute cursor-grab active:cursor-grabbing select-none ${
                    isSelected && !isMediaLayer
                      ? 'ring-2 ring-white/85 ring-offset-2 ring-offset-transparent rounded-xl'
                      : ''
                  }`}
                >
                  {layer.kind === 'media' ? (
                    <div
                      style={{
                        width: '180px',
                        aspectRatio: mediaAspect,
                        ...getMediaShapeCss(mediaShape),
                      }}
                      className="overflow-hidden shadow-2xl bg-black transition-[border-radius,clip-path,aspect-ratio] duration-150"
                    >
                      {layer.mediaType === 'video' ? (
                        <video src={layer.previewUrl} autoPlay loop muted playsInline className="w-full h-full object-cover pointer-events-none" />
                      ) : (
                        <img src={layer.previewUrl} alt="" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                      )}
                    </div>
                  ) : layer.kind === 'sticker' ? (
                    <StoryStickerCardView sticker={layer} />
                  ) : (
                    (() => {
                      const fontOpt =
                        FONT_STYLE_OPTIONS.find((f) => f.key === layer.fontStyle) || FONT_STYLE_OPTIONS[0];
                      const bgCls =
                        layer.bgStyle === 'solid'
                          ? 'bg-slate-950/92 px-3.5 py-1.5 rounded-xl shadow-xl'
                          : layer.bgStyle === 'translucent'
                            ? 'bg-white/20 backdrop-blur-md border border-white/30 px-3.5 py-1.5 rounded-xl shadow-lg'
                            : layer.bgStyle === 'warm'
                              ? 'bg-[#FF6B00] px-3.5 py-1.5 rounded-xl shadow-xl'
                              : '';
                      const alignCls =
                        layer.align === 'left' ? 'text-left' : layer.align === 'right' ? 'text-right' : 'text-center';
                      return (
                        <div
                          style={{
                            color: layer.bgStyle === 'warm' ? '#FFFFFF' : layer.color,
                            textShadow:
                              layer.bgStyle === 'neon'
                                ? `0 0 18px ${layer.color === '#0F172A' ? '#FF6B00' : layer.color}, 0 0 6px #FF6B00`
                                : layer.bgStyle === 'none'
                                  ? '0 2px 12px rgba(0,0,0,0.68)'
                                  : 'none',
                          }}
                          className={`max-w-[260px] whitespace-pre-wrap break-words text-[26px] leading-tight ${fontOpt.className} ${alignCls} ${bgCls}`}
                        >
                          {layer.text}
                        </div>
                      );
                    })()
                  )}
                </div>
              );
            })}

            {/* Trash Drop Target */}
            {guides.active && (
              <div className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 z-40">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all backdrop-blur-md ${
                    guides.overTrash
                      ? 'bg-red-600 border-red-300 scale-125 text-white'
                      : 'bg-white/18 border-white/40 text-white'
                  }`}
                >
                  <Trash2 className="w-5 h-5" />
                </div>
              </div>
            )}

            {/* Live Center Adjustment Indicator Line */}
            {isAdjustDragging && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-2 px-8">
                <span className="px-3.5 py-1 rounded-full bg-white/18 backdrop-blur-xl text-white text-sm font-extrabold tabular-nums border border-white/30">
                  {activeAdjustMeta.label} {currentAdjustValue > 0 ? `+${currentAdjustValue}` : currentAdjustValue}
                </span>
                <div className="relative w-full h-[2.5px] bg-white/35 rounded-full overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 bg-[#FF6B00]"
                    style={{ left: `${fillLeft}%`, width: `${Math.max(1.5, fillWidth)}%` }}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 w-[2px] h-3 bg-white"
                    style={{ left: `${zeroPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* TOP-LEFT GLASS-DROP CONTROLS (hidden while in Text Editing Mode) */}
            {!textEditOpen && (
              <div className="absolute top-[max(0.85rem,env(safe-area-inset-top,0px))] left-3.5 z-30 flex items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setDiscardConfirmOpen(true)}
                  aria-label="Back"
                  className={DROPLET_BTN}
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                {historyPast.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    aria-label="Undo"
                    className={DROPLET_SM}
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                )}
                {historyFuture.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRedo}
                    aria-label="Redo"
                    className={DROPLET_SM}
                  >
                    <Redo2 className="w-4 h-4" />
                  </button>
                )}
                {hasAnyEdits && (
                  <button
                    type="button"
                    onClick={handleResetEdits}
                    aria-label="Reset edits"
                    className={DROPLET_SM}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                {!reshareSource && mode === 'video' && (
                  <button
                    type="button"
                    onClick={() => setMuteOriginalAudio((prev) => !prev)}
                    aria-label={muteOriginalAudio ? 'Unmute story video' : 'Mute story video'}
                    className={muteOriginalAudio ? DROPLET_BTN_ACTIVE : DROPLET_SM}
                  >
                    {muteOriginalAudio ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            )}

            {/* RIGHT-SIDE VERTICAL TRANSLUCENT DROPLET TOOLBAR (ICON-ONLY, EXACT ORDER, @ LAST) */}
            {!textEditOpen && activeSheet === 'none' && (
              <div className="absolute right-3 top-[max(1rem,env(safe-area-inset-top,0px))] z-30 flex flex-col items-center gap-3">
                {/* 1. Text */}
                <button
                  type="button"
                  onClick={() => openNewTextEditor()}
                  aria-label="Add text"
                  className={DROPLET_BTN}
                >
                  <Type className="w-5 h-5" strokeWidth={2.3} />
                </button>

                {/* 2. Stickers */}
                <button
                  type="button"
                  onClick={() => setActiveSheet('stickers')}
                  aria-label="Open stickers"
                  className={DROPLET_BTN}
                >
                  <Smile className="w-5 h-5" strokeWidth={2.1} />
                </button>

                {/* 3. Effects */}
                <button
                  type="button"
                  onClick={() => setActiveSheet('effects')}
                  aria-label="Effects"
                  className={effectKey !== 'none' ? DROPLET_BTN_ACTIVE : DROPLET_BTN}
                >
                  <Sparkles className="w-5 h-5" strokeWidth={2.1} />
                </button>

                {/* 4. Adjust */}
                <button
                  type="button"
                  onClick={() => setActiveSheet('adjust')}
                  aria-label="Adjust"
                  className={Object.values(adjust).some((v) => v !== 0) ? DROPLET_BTN_ACTIVE : DROPLET_BTN}
                >
                  <SlidersHorizontal className="w-5 h-5" strokeWidth={2.1} />
                </button>

                {/* 5. Music (Original Music Library purpose — never used for mute/unmute) */}
                <button
                  type="button"
                  onClick={triggerMusicComingSoon}
                  aria-label="Music library"
                  className={DROPLET_BTN}
                >
                  <Music className="w-5 h-5" strokeWidth={2.1} />
                </button>

                {/* 6. Voice Recording / Add Audio (directly below Music, available on ALL story types) */}
                <button
                  type="button"
                  onClick={() => {
                    if (customAudioFile && !isRecordingAudio) {
                      setAudioControlsOpen((prev) => !prev);
                    } else {
                      void toggleCustomAudioRecording();
                    }
                  }}
                  aria-label={
                    isRecordingAudio
                      ? 'Stop voice recording'
                      : customAudioFile
                        ? 'Preview or edit recorded voice audio'
                        : 'Record voice audio'
                  }
                  className={`relative ${
                    isRecordingAudio
                      ? 'w-11 h-11 rounded-full bg-red-600/90 hover:bg-red-500 active:scale-95 backdrop-blur-xl border border-red-300 shadow-[0_0_20px_rgba(239,68,68,0.55)] text-white flex items-center justify-center transition-all cursor-pointer animate-pulse'
                      : customAudioFile
                        ? DROPLET_BTN_ACTIVE
                        : DROPLET_BTN
                  }`}
                >
                  {isRecordingAudio ? (
                    <Square className="w-4 h-4 fill-white" />
                  ) : (
                    <Mic className="w-5 h-5" strokeWidth={2.1} />
                  )}
                  {customAudioFile && !isRecordingAudio && (
                    <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-black" />
                  )}
                </button>

                {/* 6. @ Mention — ALWAYS LAST */}
                <button
                  type="button"
                  onClick={() => {
                    setMentionedListOpen(false);
                    setMentionPromptOpen(true);
                  }}
                  aria-label="Mention users"
                  className={`relative ${mentionedUsers.length > 0 ? DROPLET_BTN_ACTIVE : DROPLET_BTN}`}
                >
                  <AtSign className="w-5 h-5" strokeWidth={2.3} />
                  {mentionedUsers.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-extrabold border border-white/80 flex items-center justify-center leading-none">
                      {mentionedUsers.length}
                    </span>
                  )}
                </button>
              </div>
            )}

            {/* Selected Layer Quick Action Strip — hidden for added media layers (buttonless Instagram-style!) */}
            {!textEditOpen && activeSheet === 'none' && selectedLayer && selectedLayer.kind !== 'media' && !guides.active && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 px-2 py-1.5 rounded-full bg-black/35 backdrop-blur-xl border border-white/22 shadow-xl flex items-center gap-1"
              >
                {selectedLayer.kind === 'text' && (
                  <button
                    type="button"
                    onClick={() => openExistingTextEditor(selectedLayer)}
                    aria-label="Edit text"
                    className="w-8 h-8 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => rotateLayer(selectedLayer.id, -15)}
                  aria-label="Rotate left"
                  className="w-8 h-8 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => rotateLayer(selectedLayer.id, 15)}
                  aria-label="Rotate right"
                  className="w-8 h-8 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveLayerZ(selectedLayer.id, 'up')}
                  aria-label="Bring forward"
                  className="w-8 h-8 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveLayerZ(selectedLayer.id, 'down')}
                  aria-label="Send backward"
                  className="w-8 h-8 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteLayer(selectedLayer.id)}
                  aria-label="Delete layer"
                  className="w-8 h-8 rounded-full bg-red-500/70 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Subtle Bottom-Left Audience & Mentioned Controls */}
            {!textEditOpen && activeSheet === 'none' && (
              <div className="absolute bottom-3 left-3.5 z-30 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSettingsOpen((v) => !v)}
                  className="px-2.5 h-8 rounded-full bg-black/32 hover:bg-black/48 backdrop-blur-xl border border-white/22 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  {privacy === 'public' ? (
                    <Globe className="w-3 h-3 text-[#FF8C33]" />
                  ) : privacy === 'followers' ? (
                    <Users className="w-3 h-3 text-[#FF8C33]" />
                  ) : (
                    <Lock className="w-3 h-3 text-[#FF8C33]" />
                  )}
                  <span>{privacy === 'public' ? 'Public' : privacy === 'followers' ? 'Followers' : 'Team'}</span>
                </button>
                {mentionedUsers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      setMentionedListOpen((v) => !v);
                    }}
                    className="px-2.5 h-8 rounded-full bg-black/32 hover:bg-black/48 backdrop-blur-xl border border-white/22 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {hideMentionsForOthers ? (
                      <EyeOff className="w-3 h-3 text-[#FF8C33]" />
                    ) : (
                      <Eye className="w-3 h-3 text-[#FF8C33]" />
                    )}
                    <span>{mentionedUsers.length} tagged</span>
                  </button>
                )}
              </div>
            )}

            {/* Brief fading shape indicator when single-tapping an added image */}
            {shapeToast && (
              <div className="pointer-events-none absolute top-[4.4rem] left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-white/18 backdrop-blur-xl border border-white/30 text-white text-[11px] font-extrabold tracking-wide shadow-lg">
                Shape: {shapeToast}
              </div>
            )}

            {/* Temporary Swipe Filter Name Indicator */}
            {filterToast && (
              <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-2">
                <span className="px-5 py-2 rounded-full bg-white/20 backdrop-blur-xl border border-white/35 text-white text-base font-extrabold tracking-tight shadow-2xl">
                  {filterToast}
                </span>
                <div className="flex items-center gap-1">
                  {STORY_FILTER_PRESETS.map((f, i) => (
                    <span
                      key={f.key}
                      className={`h-1 rounded-full transition-all ${
                        i === currentFilterIdx ? 'w-4 bg-[#FF6B00]' : 'w-1 bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Subtle Toasts */}
            {mentionToast && (
              <div className="absolute top-[4.4rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-black/45 border border-white/25 backdrop-blur-md text-white text-xs font-extrabold flex items-center gap-2 shadow-xl">
                <AtSign className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span className="whitespace-nowrap">{mentionToast}</span>
              </div>
            )}
            {musicToast && (
              <div className="absolute top-[4.4rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-black/45 border border-white/25 backdrop-blur-md text-white text-xs font-bold flex items-center gap-2 shadow-xl">
                <Music className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Music — Coming Soon</span>
              </div>
            )}
            {saveToast && (
              <div className="absolute top-[4.4rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-emerald-600/85 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5 shadow-xl">
                <Check className="w-3.5 h-3.5" />
                <span>{saveToast}</span>
              </div>
            )}

            {/* Error or Upload Progress */}
            {(error || submitting) && (
              <div className="absolute top-[4.6rem] inset-x-4 z-40">
                {error && (
                  <div className="px-3.5 py-2 rounded-xl bg-red-600/90 text-white text-xs font-semibold text-center shadow-lg">
                    {error}
                  </div>
                )}
                {submitting && (
                  <div className="px-3.5 py-2 rounded-xl bg-black/80 border border-white/15 backdrop-blur-md text-white text-xs font-bold space-y-1.5 shadow-lg">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B00]" />
                        <span>Publishing Huddle...</span>
                      </span>
                      {uploadProgress !== null && <span className="tabular-nums">{uploadProgress}%</span>}
                    </div>
                    {uploadProgress !== null && (
                      <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full bg-[#FF6B00] transition-all duration-150"
                          style={{ width: `${Math.min(100, Math.max(0, uploadProgress))}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Mentioned People List + Show Mentioned People to Others Toggle */}
            {mentionedListOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute bottom-14 left-3.5 z-40 w-[290px] max-h-[300px] rounded-2xl border backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden ${modalPanelClass}`}
              >
                <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
                  <span className="text-xs font-extrabold">Mentioned People ({mentionedUsers.length})</span>
                  <button type="button" onClick={() => setMentionedListOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setHideMentionsForOthers((v) => !v)}
                  className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 text-left hover:bg-white/5 cursor-pointer"
                >
                  <span className="inline-flex items-start gap-2 text-[11px] font-bold">
                    {hideMentionsForOthers ? (
                      <EyeOff className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                    )}
                    <span className="flex flex-col">
                      <span>Show Mentioned People to Others</span>
                      <span className="text-[10px] font-normal text-slate-400">
                        Teams, Academies &amp; Tournaments stay visible to all
                      </span>
                    </span>
                  </span>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      !hideMentionsForOthers ? 'bg-[#FF6B00] justify-end' : 'bg-white/20 justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow" />
                  </span>
                </button>
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  {mentionedUsers.map((m) => {
                    const av = m.avatarUrl ? resolveApiMediaUrl(m.avatarUrl) : '';
                    return (
                      <div key={m.key} className="px-2 py-1.5 rounded-xl bg-white/5 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full overflow-hidden bg-[#FF6B00] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                          {av ? <img src={av} alt="" className="w-full h-full object-cover" /> : m.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold truncate">{m.name}</p>
                          {m.subtitle && <p className="text-[10px] text-slate-400 truncate">{m.subtitle}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMention(m.key)}
                          aria-label={`Remove ${m.name}`}
                          className="p-1 text-red-400 hover:bg-red-500/15 rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Compact Huddle Settings Popover */}
            {settingsOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute bottom-14 left-3.5 z-40 w-64 rounded-2xl border backdrop-blur-xl p-3 space-y-2.5 shadow-2xl ${modalPanelClass}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">Huddle Details</span>
                  <button type="button" onClick={() => setSettingsOpen(false)} className="text-slate-400 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={400}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption (optional)..."
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs border bg-white/10 border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#FF6B00]"
                />
                <select
                  value={sportType}
                  onChange={(e) => setSportType(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs border bg-[#1B2130] border-white/15 text-white"
                >
                  <option value="">General Sports</option>
                  {SPORT_OPTIONS.map((sp) => (
                    <option key={sp} value={sp}>{sp}</option>
                  ))}
                </select>
                <select
                  value={privacy}
                  onChange={(e) =>
                    setPrivacy(
                      e.target.value as 'public' | 'followers' | 'team_only' | 'close_friends' | 'custom'
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs border bg-[#1B2130] border-white/15 text-white"
                >
                  <option value="public">Public (All Users)</option>
                  <option value="followers">Followers Only</option>
                  <option value="close_friends">Close Friends</option>
                  <option value="custom">Custom List</option>
                  <option value="team_only">My Team Squad Only</option>
                </select>
                {privacy === 'team_only' && (
                  <select
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border bg-[#1B2130] border-white/15 text-white"
                  >
                    <option value="">Choose team...</option>
                    {myTeams.map((tm) => (
                      <option key={tm.id} value={tm.id}>{tm.name}</option>
                    ))}
                  </select>
                )}
                <div className="pt-1 border-t border-white/10 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Link Sticker (Optional)
                  </p>
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border bg-[#1B2130] border-white/15 text-white placeholder:text-slate-500"
                  />
                  {linkUrl.trim() && (
                    <input
                      type="text"
                      value={linkLabel}
                      onChange={(e) => setLinkLabel(e.target.value)}
                      maxLength={48}
                      placeholder="Button label (e.g. Watch Match)"
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border bg-[#1B2130] border-white/15 text-white placeholder:text-slate-500"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Adjust Compact Bottom Sheet */}
            {activeSheet === 'adjust' && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-0 bottom-0 z-50 rounded-t-[24px] bg-[#0F131C]/92 backdrop-blur-xl border-t border-white/15 px-3.5 pt-2.5 pb-4 space-y-2.5 shadow-2xl animate-in slide-in-from-bottom duration-150"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white">Adjust</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setAdjust(DEFAULT_STORY_ADJUST);
                      }}
                      className="text-[11px] font-bold text-[#FF6B00] cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSheet('none')}
                      aria-label="Close adjust panel"
                      className="w-7 h-7 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth">
                  {STORY_ADJUST_ITEMS.map((item) => {
                    const active = adjustKey === item.key;
                    const changed = adjust[item.key] !== 0;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={(e) => {
                          setAdjustKey(item.key);
                          scrollTabIntoSmartView(e.currentTarget, true);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                          active
                            ? 'bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8C33]'
                            : changed
                              ? 'bg-white/14 border-white/25 text-white'
                              : 'bg-white/[0.05] border-white/10 text-slate-300'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => {
                      pushHistory();
                      setAdjust((prev) => ({ ...prev, [adjustKey]: 0 }));
                    }}
                    aria-label="Reset current adjustment"
                    className="p-1 text-slate-400 hover:text-[#FF6B00] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <div className="relative flex-1 h-7 flex items-center">
                    <div className="w-full flex items-center justify-between pointer-events-none">
                      {RULER_TICKS.map((t) => (
                        <span
                          key={t}
                          className={`rounded-full ${
                            t === 16 ? 'w-[2px] h-4 bg-white/80' : t % 4 === 0 ? 'w-[1px] h-2.5 bg-white/40' : 'w-[1px] h-1.5 bg-white/20'
                          }`}
                        />
                      ))}
                    </div>
                    <div
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-[2.5px] bg-[#FF6B00] rounded-full"
                      style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
                    />
                    <span
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#FF6B00] shadow"
                      style={{ left: `${valPct}%` }}
                    />
                    <input
                      type="range"
                      min={activeAdjustMeta.min}
                      max={activeAdjustMeta.max}
                      step={1}
                      value={currentAdjustValue}
                      onPointerDown={() => {
                        pushHistory();
                        setIsAdjustDragging(true);
                      }}
                      onPointerUp={() => setIsAdjustDragging(false)}
                      onPointerCancel={() => setIsAdjustDragging(false)}
                      onChange={(e) =>
                        setAdjust((prev) => ({ ...prev, [adjustKey]: Number(e.target.value) }))
                      }
                      className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                    />
                  </div>
                  <span className="w-8 text-right text-[11px] font-bold tabular-nums text-[#FF6B00]">
                    {currentAdjustValue > 0 ? `+${currentAdjustValue}` : currentAdjustValue}
                  </span>
                </div>
              </div>
            )}

            {/* Effects Compact Bottom Sheet */}
            {activeSheet === 'effects' && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-0 bottom-0 z-50 rounded-t-[24px] bg-[#0F131C]/92 backdrop-blur-xl border-t border-white/15 px-3.5 pt-2.5 pb-4 space-y-2.5 shadow-2xl animate-in slide-in-from-bottom duration-150"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white">Effects</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setEffectKey('none');
                      }}
                      className="text-[11px] font-bold text-[#FF6B00] cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSheet('none')}
                      aria-label="Close effects panel"
                      className="w-7 h-7 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5 scroll-smooth">
                  {STORY_EFFECT_PRESETS.map((ef) => {
                    const active = effectKey === ef.key;
                    return (
                      <button
                        key={ef.key}
                        type="button"
                        onClick={(e) => {
                          pushHistory();
                          setEffectKey(ef.key);
                          scrollTabIntoSmartView(e.currentTarget, true);
                        }}
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <div
                          className={`relative w-[62px] h-[50px] rounded-xl overflow-hidden border-2 transition-all ${
                            active ? 'border-[#FF6B00] scale-[1.04]' : 'border-white/15'
                          }`}
                        >
                          {mode === 'image' && pendingPreviewUrl ? (
                            <img
                              src={pendingPreviewUrl}
                              alt={ef.label}
                              style={{ filter: ef.css || undefined }}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-slate-800 to-orange-700" />
                          )}
                          {ef.tint && <div style={{ background: ef.tint }} className="absolute inset-0" />}
                        </div>
                        <span className={`text-[10px] font-bold ${active ? 'text-[#FF6B00]' : 'text-slate-300'}`}>
                          {ef.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Expandable Sticker & Media Drawer */}
            <StoryStickerDrawer
              open={activeSheet === 'stickers'}
              recentLabels={recentStickers}
              onClose={() => setActiveSheet('none')}
              onAddSticker={addStickerLayer}
              onOpenMention={() => setMentionPromptOpen(true)}
              onMusicTap={triggerMusicComingSoon}
              onTriggerAddMedia={() => addMediaInputRef.current?.click()}
              onOpenLiveScore={() => setLiveScorePickerOpen(true)}
              onOpenPlayerStats={() => setPlayerStatsPickerOpen(true)}
              onOpenAcademySpotlight={() => setAcademySpotlightOpen(true)}
              onOpenEcosystemHub={(t) => {
                setEcosystemHubTab(t);
                setEcosystemHubOpen(true);
              }}
              defaultPlayerName={customerUser?.name || 'Athlete'}
            />

            {/* Dedicated Text Editing Mode (ONLY top color bar + single BLUE tick visible!) */}
            <StoryTextEditOverlay
              open={textEditOpen}
              value={textDraftValue}
              color={textDraftColor}
              fontStyle={textDraftFont}
              bgStyle={textDraftBg}
              align={textDraftAlign}
              onChangeValue={setTextDraftValue}
              onChangeColor={setTextDraftColor}
              onChangeFontStyle={setTextDraftFont}
              onChangeBgStyle={setTextDraftBg}
              onChangeAlign={setTextDraftAlign}
              onCancel={() => {
                setTextEditOpen(false);
                setEditingTextId(null);
              }}
              onConfirm={confirmTextEdit}
            />

            {/* Full-screen Multi-Select Universal @ Mention Prompt */}
            <UniversalMentionModal
              open={mentionPromptOpen}
              onClose={() => setMentionPromptOpen(false)}
              onConfirm={handleUniversalMentionConfirm}
            />

            {/* Live Score Sticker Picker */}
            <LiveScorePickerModal
              open={liveScorePickerOpen}
              onClose={() => setLiveScorePickerOpen(false)}
              onSelect={(snapshot, displayMode) => {
                addStickerLayer({
                  kind: 'sticker',
                  stickerType: 'live_score',
                  isInteractiveOverlay: true,
                  label: snapshot.matchTitle,
                  matchId: snapshot.matchId,
                  streamId: snapshot.streamId,
                  tournamentId: snapshot.tournamentId || undefined,
                  displayMode,
                  scoreSnapshot: snapshot,
                  x: 50,
                  y: 52,
                  scale: 1,
                  rotation: 0,
                });
              }}
            />

            {/* Verified Player Stats Sticker Picker */}
            <PlayerStatsPickerModal
              open={playerStatsPickerOpen}
              onClose={() => setPlayerStatsPickerOpen(false)}
              onSelect={(snapshot, selectedKeys) => {
                addStickerLayer({
                  kind: 'sticker',
                  stickerType: 'player_stats',
                  isInteractiveOverlay: true,
                  label: snapshot.fullName,
                  playerProfileId: snapshot.playerProfileId || undefined,
                  sport: snapshot.selectedSport,
                  selectedStatKeys: selectedKeys,
                  statsSnapshot: snapshot,
                  x: 50,
                  y: 50,
                  scale: 1,
                  rotation: 0,
                });
              }}
            />

            {/* Academy Spotlight Template Picker */}
            <AcademySpotlightPickerModal
              open={academySpotlightOpen}
              onClose={() => setAcademySpotlightOpen(false)}
              onSelect={({ academy, template, ctaType, ctaLabel }) => {
                addStickerLayer({
                  kind: 'sticker',
                  stickerType: 'academy_spotlight',
                  isInteractiveOverlay: true,
                  academyId: academy.id,
                  templateId: template.id,
                  label: academy.name,
                  primaryText: template.headline,
                  secondaryText: template.label,
                  subtitle: `${academy.name}${academy.city ? ` · ${academy.city}` : ''}`,
                  accentColor: template.accent,
                  ctaType,
                  ctaLabel,
                  x: 50,
                  y: 52,
                  scale: 1,
                  rotation: 0,
                });
              }}
            />

            {/* MaidanLive Sports Ecosystem Hub (Replay, Team Huddle, Memories, Challenges, Moments) */}
            <SportsEcosystemHubModal
              open={ecosystemHubOpen}
              initialTab={ecosystemHubTab}
              onClose={() => setEcosystemHubOpen(false)}
              onPublishedHuddles={() => {
                onClose();
              }}
              onInsertAchievement={(sg) => {
                addStickerLayer({
                  kind: 'sticker',
                  stickerType: 'sports_moment',
                  isInteractiveOverlay: true,
                  label: sg.title,
                  primaryText: sg.title,
                  subtitle: sg.matchTitle,
                  matchId: sg.sourceMatchId,
                  sport: sg.sportType,
                  milestoneKey: sg.milestoneKey,
                  x: 50,
                  y: 48,
                  scale: 1,
                  rotation: 0,
                });
              }}
              onInsertChallenge={(ch) => {
                addStickerLayer({
                  kind: 'sticker',
                  stickerType: 'challenge_card',
                  isInteractiveOverlay: true,
                  challengeId: ch.id,
                  label: ch.title,
                  primaryText: ch.title,
                  subtitle: `${ch.sportType} · ${ch.difficulty}`,
                  ctaLabel: 'Accept Challenge',
                  x: 50,
                  y: 52,
                  scale: 1,
                  rotation: 0,
                });
              }}
              onInsertMatchMemory={(mm) => {
                addStickerLayer({
                  kind: 'sticker',
                  stickerType: 'match_memory_card',
                  isInteractiveOverlay: true,
                  matchMemoryId: mm.id,
                  label: mm.title,
                  primaryText: mm.title,
                  subtitle: mm.resultSummary || mm.sportType,
                  x: 50,
                  y: 52,
                  scale: 1,
                  rotation: 0,
                });
              }}
            />

            {/* Back Exit Confirmation Prompt: Save Draft / Discard / Cancel */}
            {discardConfirmOpen && (
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget && !savingDraft) setDiscardConfirmOpen(false);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute inset-0 z-[70] bg-black/40 backdrop-blur-sm flex items-center justify-center p-6"
              >
                <div className="w-full max-w-[295px] rounded-3xl border border-white/25 bg-black/62 backdrop-blur-xl p-5 text-center space-y-3 shadow-2xl text-white">
                  <div className="space-y-1 pb-1">
                    <h3 className="font-display text-base font-extrabold">Save before exiting?</h3>
                    <p className="text-xs opacity-80">Save as a draft to finish later, or discard your edits.</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    {!reshareSource && (
                      <button
                        type="button"
                        disabled={savingDraft}
                        onClick={() => void handleSaveDraftAndExit()}
                        className="w-full min-h-[44px] rounded-full bg-[#0095F6] hover:bg-[#0081D6] shadow-[0_4px_18px_rgba(0,149,246,0.45)] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {savingDraft ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                        <span>{savingDraft ? 'Saving Draft...' : 'Save Draft'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={resetDraftAndBackToPick}
                      className="w-full min-h-[42px] rounded-full bg-red-600/90 hover:bg-red-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={() => setDiscardConfirmOpen(false)}
                      className="w-full min-h-[40px] rounded-full border border-white/22 bg-white/12 hover:bg-white/20 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* COMPACT BOTTOM SHARING CONTROLS: Save | Your Huddle (hidden during Text Edit Mode) */}
          {!textEditOpen && (
            <div className="px-3.5 pt-2.5 pb-[max(0.85rem,calc(0.65rem+env(safe-area-inset-bottom,0px)))] bg-black flex items-center gap-2.5 shrink-0 z-30">
              <button
                type="button"
                disabled={savingLocal || submitting}
                onClick={() => void handleSaveLocally()}
                className="w-[34%] min-h-[50px] rounded-full border border-white/14 bg-[#16181F] hover:bg-[#1F222C] text-white flex items-center justify-center gap-2 transition-colors active:scale-[.98] cursor-pointer disabled:opacity-45"
              >
                {savingLocal ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-slate-200" />}
                <span className="text-[13px] font-bold text-slate-200">Save</span>
              </button>

              <button
                type="button"
                disabled={submitting || preparing}
                onClick={() => void handlePublish()}
                className="flex-1 min-h-[50px] rounded-full border border-white/14 bg-[#16181F] hover:bg-[#1F222C] text-white px-4 flex items-center justify-center gap-2.5 transition-colors active:scale-[.98] cursor-pointer disabled:opacity-50"
              >
                <span className="relative w-7 h-7 shrink-0">
                  {userAvatar ? (
                    <img src={userAvatar} alt="" className="w-7 h-7 rounded-full object-cover border border-white/25" />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-[#FF6B00] text-white text-xs font-extrabold flex items-center justify-center border border-white/25">
                      {userInitial}
                    </span>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#0095F6] border-[1.5px] border-[#16181F] text-white flex items-center justify-center">
                    <Plus className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                </span>
                <span className="text-[14px] font-extrabold tracking-tight">
                  {submitting ? 'Sharing...' : 'Your Huddle'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <VideoTrimmerModal
        open={Boolean(pendingTrimFile)}
        file={pendingTrimFile}
        maxDurationSeconds={15}
        title="Select ≤ 15s Clip for Your Huddle"
        onCancel={() => setPendingTrimFile(null)}
        onApply={(trimmed, trimmedDur) => {
          setPendingTrimFile(null);
          void stageVideoFile(trimmed, trimmedDur);
        }}
      />
    </>,
    document.body
  );
}

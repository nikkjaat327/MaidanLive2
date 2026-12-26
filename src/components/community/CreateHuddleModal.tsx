import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  AtSign,
  BadgeCheck,
  Camera,
  Check,
  Crop,
  Download,
  Eye,
  EyeOff,
  Film,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  Music,
  Pencil,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Users,
  Wand2,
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
import { scrollTabIntoSmartView } from '../../utils/smartTabScroll.ts';
import { computeReshareLayerLayout } from '../../utils/huddleReshareLayout.ts';
import {
  extractVideoPosterBlob,
  getVideoDurationSeconds,
  normalizeImageFileForUpload,
} from '../../utils/mediaProcessing.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import { VideoTrimmerModal } from './VideoTrimmerModal.tsx';

export interface HuddleReshareSource {
  huddleId: string;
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

type StoryTab = 'filters' | 'adjust' | 'effects' | 'stickers' | 'text' | 'draw';
type AdjustKey = 'brightness' | 'contrast' | 'saturation' | 'warmth' | 'fade' | 'vignette';

interface AdjustValues {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  fade: number;
  vignette: number;
}

interface StoryOverlay {
  id: string;
  kind: 'text' | 'sticker' | 'mention';
  text: string;
  mentionKey?: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  scale: number;
  color: string;
  style: 'classic' | 'box' | 'neon' | 'warm';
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

interface DrawStroke {
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>;
}

const DEFAULT_ADJUST: AdjustValues = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  fade: 0,
  vignette: 0,
};

const FILTER_PRESETS = [
  { key: 'normal', label: 'Normal', brightness: 100, contrast: 100, saturate: 100, sepia: 0, hue: 0, grayscale: 0 },
  { key: 'vibrant', label: 'Vibrant', brightness: 104, contrast: 112, saturate: 138, sepia: 0, hue: 0, grayscale: 0 },
  { key: 'warm', label: 'Warm', brightness: 104, contrast: 106, saturate: 118, sepia: 28, hue: -4, grayscale: 0 },
  { key: 'cool', label: 'Cool', brightness: 102, contrast: 108, saturate: 95, sepia: 0, hue: 14, grayscale: 0 },
  { key: 'bw', label: 'B&W', brightness: 104, contrast: 118, saturate: 0, sepia: 0, hue: 0, grayscale: 100 },
  { key: 'cinema', label: 'Cinema', brightness: 96, contrast: 122, saturate: 112, sepia: 10, hue: -6, grayscale: 0 },
] as const;

const EFFECT_PRESETS = [
  { key: 'none', label: 'None', css: '', tint: '' },
  { key: 'glow', label: 'Soft Glow', css: 'brightness(108%) contrast(94%) saturate(112%)', tint: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.22), transparent 65%)' },
  { key: 'golden', label: 'Golden', css: 'brightness(105%) contrast(108%) saturate(124%) sepia(18%)', tint: 'linear-gradient(160deg, rgba(255,145,0,0.22), rgba(255,80,0,0.08) 50%, transparent)' },
  { key: 'midnight', label: 'Floodlight', css: 'brightness(94%) contrast(118%) saturate(108%)', tint: 'radial-gradient(circle at 50% 10%, rgba(56,189,248,0.24), rgba(15,23,42,0.35) 75%)' },
  { key: 'retro', label: 'Film', css: 'brightness(102%) contrast(92%) sepia(24%) saturate(90%)', tint: 'linear-gradient(180deg, rgba(255,235,205,0.14), rgba(30,20,10,0.2))' },
  { key: 'noir', label: 'Noir', css: 'grayscale(100%) contrast(135%) brightness(96%)', tint: 'radial-gradient(circle, transparent 40%, rgba(0,0,0,0.45))' },
] as const;

const ADJUST_ITEMS: Array<{ key: AdjustKey; label: string; min: number; max: number }> = [
  { key: 'brightness', label: 'Brightness', min: -50, max: 50 },
  { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'warmth', label: 'Warmth', min: -50, max: 50 },
  { key: 'fade', label: 'Fade', min: 0, max: 50 },
  { key: 'vignette', label: 'Vignette', min: 0, max: 80 },
];

const TEXT_BG_STYLES = [
  { id: 'ember', label: 'Maidan Ember', className: 'bg-gradient-to-br from-[#EA580C] via-orange-600 to-amber-500' },
  { id: 'navy', label: 'Floodlight Navy', className: 'bg-gradient-to-br from-slate-950 via-slate-900 to-sky-900' },
  { id: 'turf', label: 'Turf Emerald', className: 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500' },
  { id: 'plum', label: 'Arena Dusk', className: 'bg-gradient-to-br from-rose-700 via-fuchsia-800 to-slate-900' },
];

const STICKER_OPTIONS = [
  '🔥', '🏆', '🏏', '⚽', '🤼', '🏐', '💪', '🎯', '⚡', '👑', '🥇', '🎉',
  'MATCH DAY', 'LIVE NOW', 'GAME ON', 'MVP', 'GO TEAM', 'TRAINING',
];

const COLOR_SWATCHES = ['#FFFFFF', '#FF6B00', '#FACC15', '#38BDF8', '#22C55E', '#F43F5E', '#0F172A'];
const RULER_TICKS = Array.from({ length: 33 }, (_, i) => i);

function followUserToCandidate(u: FollowUserItem, source: 'following' | 'follower' | 'all'): MentionCandidate {
  return {
    key: `user:${u.id}`,
    id: u.id,
    kind: 'user',
    name: u.name || u.username || 'Player',
    username: u.username || '',
    avatarUrl: u.avatarUrl || '',
    subtitle: [u.username ? `@${u.username}` : '', u.favoriteSport || '', u.city || ''].filter(Boolean).join(' · '),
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

  // Inline Instagram-style crop/resize state (no extra modal/buttons)
  const [cropMode, setCropMode] = useState(false);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [photoPan, setPhotoPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 }); // % offsets
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 390, height: 680 });

  // Story creative editor state
  const [activeTab, setActiveTab] = useState<StoryTab>('filters');
  const [propertiesOpen, setPropertiesOpen] = useState(true);
  const [filterKey, setFilterKey] = useState<(typeof FILTER_PRESETS)[number]['key']>('normal');
  const [effectKey, setEffectKey] = useState<(typeof EFFECT_PRESETS)[number]['key']>('none');
  const [adjustKey, setAdjustKey] = useState<AdjustKey>('brightness');
  const [adjust, setAdjust] = useState<AdjustValues>(DEFAULT_ADJUST);
  const [isAdjustDragging, setIsAdjustDragging] = useState(false);

  // Overlays (text / sticker / mention) + mention directory state
  const [overlays, setOverlays] = useState<StoryOverlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [dragSnap, setDragSnap] = useState<{ active: boolean; xCenter: boolean; yCenter: boolean; overTrash: boolean }>({
    active: false,
    xCenter: false,
    yCenter: false,
    overTrash: false,
  });
  const [textDraft, setTextDraft] = useState('');
  const [textStyle, setTextStyle] = useState<StoryOverlay['style']>('box');
  const [textColor, setTextColor] = useState('#FFFFFF');

  const [mentionPromptOpen, setMentionPromptOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [followingList, setFollowingList] = useState<MentionCandidate[]>([]);
  const [followersList, setFollowersList] = useState<MentionCandidate[]>([]);
  const [globalResults, setGlobalResults] = useState<MentionCandidate[]>([]);
  const [mentionLoadingSocial, setMentionLoadingSocial] = useState(false);
  const [mentionSearching, setMentionSearching] = useState(false);
  const [mentionedUsers, setMentionedUsers] = useState<MentionCandidate[]>([]);
  const [mentionedListOpen, setMentionedListOpen] = useState(false);
  const [hideMentionsForOthers, setHideMentionsForOthers] = useState(false);

  // Freehand drawing
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [drawColor, setDrawColor] = useState('#FFFFFF');
  const [drawSize, setDrawSize] = useState(6);

  // Floating translucent toasts & prompts
  const [musicToast, setMusicToast] = useState(false);
  const [mentionToast, setMentionToast] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [caption, setCaption] = useState('');
  const [cardText, setCardText] = useState('');
  const [bgStyle, setBgStyle] = useState('ember');
  const [sportType, setSportType] = useState('');
  const [privacy, setPrivacy] = useState<'public' | 'followers' | 'team_only'>('public');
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
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const mentionTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const overTrashRef = useRef(false);
  const socialLoadedRef = useRef(false);

  const photoPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const photoPanDragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const photoPinchRef = useRef<{ startDist: number; startZoom: number } | null>(null);
  const cornerResizeRef = useRef<{ active: boolean; startDist: number; startZoom: number } | null>(null);

  const dragOverlayRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const revokePreview = (url?: string) => {
    const target = url ?? previewUrlRef.current;
    if (target && target.startsWith('blob:')) {
      URL.revokeObjectURL(target);
    }
  };

  useEffect(() => {
    return () => {
      revokePreview();
      if (musicTimerRef.current) window.clearTimeout(musicTimerRef.current);
      if (mentionTimerRef.current) window.clearTimeout(mentionTimerRef.current);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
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
      setActiveTab('filters');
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
      setActiveTab(initialMode === 'text' ? 'text' : 'filters');
    }
    setCropMode(false);
    setPhotoZoom(1);
    setPhotoPan({ x: 0, y: 0 });
    setPropertiesOpen(true);
    setFilterKey('normal');
    setEffectKey('none');
    setAdjustKey('brightness');
    setAdjust(DEFAULT_ADJUST);
    setOverlays([]);
    setSelectedOverlayId(null);
    setStrokes([]);
    setTextDraft('');
    setMentionPromptOpen(false);
    setMentionQuery('');
    setGlobalResults([]);
    setMentionedUsers([]);
    setMentionedListOpen(false);
    setHideMentionsForOthers(false);
    setMusicToast(false);
    setMentionToast(null);
    setSaveToast(null);
    setDiscardConfirmOpen(false);
    setSettingsOpen(false);
    setCaption('');
    setPrivacy('public');
    setTeamId('');
    setPendingTrimFile(null);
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
  }, [open, initialMode, reshareSource?.huddleId, customerUser?.favoriteSport]);

  // Keep stage dimensions updated for coordinated reshare attribution positioning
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

  // Load Following & Followers when Mention prompt opens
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
        const mappedFollowers = followers
          .filter((u) => !followingIds.has(u.id))
          .map((u) => followUserToCandidate(u, 'follower'));
        setFollowingList(mappedFollowing);
        setFollowersList(mappedFollowers);
      })
      .finally(() => setMentionLoadingSocial(false));
  }, [mentionPromptOpen, customerUser?.id]);

  // Search all users & players (by username, name, or Player ID) debounced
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
    () => FILTER_PRESETS.find((f) => f.key === filterKey) || FILTER_PRESETS[0],
    [filterKey]
  );
  const activeEffect = useMemo(
    () => EFFECT_PRESETS.find((ef) => ef.key === effectKey) || EFFECT_PRESETS[0],
    [effectKey]
  );
  const activeAdjustMeta = useMemo(
    () => ADJUST_ITEMS.find((a) => a.key === adjustKey) || ADJUST_ITEMS[0],
    [adjustKey]
  );

  const combinedCssFilter = useMemo(() => {
    const brightness = Math.round(activeFilter.brightness + adjust.brightness);
    const contrast = Math.round(activeFilter.contrast + adjust.contrast - adjust.fade * 0.45);
    const saturate = Math.max(0, Math.round(activeFilter.saturate + adjust.saturation));
    const sepia = Math.max(0, Math.round(activeFilter.sepia + Math.max(0, adjust.warmth) * 0.8));
    const hue = Math.round(activeFilter.hue + Math.min(0, adjust.warmth) * 0.6);
    const base = `brightness(${Math.max(40, brightness)}%) contrast(${Math.max(40, contrast)}%) saturate(${saturate}%) sepia(${Math.min(100, sepia)}%) hue-rotate(${hue}deg) grayscale(${activeFilter.grayscale}%)`;
    return activeEffect.css ? `${base} ${activeEffect.css}` : base;
  }, [activeFilter, activeEffect, adjust]);

  // Deduplicated prioritized mention sections: Following -> Followers -> All Users & Players
  const mentionSections = useMemo(() => {
    const shownKeys = new Set<string>();
    const selfId = customerUser?.id || '';

    const following = followingList.filter((item) => {
      if (item.id === selfId || !matchesQuery(item, mentionQuery)) return false;
      shownKeys.add(item.key);
      return true;
    });

    const followers = followersList.filter((item) => {
      if (item.id === selfId || shownKeys.has(item.key) || !matchesQuery(item, mentionQuery)) return false;
      shownKeys.add(item.key);
      return true;
    });

    const everyone = globalResults.filter((item) => {
      if (item.kind === 'user' && item.id === selfId) return false;
      if (shownKeys.has(item.key)) return false;
      shownKeys.add(item.key);
      return true;
    });

    return { following, followers, everyone };
  }, [followingList, followersList, globalResults, mentionQuery, customerUser?.id]);

  // Redraw freehand canvas whenever strokes change
  useEffect(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const allStrokes = activeStrokeRef.current ? [...strokes, activeStrokeRef.current] : strokes;
    for (const s of allStrokes) {
      if (s.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size * (canvas.width / 390);
      ctx.moveTo(s.points[0].x * canvas.width, s.points[0].y * canvas.height);
      for (let i = 1; i < s.points.length; i += 1) {
        ctx.lineTo(s.points[i].x * canvas.width, s.points[i].y * canvas.height);
      }
      ctx.stroke();
    }
  }, [strokes, phase, mode]);

  if (!open || typeof document === 'undefined') return null;

  function triggerMusicComingSoon() {
    setMusicToast(true);
    if (musicTimerRef.current) window.clearTimeout(musicTimerRef.current);
    musicTimerRef.current = window.setTimeout(() => setMusicToast(false), 2200);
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

  function resetDraftAndBackToPick() {
    if (reshareSource) {
      setDiscardConfirmOpen(false);
      onClose();
      return;
    }
    revokePreview();
    setPendingFile(null);
    setPendingPreviewUrl('');
    setPendingPosterBlob(null);
    setDurationSeconds(null);
    setMediaDimensions({ width: null, height: null });
    setCropMode(false);
    setPhotoZoom(1);
    setPhotoPan({ x: 0, y: 0 });
    setFilterKey('normal');
    setEffectKey('none');
    setAdjust(DEFAULT_ADJUST);
    setOverlays([]);
    setSelectedOverlayId(null);
    setStrokes([]);
    setMentionedUsers([]);
    setHideMentionsForOthers(false);
    setMentionPromptOpen(false);
    setMentionedListOpen(false);
    setDiscardConfirmOpen(false);
    setSettingsOpen(false);
    setCaption('');
    setCardText('');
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
      const normalized = await normalizeImageFileForUpload(rawFile, 1920, 0.9);
      const nextUrl = URL.createObjectURL(normalized);
      const dims = await readImageDimensions(nextUrl);
      revokePreview();
      setMode('image');
      setPendingFile(normalized);
      setPendingPreviewUrl(nextUrl);
      setPendingPosterBlob(null);
      setDurationSeconds(null);
      setMediaDimensions(dims);
      setPhotoZoom(1);
      setPhotoPan({ x: 0, y: 0 });
      setCropMode(false);
      setActiveTab('filters');
      setPropertiesOpen(true);
      setPhase('compose');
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
    setCropMode(false);
    setActiveTab('filters');
    setPropertiesOpen(true);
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
      await stageImageFile(file);
      return;
    }
    const dur = await getVideoDurationSeconds(file);
    if (dur > 15.2) {
      setPendingTrimFile(file);
    } else {
      await stageVideoFile(file, dur);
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
      if (file) {
        await stageImageFile(file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  function handleSelectMention(candidate: MentionCandidate) {
    setMentionedUsers((prev) => {
      if (prev.some((m) => m.key === candidate.key)) return prev;
      return [...prev, candidate];
    });
    const displayTag = candidate.username ? `@${candidate.username}` : `@${candidate.name.replace(/\s+/g, '')}`;
    setOverlays((prev) => {
      if (prev.some((o) => o.mentionKey === candidate.key)) return prev;
      const offset = (prev.filter((o) => o.kind === 'mention').length % 4) * 7;
      return [
        ...prev,
        {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'mention',
          mentionKey: candidate.key,
          text: displayTag,
          x: 50,
          y: Math.min(72, 34 + offset),
          scale: 1,
          color: '#FFFFFF',
          style: 'box',
        },
      ];
    });
    setMentionPromptOpen(false);
    setMentionQuery('');
    showMentionNotice(candidate.name);
  }

  function handleRemoveMention(key: string) {
    setMentionedUsers((prev) => prev.filter((m) => m.key !== key));
    setOverlays((prev) => prev.filter((o) => o.mentionKey !== key));
  }

  function addOverlay(kind: StoryOverlay['kind'], rawText: string) {
    const cleaned = rawText.trim();
    if (!cleaned) return;
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const next: StoryOverlay = {
      id,
      kind,
      text: cleaned,
      x: 50,
      y: 44,
      scale: 1,
      color: textColor,
      style: textStyle,
    };
    setOverlays((prev) => [...prev, next]);
    setSelectedOverlayId(id);
  }

  // Inline photo crop / reshare pinch-zoom / drag handlers
  const isReshareActive = Boolean(reshareSource);
  const canTransformMedia = (cropMode && mode === 'image') || (isReshareActive && !(activeTab === 'draw' && propertiesOpen));
  const minZoomLimit = isReshareActive ? 0.45 : 1;
  const maxZoomLimit = isReshareActive ? 3.5 : 4;

  function clampPhotoPan(nx: number, ny: number, zoomVal: number) {
    if (isReshareActive) {
      const maxOffset = Math.max(42, zoomVal * 48);
      return {
        x: Math.max(-maxOffset, Math.min(maxOffset, nx)),
        y: Math.max(-maxOffset, Math.min(maxOffset, ny)),
      };
    }
    const maxOffset = Math.max(0, (zoomVal - 1) * 45);
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, nx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, ny)),
    };
  }

  function handlePhotoCropPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!canTransformMedia) return;
    if ((e.target as HTMLElement | null)?.closest('button, input, textarea, select')) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    photoPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (photoPointersRef.current.size === 1) {
      photoPinchRef.current = null;
      photoPanDragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: photoPan.x,
        origY: photoPan.y,
      };
    } else if (photoPointersRef.current.size >= 2) {
      photoPanDragRef.current.active = false;
      const [p1, p2] = Array.from(photoPointersRef.current.values());
      photoPinchRef.current = {
        startDist: Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        startZoom: photoZoom,
      };
    }
  }

  function handlePhotoCropPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!canTransformMedia || !photoPointersRef.current.has(e.pointerId)) return;
    photoPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (photoPointersRef.current.size >= 2 && photoPinchRef.current) {
      const [p1, p2] = Array.from(photoPointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const nextZoom = Math.min(
        maxZoomLimit,
        Math.max(minZoomLimit, photoPinchRef.current.startZoom * (dist / photoPinchRef.current.startDist))
      );
      setPhotoZoom(nextZoom);
      setPhotoPan((p) => clampPhotoPan(p.x, p.y, nextZoom));
      return;
    }

    if (photoPanDragRef.current.active) {
      const dxPct = ((e.clientX - photoPanDragRef.current.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - photoPanDragRef.current.startY) / rect.height) * 100;
      setPhotoPan(
        clampPhotoPan(
          photoPanDragRef.current.origX + dxPct,
          photoPanDragRef.current.origY + dyPct,
          photoZoom
        )
      );
    }
  }

  function handlePhotoCropPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    photoPointersRef.current.delete(e.pointerId);
    if (photoPointersRef.current.size < 2) photoPinchRef.current = null;
    if (photoPointersRef.current.size === 0) photoPanDragRef.current.active = false;
  }

  function handlePhotoWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (!canTransformMedia) return;
    e.preventDefault();
    const nextZoom = Math.min(maxZoomLimit, Math.max(minZoomLimit, photoZoom - e.deltaY * 0.003));
    setPhotoZoom(nextZoom);
    setPhotoPan((p) => clampPhotoPan(p.x, p.y, nextZoom));
  }

  function handleCornerResizeDown(e: React.PointerEvent<HTMLSpanElement>) {
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    cornerResizeRef.current = {
      active: true,
      startDist: Math.max(20, Math.hypot(e.clientX - cx, e.clientY - cy)),
      startZoom: photoZoom,
    };
  }

  function handleCornerResizeMove(e: React.PointerEvent<HTMLSpanElement>) {
    const r = cornerResizeRef.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!r?.active || !rect) return;
    e.stopPropagation();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const curDist = Math.hypot(e.clientX - cx, e.clientY - cy);
    // In reshare mode, dragging outward enlarges the media card; in crop mode, dragging inward crops tighter
    const ratio = isReshareActive
      ? curDist / Math.max(20, r.startDist)
      : r.startDist / Math.max(20, curDist);
    const nextZoom = Math.min(maxZoomLimit, Math.max(minZoomLimit, r.startZoom * ratio));
    setPhotoZoom(nextZoom);
    setPhotoPan((p) => clampPhotoPan(p.x, p.y, nextZoom));
  }

  function handleCornerResizeUp(e: React.PointerEvent<HTMLSpanElement>) {
    e.stopPropagation();
    cornerResizeRef.current = null;
  }

  // Draggable overlay handlers with Instagram-style center snap guide lines
  function handleOverlayPointerDown(e: React.PointerEvent, ov: StoryOverlay) {
    if (cropMode) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    setSelectedOverlayId(ov.id);
    dragOverlayRef.current = {
      id: ov.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: ov.x,
      origY: ov.y,
    };
    overTrashRef.current = false;
    setDragSnap({
      active: true,
      xCenter: Math.abs(ov.x - 50) < 2.5,
      yCenter: Math.abs(ov.y - 50) < 2.5,
      overTrash: false,
    });
  }

  function handleOverlayPointerMove(e: React.PointerEvent) {
    const drag = dragOverlayRef.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;
    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
    let nx = Math.max(8, Math.min(92, drag.origX + dxPct));
    let ny = Math.max(10, Math.min(88, drag.origY + dyPct));
    const snapX = Math.abs(nx - 50) < 3.2;
    const snapY = Math.abs(ny - 50) < 3.2;
    if (snapX) nx = 50;
    if (snapY) ny = 50;
    const overTrash = ny > 80 && Math.abs(nx - 50) < 16;
    overTrashRef.current = overTrash;
    setDragSnap({ active: true, xCenter: snapX, yCenter: snapY, overTrash });
    setOverlays((prev) => prev.map((o) => (o.id === drag.id ? { ...o, x: nx, y: ny } : o)));
  }

  function handleOverlayPointerUp() {
    const drag = dragOverlayRef.current;
    if (!drag) return;
    if (overTrashRef.current) {
      setOverlays((prev) => {
        const target = prev.find((o) => o.id === drag.id);
        if (target?.mentionKey) {
          setMentionedUsers((m) => m.filter((u) => u.key !== target.mentionKey));
        }
        return prev.filter((o) => o.id !== drag.id);
      });
      setSelectedOverlayId(null);
    }
    overTrashRef.current = false;
    dragOverlayRef.current = null;
    setDragSnap({ active: false, xCenter: false, yCenter: false, overTrash: false });
  }

  function handleDrawPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (activeTab !== 'draw' || !propertiesOpen || cropMode) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    activeStrokeRef.current = { color: drawColor, size: drawSize, points: [{ x: nx, y: ny }] };
  }

  function handleDrawPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!activeStrokeRef.current) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const st = activeStrokeRef.current;
    st.points.push({ x: nx, y: ny });
    const ctx = canvas.getContext('2d');
    if (ctx && st.points.length >= 2) {
      const a = st.points[st.points.length - 2];
      const b = st.points[st.points.length - 1];
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.size * (canvas.width / 390);
      ctx.beginPath();
      ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
      ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
      ctx.stroke();
    }
  }

  function handleDrawPointerUp() {
    if (!activeStrokeRef.current) return;
    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (completed.points.length > 0) {
      setStrokes((prev) => [...prev, completed]);
    }
  }

  function handleTabPress(tabKey: StoryTab) {
    setCropMode(false);
    if (tabKey === activeTab) {
      setPropertiesOpen((prev) => !prev);
    } else {
      setActiveTab(tabKey);
      setPropertiesOpen(true);
    }
  }

  async function bakeComposedPhotoFile(): Promise<File | null> {
    if (!pendingPreviewUrl || (!pendingFile && !reshareSource)) return pendingFile;
    const visibleOverlays = hideMentionsForOthers
      ? overlays.filter((o) => o.kind !== 'mention')
      : overlays;
    const hasVisualEdits =
      photoZoom !== 1 ||
      photoPan.x !== 0 ||
      photoPan.y !== 0 ||
      filterKey !== 'normal' ||
      effectKey !== 'none' ||
      Object.values(adjust).some((v) => v !== 0) ||
      visibleOverlays.length > 0 ||
      strokes.length > 0;
    if (!hasVisualEdits && !reshareSource) return pendingFile;

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('load failed'));
        el.src = pendingPreviewUrl;
      });

      const outW = 1080;
      const outH = 1920;
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return pendingFile;

      ctx.fillStyle = isDarkArena ? '#090B10' : '#0F172A';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      try {
        ctx.filter = combinedCssFilter;
      } catch {
        // ignore if unsupported
      }

      if (reshareSource) {
        const layout = computeReshareLayerLayout({
          stageWidth: outW,
          stageHeight: outH,
          mediaWidth: img.naturalWidth || reshareSource.mediaWidth,
          mediaHeight: img.naturalHeight || reshareSource.mediaHeight,
          aspectRatio: reshareSource.aspectRatio,
          transform: { scale: photoZoom, panX: photoPan.x, panY: photoPan.y },
          safeTop: 180,
          safeBottom: 200,
          safeSide: 40,
          badgeInset: 28,
        });
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(layout.rect.left, layout.rect.top, layout.rect.width, layout.rect.height, 44);
        ctx.clip();
        ctx.drawImage(img, layout.rect.left, layout.rect.top, layout.rect.width, layout.rect.height);
        ctx.restore();
      } else {
        const iw = img.naturalWidth || 1;
        const ih = img.naturalHeight || 1;
        const coverScale = Math.max(outW / iw, outH / ih) * photoZoom;
        const dw = iw * coverScale;
        const dh = ih * coverScale;
        const dx = (outW - dw) / 2 + (photoPan.x / 100) * outW;
        const dy = (outH - dh) / 2 + (photoPan.y / 100) * outH;
        ctx.drawImage(img, dx, dy, dw, dh);
      }
      ctx.restore();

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

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const s of strokes) {
        if (s.points.length < 2) continue;
        ctx.beginPath();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * (outW / 390);
        ctx.moveTo(s.points[0].x * outW, s.points[0].y * outH);
        for (let i = 1; i < s.points.length; i += 1) {
          ctx.lineTo(s.points[i].x * outW, s.points[i].y * outH);
        }
        ctx.stroke();
      }

      for (const ov of visibleOverlays) {
        const px = (ov.x / 100) * outW;
        const py = (ov.y / 100) * outH;
        ctx.save();
        ctx.translate(px, py);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (ov.kind === 'sticker' && ov.text.length <= 3) {
          ctx.font = `${Math.round(138 * ov.scale)}px sans-serif`;
          ctx.fillText(ov.text, 0, 0);
        } else {
          const fontSize = Math.round((ov.kind === 'mention' ? 50 : 56) * ov.scale);
          ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
          const metrics = ctx.measureText(ov.text);
          const bw = metrics.width + 80;
          const bh = fontSize + 48;

          if (ov.style === 'box' || ov.kind === 'mention' || ov.kind === 'sticker') {
            ctx.fillStyle =
              ov.kind === 'mention'
                ? 'rgba(255,255,255,0.94)'
                : ov.style === 'warm'
                  ? '#FF6B00'
                  : 'rgba(15,23,42,0.82)';
            ctx.beginPath();
            ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 28);
            ctx.fill();
            ctx.fillStyle = ov.kind === 'mention' ? '#EA580C' : '#FFFFFF';
          } else if (ov.style === 'warm') {
            ctx.fillStyle = '#FF6B00';
            ctx.beginPath();
            ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 26);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
          } else {
            ctx.fillStyle = ov.color;
            if (ov.style === 'neon') {
              ctx.shadowColor = '#FF6B00';
              ctx.shadowBlur = 24;
            } else {
              ctx.shadowColor = 'rgba(0,0,0,0.55)';
              ctx.shadowBlur = 14;
            }
          }
          ctx.fillText(ov.text, 0, 2);
        }
        ctx.restore();
      }

      // Note: Permanent creator attribution pill on reshared stories is ALSO rendered dynamically
      // by HuddleViewerModal from sharedFromHuddle metadata, and burned into baked image exports here.
      if (reshareSource) {
        const badgeText = reshareSource.creatorUsername
          ? `@${reshareSource.creatorUsername}`
          : `@${reshareSource.creatorName}`;
        const layout = computeReshareLayerLayout({
          stageWidth: outW,
          stageHeight: outH,
          mediaWidth: img.naturalWidth || reshareSource.mediaWidth,
          mediaHeight: img.naturalHeight || reshareSource.mediaHeight,
          aspectRatio: reshareSource.aspectRatio,
          transform: { scale: photoZoom, panX: photoPan.x, panY: photoPan.y },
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
        const bx = outW - layout.attribution.right - bw;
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
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
      );
      if (!blob) return pendingFile;
      return new File([blob], `maidanlive-story-${Date.now()}.jpg`, { type: 'image/jpeg' });
    } catch {
      return pendingFile;
    }
  }

  async function handleSaveLocally() {
    if (mode !== 'image' || (!pendingFile && !reshareSource) || savingLocal) return;
    setSavingLocal(true);
    try {
      const file = await bakeComposedPhotoFile();
      if (!file) {
        showSaveNotice('Could not save reshared image');
        return;
      }
      const dlUrl = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = file.name || `story-${Date.now()}.jpg`;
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
    if (mode === 'text' && !cardText.trim() && !reshareSource) {
      setError('Enter text for your story card.');
      return;
    }
    if (mode !== 'text' && !pendingFile && !reshareSource) {
      setError('Select a photo or short video (≤ 15s) first.');
      return;
    }
    if (privacy === 'team_only' && !teamId) {
      setError('Select which team can view this Team-only story.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const visibleOverlaysForBake = hideMentionsForOthers
        ? overlays.filter((o) => o.kind !== 'mention')
        : overlays;
      const hasDestructivePhotoEdits =
        filterKey !== 'normal' ||
        effectKey !== 'none' ||
        Object.values(adjust).some((v) => v !== 0) ||
        visibleOverlaysForBake.length > 0 ||
        strokes.length > 0;

      const shouldReuseReshareMedia = Boolean(
        reshareSource && (mode !== 'image' || !hasDestructivePhotoEdits)
      );

      setUploadProgress(mode !== 'text' && !shouldReuseReshareMedia ? 1 : null);
      let uploadedUrl: string | undefined;
      let uploadedPublicId: string | undefined;
      let uploadedThumb: string | undefined;
      let uploadedDuration: number | null = mode === 'video' ? durationSeconds : null;
      let uploadedWidth: number | null = mediaDimensions.width;
      let uploadedHeight: number | null = mediaDimensions.height;

      if (shouldReuseReshareMedia && reshareSource) {
        // Reuse original media directly — zero duplication!
        uploadedUrl = undefined;
        uploadedPublicId = '';
        uploadedThumb = reshareSource.thumbnailUrl || '';
        uploadedWidth = reshareSource.mediaWidth ?? uploadedWidth;
        uploadedHeight = reshareSource.mediaHeight ?? uploadedHeight;
      } else if (mode !== 'text' && (pendingFile || reshareSource)) {
        const finalFile =
          mode === 'image' ? (await bakeComposedPhotoFile()) || pendingFile : pendingFile;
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
        mode === 'text'
          ? '9:16'
          : reshareSource && shouldReuseReshareMedia
            ? reshareSource.aspectRatio || deriveAspectRatio(uploadedWidth, uploadedHeight)
            : deriveAspectRatio(uploadedWidth, uploadedHeight);

      const mentionPayload = mentionedUsers.map((m) => ({
        id: m.id,
        kind: m.kind,
      }));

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
        mentionedUsers: mentionPayload,
        showMentionedPeople: !hideMentionsForOthers,
        ...(reshareSource
          ? {
              sharedHuddleId: reshareSource.huddleId,
              reshareTransform: shouldReuseReshareMedia
                ? { scale: photoZoom, panX: photoPan.x, panY: photoPan.y }
                : null,
            }
          : {}),
      });
      revokePreview();
      setPendingFile(null);
      setPendingPreviewUrl('');
      setMediaDimensions({ width: null, height: null });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Failed to publish Story.'));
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

  const visibleOverlays = hideMentionsForOthers
    ? overlays.filter((o) => o.kind !== 'mention')
    : overlays;

  const editorTabs: Array<{ key: StoryTab; label: string; icon: typeof Sparkles }> = [
    { key: 'filters', label: 'Filters', icon: Sparkles },
    { key: 'adjust', label: 'Adjust', icon: SlidersHorizontal },
    { key: 'effects', label: 'Effects', icon: Wand2 },
    { key: 'stickers', label: 'Stickers', icon: Smile },
    { key: 'text', label: 'Text', icon: Type },
    { key: 'draw', label: 'Draw', icon: Pencil },
  ];

  // Theme-adaptive style tokens
  const outerBackdrop = isDarkArena ? 'bg-black/85' : 'bg-slate-900/55';
  const frameShell = isDarkArena
    ? 'bg-black sm:border-white/12 text-white'
    : 'bg-white sm:border-slate-200 text-slate-900';
  const sheetClass = isDarkArena
    ? 'bg-[#12151B] border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';
  const footerClass = isDarkArena ? 'bg-black' : 'bg-slate-50 border-t border-slate-200';
  const footerBtnClass = isDarkArena
    ? 'bg-[#1C1F26] hover:bg-[#252933] border-white/10 text-white'
    : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-900 shadow-xs';
  const mutedText = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const glassNoticeClass = isDarkArena
    ? 'bg-black/30 text-white border-white/25'
    : 'bg-white/30 text-slate-900 border-slate-900/15';
  const modalPanelClass = isDarkArena
    ? 'bg-[#12161E]/95 border-white/15 text-white'
    : 'bg-white/95 border-slate-200 text-slate-900';

  const renderMentionRow = (c: MentionCandidate) => {
    const already = mentionedUsers.some((m) => m.key === c.key);
    const av = c.avatarUrl ? resolveApiMediaUrl(c.avatarUrl) : '';
    return (
      <button
        key={c.key}
        type="button"
        onClick={() => handleSelectMention(c)}
        className={`w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
          isDarkArena ? 'hover:bg-white/10' : 'hover:bg-slate-100'
        }`}
      >
        <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-[#FF6B00] text-white flex items-center justify-center font-extrabold text-xs">
          {av ? <img src={av} alt="" className="w-full h-full object-cover" /> : (c.name || 'M').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[13px] font-bold truncate">{c.name}</span>
            {c.isVerified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
          </div>
          {c.subtitle && (
            <p className={`text-[11px] truncate ${mutedText}`}>{c.subtitle}</p>
          )}
        </div>
        {already ? (
          <span className="text-[10.5px] font-bold text-[#FF6B00] px-2 py-0.5 rounded-full bg-[#FF6B00]/12 shrink-0">
            Added
          </span>
        ) : (
          <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
            isDarkArena ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
          }`}>
            Mention
          </span>
        )}
      </button>
    );
  };

  // Phase 1: Theme-aware Picker Sheet
  if (phase === 'pick') {
    return createPortal(
      <>
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !pendingTrimFile && !submitting) onClose();
          }}
          className={`fixed inset-0 z-[90] backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 ${outerBackdrop}`}
        >
          <div
            className={`w-full sm:max-w-[440px] rounded-t-[28px] sm:rounded-[28px] border shadow-2xl overflow-hidden ${sheetClass}`}
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <span className={`w-10 h-1 rounded-full ${isDarkArena ? 'bg-white/25' : 'bg-slate-300'}`} />
            </div>
            <div
              className={`px-5 pt-3 pb-3.5 border-b flex items-center justify-between ${
                isDarkArena ? 'border-white/10' : 'border-slate-200'
              }`}
            >
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight">Add to Your Story</h2>
                <p className={`text-[11.5px] ${mutedText}`}>Visible to your network for 24 hours</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className={`w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer ${
                  isDarkArena ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3 pb-[max(1.25rem,calc(1rem+env(safe-area-inset-bottom,0px)))]">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/12 border border-red-500/35 text-xs text-red-500 font-semibold">
                  {error}
                </div>
              )}

              {preparing && (
                <div className="p-3 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 text-xs font-bold text-[#FF6B00] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Opening Story Editor...</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {Capacitor.isNativePlatform() ? (
                  <div
                    className={`min-h-[136px] p-4 rounded-2xl border border-dashed flex flex-col items-center justify-center text-center gap-2.5 ${
                      isDarkArena
                        ? 'border-[#FF6B00]/50 bg-[#1B1512]'
                        : 'border-[#FF6B00]/55 bg-orange-50/75'
                    }`}
                  >
                    <span className="w-11 h-11 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shadow-[0_6px_18px_rgba(255,107,0,0.35)]">
                      <ImagePlus className="w-5 h-5" />
                    </span>
                    <p className="text-sm font-bold">Photo Story</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleNativePhotoSelect('CAMERA')}
                        className="px-2.5 py-1 rounded-lg bg-[#FF6B00] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Camera className="w-3 h-3" /> Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleNativePhotoSelect('PHOTOS')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          isDarkArena ? 'bg-white/10 text-white' : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        Gallery
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    className={`min-h-[136px] p-4 rounded-2xl border border-dashed flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors ${
                      isDarkArena
                        ? 'border-[#FF6B00]/50 bg-gradient-to-br from-[#231610] to-[#14171D] hover:border-[#FF6B00]'
                        : 'border-[#FF6B00]/55 bg-orange-50/75 hover:bg-orange-50'
                    }`}
                  >
                    <span className="w-12 h-12 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shadow-[0_6px_20px_rgba(255,107,0,0.38)]">
                      <ImagePlus className="w-6 h-6" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold">Select Photo</p>
                      <p className={`text-[11px] mt-0.5 ${mutedText}`}>Filters, adjust, stickers &amp; draw</p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={preparing}
                      onChange={(e) => void handleFileSelect(e, 'image')}
                      className="hidden"
                    />
                  </label>
                )}

                <label
                  className={`min-h-[136px] p-4 rounded-2xl border border-dashed flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors ${
                    isDarkArena
                      ? 'border-sky-400/40 bg-gradient-to-br from-[#101E30] to-[#14171D] hover:border-sky-400'
                      : 'border-sky-300 bg-sky-50/80 hover:bg-sky-50'
                  }`}
                >
                  <span
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      isDarkArena
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                        : 'bg-sky-600 text-white shadow-sm'
                    }`}
                  >
                    <Film className="w-6 h-6" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">Select Video</p>
                    <p className={`text-[11px] mt-0.5 inline-flex items-center gap-1 ${mutedText}`}>
                      <Scissors className="w-3 h-3 text-sky-500" />
                      <span>Up to 15s clip</span>
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv"
                    disabled={preparing}
                    onChange={(e) => void handleFileSelect(e, 'video')}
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
                  setActiveTab('text');
                  setPropertiesOpen(true);
                  setPhase('compose');
                }}
                className={`w-full min-h-[52px] px-4 rounded-2xl border flex items-center justify-center gap-2 text-sm font-bold transition-colors cursor-pointer ${
                  isDarkArena
                    ? 'bg-white/[0.06] hover:bg-white/[0.1] border-white/10 text-white'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900'
                }`}
              >
                <Type className="w-4 h-4 text-[#FF6B00]" />
                <span>Create Styled Text Story</span>
                <Sparkles className="w-4 h-4 text-amber-500" />
              </button>
            </div>
          </div>
        </div>

        <VideoTrimmerModal
          open={Boolean(pendingTrimFile)}
          file={pendingTrimFile}
          maxDurationSeconds={15}
          title="Select ≤ 15s Clip for Your Story"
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

  // Phase 2: Fullscreen Theme-Aware Story Editor
  return createPortal(
    <>
      <div className={`fixed inset-0 z-[90] flex items-center justify-center sm:p-4 select-none ${isDarkArena ? 'bg-black' : 'bg-slate-900/70 backdrop-blur-xs'}`}>
        <div
          className={`relative w-full h-[100dvh] sm:w-[420px] sm:h-[min(92dvh,860px)] sm:rounded-[30px] sm:border flex flex-col overflow-hidden shadow-2xl ${frameShell}`}
        >
          {/* FULL-BLEED 9:16 STORY CANVAS */}
          <div
            ref={stageRef}
            onClick={() => setSelectedOverlayId(null)}
            onPointerDown={handlePhotoCropPointerDown}
            onPointerMove={handlePhotoCropPointerMove}
            onPointerUp={handlePhotoCropPointerUp}
            onPointerCancel={handlePhotoCropPointerUp}
            onWheel={handlePhotoWheel}
            className={`relative flex-1 min-h-0 overflow-hidden bg-[#090B10] ${
              canTransformMedia ? 'cursor-grab active:cursor-grabbing touch-none' : ''
            }`}
          >
            {/* Background Media Layer (Reshare uses coordinated fitted preview + separate permanent attribution layer) */}
            {reshareSource ? (
              (() => {
                const layout = computeReshareLayerLayout({
                  stageWidth: stageSize.width,
                  stageHeight: stageSize.height,
                  mediaWidth: mediaDimensions.width || reshareSource.mediaWidth,
                  mediaHeight: mediaDimensions.height || reshareSource.mediaHeight,
                  aspectRatio: reshareSource.aspectRatio,
                  transform: { scale: photoZoom, panX: photoPan.x, panY: photoPan.y },
                  safeTop: 64,
                  safeBottom: 70,
                  safeSide: 14,
                  badgeInset: 10,
                });
                const creatorTag = reshareSource.creatorUsername
                  ? `@${reshareSource.creatorUsername}`
                  : `@${reshareSource.creatorName}`;
                return (
                  <>
                    {/* Subtle ambient backdrop behind fitted reshare card */}
                    {mode !== 'text' && pendingPreviewUrl && (
                      <div
                        aria-hidden="true"
                        style={{
                          backgroundImage:
                            mode === 'image'
                              ? `url(${pendingPreviewUrl})`
                              : reshareSource.thumbnailUrl
                                ? `url(${resolveApiMediaUrl(reshareSource.thumbnailUrl)})`
                                : undefined,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                        className="absolute inset-0 scale-110 blur-2xl opacity-35 pointer-events-none"
                      />
                    )}
                    {/* LAYER 1: Resizable & Repositionable Shared Media Card */}
                    <div
                      style={{
                        left: `${layout.rect.left}px`,
                        top: `${layout.rect.top}px`,
                        width: `${layout.rect.width}px`,
                        height: `${layout.rect.height}px`,
                      }}
                      className="absolute rounded-2xl overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.55)] border border-white/15 bg-black"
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
                            muted
                            playsInline
                            style={{ filter: combinedCssFilter }}
                            className="w-full h-full object-cover"
                          />
                        ) : null
                      ) : pendingPreviewUrl ? (
                        <img
                          src={pendingPreviewUrl}
                          alt="Reshared story preview"
                          draggable={false}
                          style={{ filter: combinedCssFilter }}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>

                    {/* LAYER 2: PERMANENT NON-DELETABLE Creator Attribution Pill
                        Tracks media top-right corner when inside bounds; anchors safely to screen top-right when enlarged/panned out */}
                    <div
                      aria-label={`Original creator ${creatorTag}`}
                      style={{
                        top: `${layout.attribution.top}px`,
                        right: `${layout.attribution.right}px`,
                      }}
                      className="pointer-events-none absolute z-[35] px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/25 text-white text-[11.5px] font-extrabold tracking-tight shadow-lg flex items-center gap-1 whitespace-nowrap transition-[top,right] duration-75"
                    >
                      <span>{creatorTag}</span>
                    </div>
                  </>
                );
              })()
            ) : mode === 'text' ? (
              <div className={`w-full h-full flex items-center justify-center p-8 text-center ${activeBg.className}`}>
                <textarea
                  rows={5}
                  maxLength={260}
                  value={cardText}
                  onChange={(e) => setCardText(e.target.value)}
                  placeholder="Type your story update..."
                  className="w-full bg-transparent text-white placeholder-white/75 text-center font-display text-2xl sm:text-3xl font-extrabold leading-snug resize-none focus:outline-none"
                />
              </div>
            ) : mode === 'video' ? (
              pendingPreviewUrl ? (
                <video
                  src={pendingPreviewUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  style={{ filter: combinedCssFilter }}
                  className="w-full h-full object-cover"
                />
              ) : null
            ) : pendingPreviewUrl ? (
              <img
                src={pendingPreviewUrl}
                alt="Story preview"
                draggable={false}
                style={{
                  filter: combinedCssFilter,
                  transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})`,
                  transformOrigin: 'center center',
                }}
                className="w-full h-full object-cover will-change-transform"
              />
            ) : null}

            {/* Inline Instagram-style Crop & Resize Frame (Zero Extra Buttons) */}
            {cropMode && (mode === 'image' || isReshareActive) && (
              <div className="absolute inset-2 z-25 pointer-events-none">
                {/* 3x3 Rule-of-Thirds Grid */}
                <div className="w-full h-full grid grid-cols-3 grid-rows-3 border border-white/60 rounded-xl overflow-hidden">
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <div key={idx} className="border-[0.5px] border-white/35" />
                  ))}
                </div>
                {/* Direct Draggable Corner Resize Brackets */}
                <span
                  onPointerDown={handleCornerResizeDown}
                  onPointerMove={handleCornerResizeMove}
                  onPointerUp={handleCornerResizeUp}
                  className="pointer-events-auto cursor-nwse-resize absolute -top-0.5 -left-0.5 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-white rounded-tl-xl touch-none"
                />
                <span
                  onPointerDown={handleCornerResizeDown}
                  onPointerMove={handleCornerResizeMove}
                  onPointerUp={handleCornerResizeUp}
                  className="pointer-events-auto cursor-nesw-resize absolute -top-0.5 -right-0.5 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-white rounded-tr-xl touch-none"
                />
                <span
                  onPointerDown={handleCornerResizeDown}
                  onPointerMove={handleCornerResizeMove}
                  onPointerUp={handleCornerResizeUp}
                  className="pointer-events-auto cursor-nesw-resize absolute -bottom-0.5 -left-0.5 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-white rounded-bl-xl touch-none"
                />
                <span
                  onPointerDown={handleCornerResizeDown}
                  onPointerMove={handleCornerResizeMove}
                  onPointerUp={handleCornerResizeUp}
                  className="pointer-events-auto cursor-nwse-resize absolute -bottom-0.5 -right-0.5 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-white rounded-br-xl touch-none"
                />
                <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-bold">
                  Pinch or drag corners to resize · {photoZoom.toFixed(1)}×
                </div>
              </div>
            )}

            {/* Effect tint layer */}
            {activeEffect.tint && (
              <div aria-hidden="true" style={{ background: activeEffect.tint }} className="absolute inset-0 pointer-events-none" />
            )}

            {/* Fade veil layer */}
            {adjust.fade > 0 && (
              <div
                aria-hidden="true"
                style={{ backgroundColor: `rgba(255,255,255,${(adjust.fade / 100) * 0.35})` }}
                className="absolute inset-0 pointer-events-none"
              />
            )}

            {/* Vignette layer */}
            {adjust.vignette > 0 && (
              <div
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle, transparent 36%, rgba(0,0,0,${(adjust.vignette / 100) * 0.85}) 100%)`,
                }}
                className="absolute inset-0 pointer-events-none"
              />
            )}

            {/* Freehand Drawing Layer */}
            <canvas
              ref={drawCanvasRef}
              width={780}
              height={1200}
              onPointerDown={handleDrawPointerDown}
              onPointerMove={handleDrawPointerMove}
              onPointerUp={handleDrawPointerUp}
              onPointerCancel={handleDrawPointerUp}
              className={`absolute inset-0 w-full h-full z-10 ${
                activeTab === 'draw' && propertiesOpen && !cropMode
                  ? 'pointer-events-auto cursor-crosshair touch-none'
                  : 'pointer-events-none'
              }`}
            />

            {/* Instagram-style Center Snap Guide Lines */}
            {dragSnap.active && (
              <div className="pointer-events-none absolute inset-0 z-20">
                <div
                  className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1.5px] transition-opacity ${
                    dragSnap.xCenter ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8] opacity-100' : 'opacity-0'
                  }`}
                />
                <div
                  className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1.5px] transition-opacity ${
                    dragSnap.yCenter ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8] opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            )}

            {/* Instagram-style Live Adjustment Indicator Line Overlay while dragging */}
            {isAdjustDragging && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2 px-8">
                <span className="px-3.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-sm font-extrabold tabular-nums border border-white/20">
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

            {/* Draggable Overlays (hidden mentions excluded automatically) */}
            {visibleOverlays.map((ov) => {
              const selected = selectedOverlayId === ov.id;
              return (
                <div
                  key={ov.id}
                  onPointerDown={(e) => handleOverlayPointerDown(e, ov)}
                  onPointerMove={handleOverlayPointerMove}
                  onPointerUp={handleOverlayPointerUp}
                  onPointerCancel={handleOverlayPointerUp}
                  style={{
                    left: `${ov.x}%`,
                    top: `${ov.y}%`,
                    transform: `translate(-50%, -50%) scale(${ov.scale})`,
                    touchAction: 'none',
                  }}
                  className={`absolute z-20 cursor-grab active:cursor-grabbing select-none ${
                    selected ? 'ring-2 ring-white/80 rounded-xl' : ''
                  }`}
                >
                  {ov.kind === 'sticker' && ov.text.length <= 3 ? (
                    <span className="text-5xl leading-none drop-shadow-lg block">{ov.text}</span>
                  ) : ov.kind === 'mention' ? (
                    <span className="px-3.5 py-1.5 rounded-xl bg-white/95 text-[#EA580C] font-extrabold text-sm shadow-lg inline-block whitespace-nowrap">
                      {ov.text}
                    </span>
                  ) : ov.style === 'box' || ov.kind === 'sticker' ? (
                    <span className="px-3.5 py-1.5 rounded-xl bg-slate-900/85 text-white font-extrabold text-base shadow-lg inline-block whitespace-nowrap">
                      {ov.text}
                    </span>
                  ) : ov.style === 'warm' ? (
                    <span className="px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white font-extrabold text-base shadow-lg inline-block whitespace-nowrap">
                      {ov.text}
                    </span>
                  ) : (
                    <span
                      style={{
                        color: ov.color,
                        textShadow:
                          ov.style === 'neon'
                            ? '0 0 16px #FF6B00, 0 0 6px #FF6B00'
                            : '0 2px 10px rgba(0,0,0,0.6)',
                      }}
                      className="font-display font-extrabold text-xl whitespace-nowrap"
                    >
                      {ov.text}
                    </span>
                  )}

                  {selected && (
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (ov.mentionKey) handleRemoveMention(ov.mentionKey);
                        else setOverlays((prev) => prev.filter((item) => item.id !== ov.id));
                        setSelectedOverlayId(null);
                      }}
                      aria-label="Remove overlay"
                      className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}

            {/* Trash Drop Target when dragging overlay */}
            {dragSnap.active && (
              <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-30">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all ${
                    dragSnap.overTrash
                      ? 'bg-red-600 border-red-400 scale-125 text-white'
                      : 'bg-black/55 border-white/40 text-white/90'
                  }`}
                >
                  <Trash2 className="w-5 h-5" />
                </div>
              </div>
            )}

            {/* TOP FLOATING ACTION BAR: ← (+ Undo when drawing exists) | @ & ♫ */}
            <div className="absolute top-[max(0.85rem,env(safe-area-inset-top,0px))] inset-x-3.5 z-30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setDiscardConfirmOpen(true)}
                  aria-label="Back"
                  className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                {strokes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                    aria-label="Undo drawing"
                    className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer border border-white/15"
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCropMode(false);
                    setMentionedListOpen(false);
                    setMentionPromptOpen(true);
                  }}
                  aria-label="Mention user"
                  className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <AtSign className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={triggerMusicComingSoon}
                  aria-label="Add music"
                  className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Music className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 30% Transparent Mentioned Notification */}
            {mentionToast && (
              <div
                className={`absolute top-[4.5rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full border backdrop-blur-md text-xs font-extrabold flex items-center gap-2 shadow-xl ${glassNoticeClass}`}
              >
                <AtSign className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span className="whitespace-nowrap">{mentionToast}</span>
              </div>
            )}

            {/* Music Coming Soon Toast */}
            {musicToast && (
              <div
                className={`absolute top-[4.5rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full border backdrop-blur-md text-xs font-bold flex items-center gap-2 shadow-xl ${glassNoticeClass}`}
              >
                <Music className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Music — Coming Soon</span>
              </div>
            )}

            {/* Save Confirmation Toast */}
            {saveToast && (
              <div className="absolute top-[4.5rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-emerald-600/85 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5 shadow-xl">
                <Check className="w-3.5 h-3.5" />
                <span>{saveToast}</span>
              </div>
            )}

            {/* Error or Upload Progress Pill */}
            {(error || submitting) && (
              <div className="absolute top-[4.5rem] inset-x-4 z-40">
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
                        <span>Publishing Story...</span>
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

            {/* Bottom-right floating cluster: Mentioned People button + Inline Crop/Resize button */}
            <div className="absolute bottom-3.5 right-3.5 z-30 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMentionPromptOpen(false);
                  setMentionedListOpen((v) => !v);
                }}
                aria-label="Mentioned people"
                className="relative w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center border border-white/15 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4" />
                {mentionedUsers.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-extrabold flex items-center justify-center leading-none">
                    {mentionedUsers.length}
                  </span>
                )}
              </button>

              {(mode === 'image' && (pendingFile || isReshareActive)) || isReshareActive ? (
                <button
                  type="button"
                  onClick={() => setCropMode((v) => !v)}
                  aria-label={cropMode ? 'Done cropping' : 'Crop & resize media'}
                  className={`w-10 h-10 rounded-full backdrop-blur-md text-white flex items-center justify-center border transition-colors cursor-pointer ${
                    cropMode
                      ? 'bg-[#FF6B00] border-[#FF8C33]'
                      : 'bg-black/55 hover:bg-black/75 border-white/15'
                  }`}
                >
                  {cropMode ? <Check className="w-5 h-5" strokeWidth={2.8} /> : <Crop className="w-5 h-5" />}
                </button>
              ) : null}
            </div>

            {/* Subtle Audience Pill bottom-left */}
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              className="absolute bottom-3.5 left-3.5 z-30 px-2.5 h-8 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md text-white/90 text-[11px] font-semibold inline-flex items-center gap-1 border border-white/15 cursor-pointer"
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

            {/* Mentioned People List + Hide/Show Toggle Sheet */}
            {mentionedListOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className={`absolute bottom-14 right-3.5 z-40 w-[290px] max-h-[300px] rounded-2xl border backdrop-blur-md shadow-2xl flex flex-col overflow-hidden ${modalPanelClass}`}
              >
                <div className={`px-3.5 py-2.5 border-b flex items-center justify-between ${isDarkArena ? 'border-white/10' : 'border-slate-200'}`}>
                  <span className="text-xs font-extrabold">Mentioned People ({mentionedUsers.length})</span>
                  <button
                    type="button"
                    onClick={() => setMentionedListOpen(false)}
                    className={`${mutedText} cursor-pointer`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Show Mentioned People to Others Toggle (per-Huddle setting) */}
                <button
                  type="button"
                  onClick={() => setHideMentionsForOthers((v) => !v)}
                  className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 text-left cursor-pointer ${
                    isDarkArena ? 'border-white/10 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold">
                    {hideMentionsForOthers ? (
                      <EyeOff className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    )}
                    <span>Show Mentioned People to Others</span>
                  </span>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      !hideMentionsForOthers ? 'bg-[#FF6B00] justify-end' : isDarkArena ? 'bg-white/20 justify-start' : 'bg-slate-300 justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow" />
                  </span>
                </button>

                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  {mentionedUsers.length === 0 ? (
                    <p className={`text-[11.5px] text-center py-4 ${mutedText}`}>
                      Tap @ to mention players or friends.
                    </p>
                  ) : (
                    mentionedUsers.map((m) => {
                      const av = m.avatarUrl ? resolveApiMediaUrl(m.avatarUrl) : '';
                      return (
                        <div
                          key={m.key}
                          className={`px-2 py-1.5 rounded-xl flex items-center gap-2 ${
                            isDarkArena ? 'bg-white/5' : 'bg-slate-50'
                          }`}
                        >
                          <div className="w-7 h-7 rounded-full overflow-hidden bg-[#FF6B00] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                            {av ? <img src={av} alt="" className="w-full h-full object-cover" /> : m.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold truncate">{m.name}</p>
                            {m.subtitle && <p className={`text-[10px] truncate ${mutedText}`}>{m.subtitle}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveMention(m.key)}
                            aria-label={`Remove ${m.name}`}
                            className="p-1 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Compact Story Settings Popover */}
            {settingsOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className={`absolute bottom-14 left-3.5 z-40 w-64 rounded-2xl border backdrop-blur-md p-3 space-y-2.5 shadow-2xl ${modalPanelClass}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">Story Details</span>
                  <button type="button" onClick={() => setSettingsOpen(false)} className={`${mutedText} cursor-pointer`}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={400}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption (optional)..."
                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                    isDarkArena ? 'bg-white/10 border-white/10 text-white placeholder:text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
                <select
                  value={sportType}
                  onChange={(e) => setSportType(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs border ${
                    isDarkArena ? 'bg-[#1E232E] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <option value="">General Sports</option>
                  {SPORT_OPTIONS.map((sp) => (
                    <option key={sp} value={sp}>{sp}</option>
                  ))}
                </select>
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as 'public' | 'followers' | 'team_only')}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs border ${
                    isDarkArena ? 'bg-[#1E232E] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <option value="public">Public (All Users)</option>
                  <option value="followers">Followers Only</option>
                  <option value="team_only">My Team Squad Only</option>
                </select>
                {privacy === 'team_only' && (
                  <select
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs border ${
                      isDarkArena ? 'bg-[#1E232E] border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="">Choose team...</option>
                    {myTeams.map((tm) => (
                      <option key={tm.id} value={tm.id}>{tm.name}</option>
                    ))}
                  </select>
                )}
                {mentionedUsers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHideMentionsForOthers((v) => !v)}
                    className={`w-full pt-2 border-t flex items-center justify-between gap-2 text-left cursor-pointer ${
                      isDarkArena ? 'border-white/10' : 'border-slate-200'
                    }`}
                  >
                    <span className="text-[11px] font-bold leading-tight">
                      Show Mentioned People to Others
                    </span>
                    <span
                      className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                        !hideMentionsForOthers
                          ? 'bg-[#FF6B00] justify-end'
                          : isDarkArena
                            ? 'bg-white/20 justify-start'
                            : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Instagram-like @ Mention Search Sheet */}
            {mentionPromptOpen && (
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget) setMentionPromptOpen(false);
                }}
                className="absolute inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-start justify-center pt-16 px-3"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`w-full max-h-[70%] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${modalPanelClass}`}
                >
                  <div className={`px-3.5 py-2.5 border-b flex items-center gap-2 ${isDarkArena ? 'border-white/10' : 'border-slate-200'}`}>
                    <Search className="w-4 h-4 text-[#FF6B00] shrink-0" />
                    <input
                      type="text"
                      autoFocus
                      value={mentionQuery}
                      onChange={(e) => setMentionQuery(e.target.value)}
                      placeholder="Search username, name or Player ID..."
                      className="flex-1 min-w-0 bg-transparent text-[13px] font-medium focus:outline-none placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setMentionPromptOpen(false)}
                      className={`p-1 rounded-full ${mutedText} cursor-pointer`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2 space-y-2.5">
                    {mentionLoadingSocial && mentionSections.following.length === 0 && mentionSections.followers.length === 0 && (
                      <div className={`py-6 flex items-center justify-center gap-2 text-xs ${mutedText}`}>
                        <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />
                        <span>Loading your network...</span>
                      </div>
                    )}

                    {mentionSections.following.length > 0 && (
                      <div>
                        <p className={`px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider ${mutedText}`}>
                          Following
                        </p>
                        <div className="space-y-0.5">{mentionSections.following.map(renderMentionRow)}</div>
                      </div>
                    )}

                    {mentionSections.followers.length > 0 && (
                      <div>
                        <p className={`px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider ${mutedText}`}>
                          Followers
                        </p>
                        <div className="space-y-0.5">{mentionSections.followers.map(renderMentionRow)}</div>
                      </div>
                    )}

                    {(mentionSearching || mentionSections.everyone.length > 0) && (
                      <div>
                        <p className={`px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider ${mutedText}`}>
                          All Users &amp; Players
                        </p>
                        {mentionSearching && mentionSections.everyone.length === 0 ? (
                          <div className={`py-3 flex items-center justify-center gap-1.5 text-xs ${mutedText}`}>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B00]" />
                            <span>Searching...</span>
                          </div>
                        ) : (
                          <div className="space-y-0.5">{mentionSections.everyone.map(renderMentionRow)}</div>
                        )}
                      </div>
                    )}

                    {!mentionLoadingSocial &&
                      !mentionSearching &&
                      mentionSections.following.length === 0 &&
                      mentionSections.followers.length === 0 &&
                      mentionSections.everyone.length === 0 && (
                        <p className={`text-xs text-center py-6 ${mutedText}`}>
                          {mentionQuery.trim() ? 'No matching users or players found.' : 'Type a name, @username, or Player ID.'}
                        </p>
                      )}
                  </div>
                </div>
              </div>
            )}

            {/* 30% Transparent Back Discard / Cancel Prompt */}
            {discardConfirmOpen && (
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget) setDiscardConfirmOpen(false);
                }}
                className="absolute inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-6"
              >
                <div
                  className={`w-full max-w-[290px] rounded-3xl border backdrop-blur-xl p-5 text-center space-y-4 shadow-2xl ${glassNoticeClass}`}
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-extrabold">Discard story?</h3>
                    <p className="text-xs opacity-85">
                      If you go back now, your photo edits will be lost.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDiscardConfirmOpen(false)}
                      className={`min-h-[42px] rounded-full border text-xs font-extrabold cursor-pointer ${
                        isDarkArena
                          ? 'bg-white/15 hover:bg-white/25 border-white/25 text-white'
                          : 'bg-white/50 hover:bg-white/75 border-slate-900/15 text-slate-900'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={resetDraftAndBackToPick}
                      className="min-h-[42px] rounded-full bg-red-600/85 hover:bg-red-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* THEME-ADAPTIVE BOTTOM EDITOR SHEET */}
          <div className={`border-t rounded-t-[22px] pt-2 pb-1 shrink-0 z-30 ${sheetClass}`}>
            {/* Drag / collapse pill */}
            <button
              type="button"
              onClick={() => setPropertiesOpen((v) => !v)}
              aria-label={propertiesOpen ? 'Hide options' : 'Show options'}
              className="w-full flex justify-center pb-1.5 cursor-pointer"
            >
              <span className={`w-9 h-1 rounded-full ${isDarkArena ? 'bg-white/25' : 'bg-slate-300'}`} />
            </button>

            {/* Collapsible Upper Properties Row (hides when tapping already active tab) */}
            {propertiesOpen && (
              <div className="px-3 pb-2.5 min-h-[82px] flex items-center">
                {activeTab === 'filters' && (
                  <div className="w-full flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5 scroll-smooth">
                    {FILTER_PRESETS.map((preset) => {
                      const active = filterKey === preset.key;
                      const thumbFilter = `brightness(${preset.brightness}%) contrast(${preset.contrast}%) saturate(${preset.saturate}%) sepia(${preset.sepia}%) hue-rotate(${preset.hue}deg) grayscale(${preset.grayscale}%)`;
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={(e) => {
                            setFilterKey(preset.key);
                            scrollTabIntoSmartView(e.currentTarget, true);
                          }}
                          className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <div
                            className={`w-[60px] h-[46px] rounded-xl overflow-hidden border-2 transition-all ${
                              active
                                ? 'border-[#FF6B00] scale-[1.03]'
                                : isDarkArena
                                  ? 'border-white/10 hover:border-white/30'
                                  : 'border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {mode === 'image' && pendingPreviewUrl ? (
                              <img
                                src={pendingPreviewUrl}
                                alt={preset.label}
                                style={{ filter: thumbFilter }}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div
                                style={{ filter: thumbFilter }}
                                className={`w-full h-full ${mode === 'text' ? activeBg.className : 'bg-gradient-to-br from-orange-500 to-sky-700'}`}
                              />
                            )}
                          </div>
                          <span className={`text-[10px] font-bold ${active ? 'text-[#FF6B00]' : mutedText}`}>
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeTab === 'adjust' && (
                  <div className="w-full space-y-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth">
                      {ADJUST_ITEMS.map((item) => {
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
                                ? 'bg-[#FF6B00]/16 border-[#FF6B00] text-[#FF6B00]'
                                : changed
                                  ? isDarkArena
                                    ? 'bg-white/12 border-white/25 text-white'
                                    : 'bg-slate-200 border-slate-300 text-slate-900'
                                  : isDarkArena
                                    ? 'bg-white/[0.05] border-white/10 text-slate-300'
                                    : 'bg-slate-100 border-slate-200 text-slate-600'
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
                        onClick={() => setAdjust((prev) => ({ ...prev, [adjustKey]: 0 }))}
                        aria-label="Reset adjustment"
                        className={`p-1 cursor-pointer ${mutedText} hover:text-[#FF6B00]`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <div className="relative flex-1 h-7 flex items-center">
                        <div className="w-full flex items-center justify-between pointer-events-none">
                          {RULER_TICKS.map((t) => (
                            <span
                              key={t}
                              className={`rounded-full ${
                                t === 16
                                  ? isDarkArena ? 'w-[2px] h-4 bg-white/80' : 'w-[2px] h-4 bg-slate-800'
                                  : t % 4 === 0
                                    ? isDarkArena ? 'w-[1px] h-2.5 bg-white/40' : 'w-[1px] h-2.5 bg-slate-400'
                                    : isDarkArena ? 'w-[1px] h-1.5 bg-white/20' : 'w-[1px] h-1.5 bg-slate-300'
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
                          onPointerDown={() => setIsAdjustDragging(true)}
                          onPointerUp={() => setIsAdjustDragging(false)}
                          onPointerCancel={() => setIsAdjustDragging(false)}
                          onChange={(e) =>
                            setAdjust((prev) => ({
                              ...prev,
                              [adjustKey]: Number(e.target.value),
                            }))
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

                {activeTab === 'effects' && (
                  <div className="w-full flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5 scroll-smooth">
                    {EFFECT_PRESETS.map((ef) => {
                      const active = effectKey === ef.key;
                      return (
                        <button
                          key={ef.key}
                          type="button"
                          onClick={(e) => {
                            setEffectKey(ef.key);
                            scrollTabIntoSmartView(e.currentTarget, true);
                          }}
                          className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <div
                            className={`relative w-[60px] h-[46px] rounded-xl overflow-hidden border-2 transition-all ${
                              active
                                ? 'border-[#FF6B00] scale-[1.03]'
                                : isDarkArena
                                  ? 'border-white/10'
                                  : 'border-slate-200'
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
                          <span className={`text-[10px] font-bold ${active ? 'text-[#FF6B00]' : mutedText}`}>
                            {ef.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeTab === 'stickers' && (
                  <div className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar py-1 scroll-smooth">
                    {STICKER_OPTIONS.map((stk) => (
                      <button
                        key={stk}
                        type="button"
                        onClick={(e) => {
                          addOverlay('sticker', stk);
                          scrollTabIntoSmartView(e.currentTarget, true);
                        }}
                        className={`shrink-0 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                          isDarkArena
                            ? 'border-white/10 bg-white/[0.06] hover:bg-white/[0.14] text-white'
                            : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-900'
                        } ${stk.length <= 3 ? 'text-2xl leading-none' : 'text-[11px] font-extrabold tracking-wide'}`}
                      >
                        {stk}
                      </button>
                    ))}
                  </div>
                )}

                {activeTab === 'text' && (
                  <div className="w-full space-y-2">
                    {mode === 'text' ? (
                      <div className="flex items-center justify-center gap-2.5">
                        {TEXT_BG_STYLES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            aria-label={st.label}
                            onClick={() => setBgStyle(st.id)}
                            className={`w-9 h-9 rounded-full cursor-pointer ${st.className} ${
                              bgStyle === st.id
                                ? isDarkArena
                                  ? 'ring-2 ring-white ring-offset-2 ring-offset-[#12151B]'
                                  : 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white'
                                : ''
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={60}
                            value={textDraft}
                            onChange={(e) => setTextDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addOverlay('text', textDraft);
                                setTextDraft('');
                              }
                            }}
                            placeholder="Add text on story..."
                            className={`flex-1 min-w-0 px-3 py-1.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                              isDarkArena
                                ? 'bg-white/10 border-white/10 text-white placeholder:text-slate-400'
                                : 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-500'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              addOverlay('text', textDraft);
                              setTextDraft('');
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-extrabold cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {(['classic', 'box', 'neon', 'warm'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setTextStyle(st)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize border cursor-pointer ${
                                  textStyle === st
                                    ? 'bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF6B00]'
                                    : isDarkArena
                                      ? 'bg-white/5 border-white/10 text-slate-300'
                                      : 'bg-slate-100 border-slate-200 text-slate-600'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {COLOR_SWATCHES.slice(0, 5).map((col) => (
                              <button
                                key={col}
                                type="button"
                                aria-label={`Text color ${col}`}
                                onClick={() => setTextColor(col)}
                                style={{ backgroundColor: col }}
                                className={`w-4 h-4 rounded-full cursor-pointer border border-black/15 ${
                                  textColor === col ? 'ring-2 ring-[#FF6B00] scale-110' : 'opacity-85'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'draw' && (
                  <div className="w-full space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {COLOR_SWATCHES.map((col) => (
                          <button
                            key={col}
                            type="button"
                            aria-label={`Brush color ${col}`}
                            onClick={() => setDrawColor(col)}
                            style={{ backgroundColor: col }}
                            className={`w-6 h-6 rounded-full cursor-pointer border ${
                              isDarkArena ? 'border-white/25' : 'border-slate-300'
                            } ${drawColor === col ? 'ring-2 ring-[#FF6B00] scale-110' : 'opacity-85'}`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                          disabled={strokes.length === 0}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-bold disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer ${
                            isDarkArena ? 'bg-white/10 text-white' : 'bg-slate-200 text-slate-900'
                          }`}
                        >
                          <Undo2 className="w-3 h-3" /> Undo
                        </button>
                        <button
                          type="button"
                          onClick={() => setStrokes([])}
                          disabled={strokes.length === 0}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-bold text-red-500 disabled:opacity-40 cursor-pointer ${
                            isDarkArena ? 'bg-white/10' : 'bg-red-50'
                          }`}
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 px-1">
                      <span className={`text-[10px] font-bold ${mutedText}`}>Size</span>
                      <input
                        type="range"
                        min={2}
                        max={18}
                        step={1}
                        value={drawSize}
                        onChange={(e) => setDrawSize(Number(e.target.value))}
                        className="flex-1 accent-[#FF6B00] cursor-pointer"
                      />
                      <span className="text-[10px] font-bold tabular-nums text-[#FF6B00] w-5 text-right">
                        {drawSize}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6-Tab Bar (clicking already active tab collapses upper properties row) */}
            <div className={`grid grid-cols-6 border-t pt-1 ${isDarkArena ? 'border-white/[0.06]' : 'border-slate-200/80'}`}>
              {editorTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key && propertiesOpen;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleTabPress(tab.key)}
                    className={`relative py-2 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#FF6B00]'
                        : isDarkArena
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 2} />
                    <span className="text-[10px] font-bold tracking-tight">{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-full bg-[#FF6B00]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* THEME-ADAPTIVE BOTTOM ACTION BAR: Save | Your Story */}
          <div className={`px-3.5 pt-2.5 pb-[max(0.85rem,calc(0.65rem+env(safe-area-inset-bottom,0px)))] flex items-center gap-2.5 shrink-0 z-30 ${footerClass}`}>
            <button
              type="button"
              disabled={mode !== 'image' || savingLocal || submitting}
              onClick={() => void handleSaveLocally()}
              className={`w-[34%] min-h-[50px] rounded-full border flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-[.98] cursor-pointer disabled:opacity-45 ${footerBtnClass}`}
            >
              {savingLocal ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span className="text-[10.5px] font-bold leading-none">Save</span>
            </button>

            <button
              type="button"
              disabled={submitting || preparing}
              onClick={() => void handlePublish()}
              className={`flex-1 min-h-[50px] rounded-full border px-4 flex items-center justify-center gap-2.5 transition-colors active:scale-[.98] cursor-pointer disabled:opacity-50 ${footerBtnClass}`}
            >
              <span className="relative w-7 h-7 shrink-0">
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover border border-white/25"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#FF6B00] text-white text-xs font-extrabold flex items-center justify-center border border-white/25">
                    {userInitial}
                  </span>
                )}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#0095F6] border-[1.5px] text-white flex items-center justify-center ${
                    isDarkArena ? 'border-[#1C1F26]' : 'border-white'
                  }`}
                >
                  <Plus className="w-2.5 h-2.5" strokeWidth={3} />
                </span>
              </span>
              <span className="text-[14px] font-extrabold tracking-tight">
                {submitting ? 'Sharing...' : 'Your Story'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <VideoTrimmerModal
        open={Boolean(pendingTrimFile)}
        file={pendingTrimFile}
        maxDurationSeconds={15}
        title="Select ≤ 15s Clip for Your Story"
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

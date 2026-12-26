import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  AtSign,
  Camera,
  Check,
  Crop,
  Download,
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
  SlidersHorizontal,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  communityService,
  type HuddleItem,
} from '../../services/community/communityService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { extractApiError, customerApi, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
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

type StoryTab = 'filters' | 'adjust' | 'effects' | 'stickers' | 'text' | 'draw';
type AdjustKey = 'brightness' | 'contrast' | 'saturation' | 'warmth' | 'fade' | 'vignette';

interface AdjustValues {
  brightness: number; // -50..50
  contrast: number;   // -50..50
  saturation: number; // -100..100
  warmth: number;     // -50..50
  fade: number;       // 0..50
  vignette: number;   // 0..80
}

interface StoryOverlay {
  id: string;
  kind: 'text' | 'sticker' | 'mention';
  text: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  scale: number;
  color: string;
  style: 'classic' | 'box' | 'neon' | 'warm';
}

interface DrawStroke {
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>; // normalized 0..1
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

  // Story creative editor state
  const [activeTab, setActiveTab] = useState<StoryTab>('filters');
  const [filterKey, setFilterKey] = useState<(typeof FILTER_PRESETS)[number]['key']>('normal');
  const [effectKey, setEffectKey] = useState<(typeof EFFECT_PRESETS)[number]['key']>('none');
  const [adjustKey, setAdjustKey] = useState<AdjustKey>('brightness');
  const [adjust, setAdjust] = useState<AdjustValues>(DEFAULT_ADJUST);
  const [isAdjustDragging, setIsAdjustDragging] = useState(false);

  // Overlays (text / sticker / mention) + drawing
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
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionDraft, setMentionDraft] = useState('');

  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [drawColor, setDrawColor] = useState('#FFFFFF');
  const [drawSize, setDrawSize] = useState(6);

  // Music toast + story audience sheet
  const [musicToast, setMusicToast] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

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
  const [savingLocal, setSavingLocal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewUrlRef = useRef('');
  previewUrlRef.current = pendingPreviewUrl;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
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
    setPhase(initialMode === 'text' ? 'compose' : 'pick');
    setMode(initialMode === 'text' ? 'text' : 'image');
    setPendingFile(null);
    setPendingPreviewUrl('');
    setPendingPosterBlob(null);
    setDurationSeconds(null);
    setMediaDimensions({ width: null, height: null });
    setActiveTab(initialMode === 'text' ? 'text' : 'filters');
    setFilterKey('normal');
    setEffectKey('none');
    setAdjustKey('brightness');
    setAdjust(DEFAULT_ADJUST);
    setOverlays([]);
    setSelectedOverlayId(null);
    setStrokes([]);
    setTextDraft('');
    setMentionDraft('');
    setMentionOpen(false);
    setMusicToast(false);
    setSaveToast(null);
    setSettingsOpen(false);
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

  function showSaveToast(msg: string) {
    setSaveToast(msg);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => setSaveToast(null), 2200);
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
      setActiveTab('filters');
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
    setActiveTab('filters');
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
      // Go directly into the Story Editor canvas so Filters/Adjust/Effects/Crop work immediately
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

  function addOverlay(kind: StoryOverlay['kind'], rawText: string) {
    const cleaned = rawText.trim();
    if (!cleaned) return;
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const next: StoryOverlay = {
      id,
      kind,
      text: kind === 'mention' && !cleaned.startsWith('@') ? `@${cleaned}` : cleaned,
      x: 50,
      y: kind === 'mention' ? 36 : 44,
      scale: 1,
      color: kind === 'mention' ? '#FFFFFF' : textColor,
      style: kind === 'mention' ? 'box' : textStyle,
    };
    setOverlays((prev) => [...prev, next]);
    setSelectedOverlayId(id);
  }

  function handleOverlayPointerDown(e: React.PointerEvent, ov: StoryOverlay) {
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
    setDragSnap({ active: true, xCenter: Math.abs(ov.x - 50) < 2.5, yCenter: Math.abs(ov.y - 50) < 2.5, overTrash: false });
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
    setDragSnap({ active: true, xCenter: snapX, yCenter: snapY, overTrash });
    setOverlays((prev) => prev.map((o) => (o.id === drag.id ? { ...o, x: nx, y: ny } : o)));
  }

  function handleOverlayPointerUp() {
    const drag = dragOverlayRef.current;
    if (!drag) return;
    if (dragSnap.overTrash) {
      setOverlays((prev) => prev.filter((o) => o.id !== drag.id));
      setSelectedOverlayId(null);
    }
    dragOverlayRef.current = null;
    setDragSnap({ active: false, xCenter: false, yCenter: false, overTrash: false });
  }

  function handleDrawPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (activeTab !== 'draw') return;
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

  // Bake filters + adjustments + effects + draw strokes + text/stickers/mentions onto a JPEG File
  async function bakeComposedPhotoFile(): Promise<File | null> {
    if (!pendingPreviewUrl || !pendingFile) return pendingFile;
    const hasVisualEdits =
      filterKey !== 'normal' ||
      effectKey !== 'none' ||
      Object.values(adjust).some((v) => v !== 0) ||
      overlays.length > 0 ||
      strokes.length > 0;
    if (!hasVisualEdits) return pendingFile;

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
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

      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, outW, outH);

      // Draw photo with object-cover + filter string
      ctx.save();
      try {
        ctx.filter = combinedCssFilter;
      } catch {
        // ignore if unsupported
      }
      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const scale = Math.max(outW / iw, outH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      ctx.restore();

      // Fade veil
      if (adjust.fade > 0) {
        ctx.fillStyle = `rgba(255,255,255,${(adjust.fade / 100) * 0.35})`;
        ctx.fillRect(0, 0, outW, outH);
      }

      // Vignette overlay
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

      // Freehand draw strokes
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

      // Overlays (stickers, text, mentions)
      for (const ov of overlays) {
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
          const padX = 40;
          const padY = 24;
          const bw = metrics.width + padX * 2;
          const bh = fontSize + padY * 2;

          if (ov.style === 'box' || ov.kind === 'mention' || ov.kind === 'sticker') {
            ctx.fillStyle = ov.kind === 'mention' ? 'rgba(255,255,255,0.94)' : ov.style === 'warm' ? '#FF6B00' : 'rgba(15,23,42,0.82)';
            ctx.beginPath();
            const r = 28;
            ctx.roundRect(-bw / 2, -bh / 2, bw, bh, r);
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
    if (mode !== 'image' || !pendingFile || savingLocal) return;
    setSavingLocal(true);
    try {
      const file = await bakeComposedPhotoFile();
      if (!file) return;
      const dlUrl = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = file.name || `story-${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
      showSaveToast('Saved to device');
    } catch {
      showSaveToast('Could not save');
    } finally {
      setSavingLocal(false);
    }
  }

  async function handlePublish(e?: React.FormEvent) {
    e?.preventDefault();
    if (mode === 'text' && !cardText.trim()) {
      setError('Enter text for your story card.');
      return;
    }
    if (mode !== 'text' && !pendingFile) {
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
      setUploadProgress(mode !== 'text' ? 1 : null);
      let uploadedUrl: string | undefined;
      let uploadedPublicId: string | undefined;
      let uploadedThumb: string | undefined;
      let uploadedDuration: number | null = mode === 'video' ? durationSeconds : null;
      let uploadedWidth: number | null = mediaDimensions.width;
      let uploadedHeight: number | null = mediaDimensions.height;

      if (mode !== 'text' && pendingFile) {
        const finalFile =
          mode === 'image' ? (await bakeComposedPhotoFile()) || pendingFile : pendingFile;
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

  const editorTabs: Array<{ key: StoryTab; label: string; icon: typeof Sparkles }> = [
    { key: 'filters', label: 'Filters', icon: Sparkles },
    { key: 'adjust', label: 'Adjust', icon: SlidersHorizontal },
    { key: 'effects', label: 'Effects', icon: Wand2 },
    { key: 'stickers', label: 'Stickers', icon: Smile },
    { key: 'text', label: 'Text', icon: Type },
    { key: 'draw', label: 'Draw', icon: Pencil },
  ];

  // Dark sleek picker modal before entering fullscreen Story Editor
  if (phase === 'pick') {
    return createPortal(
      <>
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !pendingCropFile && !pendingTrimFile && !submitting) onClose();
          }}
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-[440px] bg-[#101319] text-white rounded-t-[28px] sm:rounded-[28px] border border-white/10 shadow-2xl overflow-hidden">
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <span className="w-10 h-1 rounded-full bg-white/25" />
            </div>
            <div className="px-5 pt-3 pb-3.5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight">Add to Your Story</h2>
                <p className="text-[11.5px] text-slate-400">Visible to your network for 24 hours</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 inline-flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3 pb-[max(1.25rem,calc(1rem+env(safe-area-inset-bottom,0px)))]">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300 font-semibold">
                  {error}
                </div>
              )}

              {preparing && (
                <div className="p-3 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 text-xs font-bold text-[#FF8C33] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Opening Story Editor...</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {Capacitor.isNativePlatform() ? (
                  <div className="min-h-[136px] p-4 rounded-2xl border border-dashed border-[#FF6B00]/50 bg-[#1B1512] flex flex-col items-center justify-center text-center gap-2.5">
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
                        className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Gallery
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="min-h-[136px] p-4 rounded-2xl border border-dashed border-[#FF6B00]/50 bg-gradient-to-br from-[#231610] to-[#14171D] hover:border-[#FF6B00] flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors">
                    <span className="w-12 h-12 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shadow-[0_6px_20px_rgba(255,107,0,0.38)]">
                      <ImagePlus className="w-6 h-6" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold">Select Photo</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Filters, adjust, stickers &amp; draw</p>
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

                <label className="min-h-[136px] p-4 rounded-2xl border border-dashed border-sky-400/40 bg-gradient-to-br from-[#101E30] to-[#14171D] hover:border-sky-400 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors">
                  <span className="w-12 h-12 rounded-2xl bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center justify-center">
                    <Film className="w-6 h-6" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">Select Video</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 inline-flex items-center gap-1">
                      <Scissors className="w-3 h-3 text-sky-400" />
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
                  setPhase('compose');
                }}
                className="w-full min-h-[52px] px-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center gap-2 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                <Type className="w-4 h-4 text-[#FF6B00]" />
                <span>Create Styled Text Story</span>
                <Sparkles className="w-4 h-4 text-amber-400" />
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

  // Fullscreen Instagram-style Story Editor matching the user's attached image
  return createPortal(
    <>
      <div className="fixed inset-0 z-[90] bg-black flex items-center justify-center sm:p-4 select-none">
        <div className="relative w-full h-[100dvh] sm:w-[420px] sm:h-[min(92dvh,860px)] sm:rounded-[30px] sm:border sm:border-white/12 bg-black flex flex-col overflow-hidden shadow-2xl">
          {/* MAIN FULL-BLEED 9:16 STORY CANVAS */}
          <div
            ref={stageRef}
            onClick={() => setSelectedOverlayId(null)}
            className="relative flex-1 min-h-0 overflow-hidden bg-[#090B10]"
          >
            {/* Background Media */}
            {mode === 'text' ? (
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
                style={{ filter: combinedCssFilter }}
                className="w-full h-full object-cover"
              />
            ) : null}

            {/* Effect tint layer */}
            {activeEffect.tint && (
              <div
                aria-hidden="true"
                style={{ background: activeEffect.tint }}
                className="absolute inset-0 pointer-events-none"
              />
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
                activeTab === 'draw' ? 'pointer-events-auto cursor-crosshair touch-none' : 'pointer-events-none'
              }`}
            />

            {/* Instagram-style Center Snap Guide Lines when Dragging Overlays */}
            {dragSnap.active && (
              <div className="pointer-events-none absolute inset-0 z-20">
                <div
                  className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1.5px] transition-opacity ${
                    dragSnap.xCenter ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8] opacity-100' : 'bg-white/25 opacity-0'
                  }`}
                />
                <div
                  className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1.5px] transition-opacity ${
                    dragSnap.yCenter ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8] opacity-100' : 'bg-white/25 opacity-0'
                  }`}
                />
              </div>
            )}

            {/* Instagram-style Live Adjustment Indicator Line Overlay while dragging slider */}
            {isAdjustDragging && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2 px-8">
                <span className="px-3.5 py-1 rounded-full bg-black/65 backdrop-blur-md text-white text-sm font-extrabold tabular-nums border border-white/15">
                  {activeAdjustMeta.label} {currentAdjustValue > 0 ? `+${currentAdjustValue}` : currentAdjustValue}
                </span>
                <div className="relative w-full h-[2px] bg-white/30 rounded-full overflow-hidden">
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

            {/* Draggable Stickers, Text & Mention Overlays */}
            {overlays.map((ov) => {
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
                        setOverlays((prev) => prev.filter((item) => item.id !== ov.id));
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

            {/* TOP FLOATING ACTION BAR: ← Left | @ & ♫ Right */}
            <div className="absolute top-[max(0.85rem,env(safe-area-inset-top,0px))] inset-x-3.5 z-30 flex items-center justify-between">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setPhase('pick')}
                aria-label="Back"
                className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMentionOpen((v) => !v)}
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

            {/* Quick @ Mention Popover */}
            {mentionOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-[4.25rem] right-3.5 z-40 w-60 rounded-2xl bg-[#14171D]/95 border border-white/15 backdrop-blur-md p-2.5 shadow-2xl flex items-center gap-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={32}
                  value={mentionDraft}
                  onChange={(e) => setMentionDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addOverlay('mention', mentionDraft);
                      setMentionDraft('');
                      setMentionOpen(false);
                    }
                  }}
                  placeholder="@username"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#FF6B00]"
                />
                <button
                  type="button"
                  onClick={() => {
                    addOverlay('mention', mentionDraft);
                    setMentionDraft('');
                    setMentionOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
            )}

            {/* Music Coming Soon Toast */}
            {musicToast && (
              <div className="absolute top-[4.5rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-black/80 border border-white/20 backdrop-blur-md text-white text-xs font-bold flex items-center gap-2 shadow-xl animate-fade-in">
                <Music className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Music — Coming Soon</span>
              </div>
            )}

            {/* Save Confirmation Toast */}
            {saveToast && (
              <div className="absolute top-[4.5rem] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-emerald-600/90 text-white text-xs font-bold flex items-center gap-1.5 shadow-xl">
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

            {/* Bottom-right floating Crop icon button (matching screenshot) */}
            {mode === 'image' && pendingFile && (
              <button
                type="button"
                onClick={() => setPendingCropFile(pendingFile)}
                aria-label="Crop photo"
                className="absolute bottom-3.5 right-3.5 z-30 w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center border border-white/15 transition-colors cursor-pointer"
              >
                <Crop className="w-5 h-5" />
              </button>
            )}

            {/* Subtle Audience Pill bottom-left so user can still change Sport / Privacy */}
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

            {/* Compact Story Settings Popover */}
            {settingsOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-14 left-3.5 z-40 w-64 rounded-2xl bg-[#14171D]/95 border border-white/15 backdrop-blur-md p-3 space-y-2.5 shadow-2xl text-white"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">Story Details</span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={400}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption (optional)..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#FF6B00]"
                />
                <select
                  value={sportType}
                  onChange={(e) => setSportType(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E232E] text-xs text-white border border-white/10"
                >
                  <option value="">General Sports</option>
                  {SPORT_OPTIONS.map((sp) => (
                    <option key={sp} value={sp}>{sp}</option>
                  ))}
                </select>
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as 'public' | 'followers' | 'team_only')}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E232E] text-xs text-white border border-white/10"
                >
                  <option value="public">Public (All Users)</option>
                  <option value="followers">Followers Only</option>
                  <option value="team_only">My Team Squad Only</option>
                </select>
                {privacy === 'team_only' && (
                  <select
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E232E] text-xs text-white border border-white/10"
                  >
                    <option value="">Choose team...</option>
                    {myTeams.map((tm) => (
                      <option key={tm.id} value={tm.id}>{tm.name}</option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* BOTTOM DARK EDITOR SHEET (matching screenshot exactly) */}
          <div className="bg-[#12151B] border-t border-white/10 rounded-t-[22px] pt-2 pb-1 shrink-0 z-30">
            {/* Subtle drag pill */}
            <div className="flex justify-center mb-2">
              <span className="w-9 h-1 rounded-full bg-white/25" />
            </div>

            {/* Active Tab Strip Content */}
            <div className="px-3 pb-2.5 min-h-[82px] flex items-center">
              {activeTab === 'filters' && (
                <div className="w-full flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5">
                  {FILTER_PRESETS.map((preset) => {
                    const active = filterKey === preset.key;
                    const thumbFilter = `brightness(${preset.brightness}%) contrast(${preset.contrast}%) saturate(${preset.saturate}%) sepia(${preset.sepia}%) hue-rotate(${preset.hue}deg) grayscale(${preset.grayscale}%)`;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setFilterKey(preset.key)}
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <div
                          className={`w-[60px] h-[46px] rounded-xl overflow-hidden border-2 transition-all ${
                            active
                              ? 'border-[#FF6B00] scale-[1.03]'
                              : 'border-white/10 hover:border-white/30'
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
                        <span className={`text-[10px] font-bold ${active ? 'text-[#FF8C33]' : 'text-slate-300'}`}>
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'adjust' && (
                <div className="w-full space-y-2">
                  {/* Adjustment Selector Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {ADJUST_ITEMS.map((item) => {
                      const active = adjustKey === item.key;
                      const changed = adjust[item.key] !== 0;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setAdjustKey(item.key)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8C33]'
                              : changed
                                ? 'bg-white/12 border-white/25 text-white'
                                : 'bg-white/[0.05] border-white/10 text-slate-300'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Instagram-Style Precision Center-Zero Line Slider */}
                  <div className="flex items-center gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => setAdjust((prev) => ({ ...prev, [adjustKey]: 0 }))}
                      aria-label="Reset adjustment"
                      className="p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <div className="relative flex-1 h-7 flex items-center">
                      {/* Background fine tick ruler */}
                      <div className="w-full flex items-center justify-between pointer-events-none">
                        {RULER_TICKS.map((t) => (
                          <span
                            key={t}
                            className={`rounded-full ${
                              t === 16
                                ? 'w-[2px] h-4 bg-white/80'
                                : t % 4 === 0
                                  ? 'w-[1px] h-2.5 bg-white/40'
                                  : 'w-[1px] h-1.5 bg-white/20'
                            }`}
                          />
                        ))}
                      </div>
                      {/* Active expanding Instagram-style fill bar */}
                      <div
                        className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-[2.5px] bg-[#FF6B00] rounded-full"
                        style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
                      />
                      {/* Thumb dot */}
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
                    <span className="w-8 text-right text-[11px] font-bold tabular-nums text-[#FF8C33]">
                      {currentAdjustValue > 0 ? `+${currentAdjustValue}` : currentAdjustValue}
                    </span>
                  </div>
                </div>
              )}

              {activeTab === 'effects' && (
                <div className="w-full flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5">
                  {EFFECT_PRESETS.map((ef) => {
                    const active = effectKey === ef.key;
                    return (
                      <button
                        key={ef.key}
                        type="button"
                        onClick={() => setEffectKey(ef.key)}
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <div
                          className={`relative w-[60px] h-[46px] rounded-xl overflow-hidden border-2 transition-all ${
                            active ? 'border-[#FF6B00] scale-[1.03]' : 'border-white/10'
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
                          {ef.tint && (
                            <div style={{ background: ef.tint }} className="absolute inset-0" />
                          )}
                        </div>
                        <span className={`text-[10px] font-bold ${active ? 'text-[#FF8C33]' : 'text-slate-300'}`}>
                          {ef.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'stickers' && (
                <div className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                  {STICKER_OPTIONS.map((stk) => (
                    <button
                      key={stk}
                      type="button"
                      onClick={() => addOverlay('sticker', stk)}
                      className={`shrink-0 px-3 py-2 rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.14] transition-colors cursor-pointer ${
                        stk.length <= 3 ? 'text-2xl leading-none' : 'text-[11px] font-extrabold tracking-wide text-white'
                      }`}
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
                            bgStyle === st.id ? 'ring-2 ring-white ring-offset-2 ring-offset-[#12151B]' : ''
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
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#FF6B00]"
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
                                  ? 'bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8C33]'
                                  : 'bg-white/5 border-white/10 text-slate-300'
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
                              className={`w-4 h-4 rounded-full cursor-pointer ${
                                textColor === col ? 'ring-2 ring-white scale-110' : 'opacity-80'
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
                          className={`w-6 h-6 rounded-full cursor-pointer border border-white/25 ${
                            drawColor === col ? 'ring-2 ring-white scale-110' : 'opacity-80'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                        disabled={strokes.length === 0}
                        className="px-2 py-1 rounded-lg bg-white/10 text-[10.5px] font-bold text-white disabled:opacity-40 cursor-pointer"
                      >
                        Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => setStrokes([])}
                        disabled={strokes.length === 0}
                        className="px-2 py-1 rounded-lg bg-white/10 text-[10.5px] font-bold text-red-300 disabled:opacity-40 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 px-1">
                    <span className="text-[10px] font-bold text-slate-400">Size</span>
                    <input
                      type="range"
                      min={2}
                      max={18}
                      step={1}
                      value={drawSize}
                      onChange={(e) => setDrawSize(Number(e.target.value))}
                      className="flex-1 accent-[#FF6B00] cursor-pointer"
                    />
                    <span className="text-[10px] font-bold tabular-nums text-[#FF8C33] w-5 text-right">
                      {drawSize}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 6-Tab Toolbar: Filters | Adjust | Effects | Stickers | Text | Draw */}
            <div className="grid grid-cols-6 border-t border-white/[0.06] pt-1">
              {editorTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative py-2 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                      active ? 'text-[#FF8C33]' : 'text-slate-300 hover:text-white'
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

          {/* BOTTOM ACTION BAR: Save | Your Story (Avatar + Blue + Badge) */}
          <div className="bg-black px-3.5 pt-2.5 pb-[max(0.85rem,calc(0.65rem+env(safe-area-inset-bottom,0px)))] flex items-center gap-2.5 shrink-0 z-30">
            <button
              type="button"
              disabled={mode !== 'image' || savingLocal || submitting}
              onClick={() => void handleSaveLocally()}
              className="w-[34%] min-h-[50px] rounded-full bg-[#1C1F26] hover:bg-[#252933] border border-white/10 text-white flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-[.98] cursor-pointer disabled:opacity-45"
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
              className="flex-1 min-h-[50px] rounded-full bg-[#1C1F26] hover:bg-[#252933] border border-white/10 text-white px-4 flex items-center justify-center gap-2.5 transition-colors active:scale-[.98] cursor-pointer disabled:opacity-50"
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
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#0095F6] border-[1.5px] border-[#1C1F26] text-white flex items-center justify-center">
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

      <ImageCropEditModal
        open={Boolean(pendingCropFile)}
        file={pendingCropFile}
        title="Edit Photo"
        defaultAspect="9:16"
        allowAspectSwitch
        onCancel={() => setPendingCropFile(null)}
        onSkipOriginal={(orig) => {
          setPendingCropFile(null);
          void stageImageFile(orig);
        }}
        onApply={(edited) => {
          setPendingCropFile(null);
          void stageImageFile(edited);
        }}
      />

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

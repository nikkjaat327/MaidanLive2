import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Crop,
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';

export type CropAspectKey =
  | 'original'
  | '3:4'
  | '4:5'
  | '1:1'
  | '4:3'
  | '1.91:1'
  | '2:1'
  | '2.5:1'
  | '3:1'
  | '9:16'
  | '16:9';

type EditorTab = 'crop' | 'adjust' | 'filters' | 'more';

interface ImageCropEditModalProps {
  open: boolean;
  file: File | null;
  title?: string;
  defaultAspect?: CropAspectKey;
  allowedAspects?: CropAspectKey[];
  autoSelectClosestAspect?: boolean;
  outputSize?: { w: number; h: number };
  allowAspectSwitch?: boolean;
  showSizeSelector?: boolean;
  applyButtonLabel?: string;
  onCancel: () => void;
  onSkipOriginal?: (file: File) => void;
  onApply: (editedFile: File) => void;
}

const SIZE_PRESETS = [
  { key: 'compact', label: 'Compact', scale: 0.75 },
  { key: 'standard', label: 'Standard', scale: 1 },
  { key: 'hd', label: 'HD', scale: 1.25 },
] as const;

const ASPECT_OPTIONS: Array<{
  key: CropAspectKey;
  label: string;
  ratio: number | null;
  exportSize: { w: number; h: number } | null;
}> = [
  { key: 'original', label: 'Original', ratio: null, exportSize: null },
  { key: '3:4', label: '3:4', ratio: 3 / 4, exportSize: { w: 1080, h: 1440 } },
  { key: '4:5', label: '4:5', ratio: 4 / 5, exportSize: { w: 1080, h: 1350 } },
  { key: '1:1', label: '1:1', ratio: 1, exportSize: { w: 1080, h: 1080 } },
  { key: '4:3', label: '4:3', ratio: 4 / 3, exportSize: { w: 1200, h: 900 } },
  { key: '1.91:1', label: '1.91:1', ratio: 1080 / 566, exportSize: { w: 1080, h: 566 } },
  { key: '2:1', label: '2:1', ratio: 2, exportSize: { w: 1280, h: 640 } },
  { key: '2.5:1', label: '2.5:1', ratio: 2.5, exportSize: { w: 1500, h: 600 } },
  { key: '3:1', label: '3:1', ratio: 3, exportSize: { w: 1500, h: 500 } },
  { key: '9:16', label: '9:16', ratio: 9 / 16, exportSize: { w: 1080, h: 1920 } },
  { key: '16:9', label: '16:9', ratio: 16 / 9, exportSize: { w: 1280, h: 720 } },
];

const FILTER_PRESETS = [
  { key: 'original', label: 'Original', brightness: 100, contrast: 100, saturate: 100, sepia: 0, grayscale: 0 },
  { key: 'vibrant', label: 'Vibrant', brightness: 104, contrast: 110, saturate: 128, sepia: 0, grayscale: 0 },
  { key: 'warm', label: 'Warm', brightness: 103, contrast: 105, saturate: 112, sepia: 18, grayscale: 0 },
  { key: 'crisp', label: 'Crisp', brightness: 102, contrast: 118, saturate: 105, sepia: 0, grayscale: 0 },
  { key: 'bw', label: 'B&W', brightness: 104, contrast: 116, saturate: 0, sepia: 0, grayscale: 100 },
] as const;

const RULER_TICKS = Array.from({ length: 37 }, (_, i) => i - 18);

function computeStraightenCoverScale(
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  angleDeg: number
): number {
  const rad = Math.abs((angleDeg * Math.PI) / 180);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const baseScale = Math.max(frameW / Math.max(1, imgW), frameH / Math.max(1, imgH));
  if (rad < 0.0001) return baseScale;
  const reqW = frameW * cos + frameH * sin;
  const reqH = frameW * sin + frameH * cos;
  return Math.max(reqW / Math.max(1, imgW), reqH / Math.max(1, imgH));
}

export function ImageCropEditModal({
  open,
  file,
  title = 'Edit Photo',
  defaultAspect = 'original',
  allowedAspects,
  autoSelectClosestAspect = false,
  outputSize,
  allowAspectSwitch = true,
  showSizeSelector = false,
  applyButtonLabel = 'Apply',
  onCancel,
  onSkipOriginal,
  onApply,
}: ImageCropEditModalProps) {
  const { isDarkArena } = useCustomerTheme();

  const [imgUrl, setImgUrl] = useState('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [aspectKey, setAspectKey] = useState<CropAspectKey>(defaultAspect);
  const [sizePresetKey, setSizePresetKey] = useState<(typeof SIZE_PRESETS)[number]['key']>('standard');
  const [activeTab, setActiveTab] = useState<EditorTab>('crop');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [straighten, setStraighten] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [presetKey, setPresetKey] = useState<(typeof FILTER_PRESETS)[number]['key']>('original');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [exporting, setExporting] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startMidX: number;
    startMidY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const lastTapRef = useRef<number>(0);

  const visibleAspectOptions = useMemo(() => {
    if (!allowedAspects || allowedAspects.length === 0) return ASPECT_OPTIONS;
    const filtered = ASPECT_OPTIONS.filter((opt) => allowedAspects.includes(opt.key));
    return filtered.length > 0 ? filtered : ASPECT_OPTIONS;
  }, [allowedAspects]);

  const resetAllEdits = () => {
    setAspectKey(defaultAspect);
    setSizePresetKey('standard');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setStraighten(0);
    setFlipX(false);
    setPresetKey('original');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
  };

  useEffect(() => {
    if (!open || !file) {
      setImgUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    setAspectKey(defaultAspect);
    setSizePresetKey('standard');
    setActiveTab('crop');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setStraighten(0);
    setFlipX(false);
    setPresetKey('original');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);

    const img = new Image();
    img.onload = () => {
      const nw = img.naturalWidth || 1;
      const nh = img.naturalHeight || 1;
      setNaturalSize({ w: nw, h: nh });
      if (autoSelectClosestAspect) {
        const ratio = nw / Math.max(1, nh);
        if (ratio >= 1.32 && visibleAspectOptions.some((o) => o.key === '1.91:1')) {
          setAspectKey('1.91:1');
        } else if (ratio >= 0.92 && ratio < 1.32 && visibleAspectOptions.some((o) => o.key === '1:1')) {
          setAspectKey('1:1');
        } else if (ratio <= 0.77 && visibleAspectOptions.some((o) => o.key === '3:4')) {
          setAspectKey('3:4');
        } else if (visibleAspectOptions.some((o) => o.key === '4:5')) {
          setAspectKey('4:5');
        }
      }
    };
    img.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [open, file, defaultAspect, autoSelectClosestAspect, visibleAspectOptions]);

  const rotatedDims = useMemo(() => {
    const isSwapped = rotation % 180 !== 0;
    return {
      w: isSwapped ? naturalSize.h : naturalSize.w,
      h: isSwapped ? naturalSize.w : naturalSize.h,
    };
  }, [naturalSize, rotation]);

  const targetRatio = useMemo(() => {
    const opt = ASPECT_OPTIONS.find((o) => o.key === aspectKey);
    if (opt?.ratio) return opt.ratio;
    return rotatedDims.w / Math.max(1, rotatedDims.h);
  }, [aspectKey, rotatedDims]);

  const activePreset = useMemo(
    () => FILTER_PRESETS.find((p) => p.key === presetKey) || FILTER_PRESETS[0],
    [presetKey]
  );

  const cssFilter = useMemo(() => {
    const effBrightness = Math.round((brightness * activePreset.brightness) / 100);
    const effContrast = Math.round((contrast * activePreset.contrast) / 100);
    const effSaturate = Math.round((saturation * activePreset.saturate) / 100);
    return `brightness(${effBrightness}%) contrast(${effContrast}%) saturate(${effSaturate}%) sepia(${activePreset.sepia}%) grayscale(${activePreset.grayscale}%)`;
  }, [brightness, contrast, saturation, activePreset]);

  const sizeScale = useMemo(
    () => (showSizeSelector ? SIZE_PRESETS.find((p) => p.key === sizePresetKey)?.scale || 1 : 1),
    [showSizeSelector, sizePresetKey]
  );

  const computedOutputSize = useMemo(() => {
    const opt = ASPECT_OPTIONS.find((o) => o.key === aspectKey);
    const base =
      outputSize ||
      opt?.exportSize ||
      (targetRatio >= 1
        ? { w: 1200, h: Math.max(320, Math.round(1200 / targetRatio)) }
        : { w: Math.max(320, Math.round(1440 * targetRatio)), h: 1440 });
    return {
      w: Math.max(320, Math.round(base.w * sizeScale)),
      h: Math.max(200, Math.round(base.h * sizeScale)),
    };
  }, [aspectKey, outputSize, targetRatio, sizeScale]);

  const stageStyle = useMemo(() => {
    const viewportMaxW =
      typeof window !== 'undefined' ? Math.max(240, Math.min(window.innerWidth - 56, 420)) : 360;
    const isWideCover = targetRatio >= 1.85;
    const maxW = Math.min(isWideCover ? 420 : 320, viewportMaxW);
    const maxH = isWideCover ? 260 : 395;
    let w = maxW;
    let h = w / targetRatio;
    if (h > maxH) {
      h = maxH;
      w = h * targetRatio;
    }
    return {
      width: `${Math.round(w)}px`,
      height: `${Math.round(h)}px`,
    };
  }, [targetRatio]);

  const clampPan = (nx: number, ny: number, curZoom: number, curStraighten = straighten) => {
    const stageW = parseFloat(stageStyle.width) || 320;
    const stageH = parseFloat(stageStyle.height) || 320;
    const coverScale = computeStraightenCoverScale(
      rotatedDims.w,
      rotatedDims.h,
      stageW,
      stageH,
      curStraighten
    );
    const drawnW = rotatedDims.w * coverScale * curZoom;
    const drawnH = rotatedDims.h * coverScale * curZoom;
    const rad = Math.abs((curStraighten * Math.PI) / 180);
    const minNeededW = stageW * Math.cos(rad) + stageH * Math.sin(rad);
    const minNeededH = stageW * Math.sin(rad) + stageH * Math.cos(rad);
    const maxPanX = Math.max(0, (drawnW - minNeededW) / 2);
    const maxPanY = Math.max(0, (drawnH - minNeededH) / 2);
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, nx)),
      y: Math.max(-maxPanY, Math.min(maxPanY, ny)),
    };
  };

  useEffect(() => {
    setPan((prev) => {
      const clamped = clampPan(prev.x, prev.y, zoom, straighten);
      if (clamped.x === prev.x && clamped.y === prev.y) return prev;
      return clamped;
    });
  }, [stageStyle.width, stageStyle.height, rotatedDims.w, rotatedDims.h, zoom, straighten]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        const nextZoom = zoomRef.current > 1.25 ? 1 : 2;
        setZoom(nextZoom);
        setPan(nextZoom === 1 ? { x: 0, y: 0 } : clampPan(panRef.current.x, panRef.current.y, nextZoom));
      } else {
        lastTapRef.current = now;
      }

      pinchRef.current = null;
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: panRef.current.x,
        origY: panRef.current.y,
      };
    } else if (pointersRef.current.size >= 2) {
      dragRef.current.active = false;
      const [p1, p2] = Array.from(pointersRef.current.values());
      const startDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      pinchRef.current = {
        active: true,
        startDist,
        startZoom: zoomRef.current,
        startMidX: (p1.x + p2.x) / 2,
        startMidY: (p1.y + p2.y) / 2,
        origX: panRef.current.x,
        origY: panRef.current.y,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2 && pinchRef.current?.active) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const curDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const curMidX = (p1.x + p2.x) / 2;
      const curMidY = (p1.y + p2.y) / 2;
      const ps = pinchRef.current;

      const nextZoom = Math.min(3, Math.max(1, ps.startZoom * (curDist / ps.startDist)));
      const rect = stageRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : ps.startMidX;
      const cy = rect ? rect.top + rect.height / 2 : ps.startMidY;
      const relStartX = ps.startMidX - cx;
      const relStartY = ps.startMidY - cy;
      const k = nextZoom / ps.startZoom;

      const rawX = ps.origX * k + relStartX * (1 - k) + (curMidX - ps.startMidX);
      const rawY = ps.origY * k + relStartY * (1 - k) + (curMidY - ps.startMidY);
      setZoom(nextZoom);
      setPan(clampPan(rawX, rawY, nextZoom));
      return;
    }

    if (pointersRef.current.size === 1 && dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoomRef.current));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 1) {
      const [remaining] = Array.from(pointersRef.current.values());
      pinchRef.current = null;
      dragRef.current = {
        active: true,
        startX: remaining.x,
        startY: remaining.y,
        origX: panRef.current.x,
        origY: panRef.current.y,
      };
    } else if (pointersRef.current.size === 0) {
      pinchRef.current = null;
      dragRef.current.active = false;
    }
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.0025;
    const nextZoom = Math.min(3, Math.max(1, zoomRef.current + delta));
    setZoom(nextZoom);
    setPan((p) => clampPan(p.x, p.y, nextZoom));
  };

  const handleSave = async () => {
    if (!file || !imgUrl || exporting) return;
    setExporting(true);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load failed'));
        el.src = imgUrl;
      });

      const realW = img.naturalWidth || naturalSize.w || 1;
      const realH = img.naturalHeight || naturalSize.h || 1;
      const isSwapped = rotation % 180 !== 0;
      const effRotatedW = isSwapped ? realH : realW;
      const effRotatedH = isSwapped ? realW : realH;

      const stageW = parseFloat(stageStyle.width) || 320;
      const outW = computedOutputSize.w;
      const outH = computedOutputSize.h;

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = isDarkArena ? '#05070B' : '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
      if (cssFilter !== 'brightness(100%) contrast(100%) saturate(100%) sepia(0%) grayscale(0%)') {
        try {
          ctx.filter = cssFilter;
        } catch {
          // ignore on browsers without canvas filter support
        }
      }

      const outCoverScale = computeStraightenCoverScale(
        effRotatedW,
        effRotatedH,
        outW,
        outH,
        straighten
      );
      const effScale = outCoverScale * zoom;
      const drawnOutW = effRotatedW * effScale;
      const drawnOutH = effRotatedH * effScale;
      const rad = Math.abs((straighten * Math.PI) / 180);
      const minNeededW = outW * Math.cos(rad) + outH * Math.sin(rad);
      const minNeededH = outW * Math.sin(rad) + outH * Math.cos(rad);
      const maxOutPanX = Math.max(0, (drawnOutW - minNeededW) / 2);
      const maxOutPanY = Math.max(0, (drawnOutH - minNeededH) / 2);
      const scaleToOut = outW / stageW;
      const clampedOutPanX = Math.max(-maxOutPanX, Math.min(maxOutPanX, pan.x * scaleToOut));
      const clampedOutPanY = Math.max(-maxOutPanY, Math.min(maxOutPanY, pan.y * scaleToOut));

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      ctx.translate(outW / 2 + clampedOutPanX, outH / 2 + clampedOutPanY);
      ctx.rotate(((rotation + straighten) * Math.PI) / 180);
      ctx.scale((flipX ? -1 : 1) * effScale, effScale);
      ctx.drawImage(img, -realW / 2, -realH / 2, realW, realH);
      ctx.restore();

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
      );
      if (!blob) {
        onApply(file);
        return;
      }

      const baseName =
        (file.name || 'edited_photo')
          .replace(/\.[^/.]+$/, '')
          .replace(/[^a-zA-Z0-9_-]+/g, '_')
          .slice(0, 48) || 'edited_photo';

      const outFile = new File([blob], `${baseName}.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
      onApply(outFile);
    } catch {
      onApply(file);
    } finally {
      setExporting(false);
    }
  };

  if (!open || !file || typeof document === 'undefined') return null;

  const stageW = parseFloat(stageStyle.width) || 320;
  const stageH = parseFloat(stageStyle.height) || 320;
  const baseScale = computeStraightenCoverScale(
    rotatedDims.w,
    rotatedDims.h,
    stageW,
    stageH,
    straighten
  );

  const shellClass = isDarkArena
    ? 'bg-[#07090E] border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';
  const surfaceBtnClass = isDarkArena
    ? 'bg-[#141923] border-white/10 text-slate-200 hover:bg-[#1E2534]'
    : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/80';
  const tabBorderClass = isDarkArena ? 'border-white/10' : 'border-slate-200';
  const mutedTextClass = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const panelClass = isDarkArena
    ? 'bg-[#0E131B] border-white/10'
    : 'bg-slate-50 border-slate-200/90';

  const tabs: Array<{ key: EditorTab; label: string; icon: typeof Crop }> = [
    { key: 'crop', label: 'Crop', icon: Crop },
    { key: 'adjust', label: 'Adjust', icon: Sliders },
    { key: 'filters', label: 'Filters', icon: Sparkles },
    { key: 'more', label: 'More', icon: SlidersHorizontal },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[110] bg-slate-950/88 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`border-0 sm:border w-full h-[100dvh] sm:h-auto sm:max-w-[440px] sm:max-h-[94dvh] sm:rounded-[26px] flex flex-col overflow-hidden shadow-2xl ${shellClass}`}
      >
        {/* Top Navigation Header: X | Edit Photo | Next */}
        <div
          className={`px-4 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-3 flex items-center justify-between gap-2 shrink-0 ${
            isDarkArena ? 'bg-[#07090E]' : 'bg-white'
          }`}
        >
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel edit"
            className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
              isDarkArena ? 'text-white/90 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
          <h3 className="text-[16px] font-extrabold tracking-tight truncate">{title}</h3>
          <button
            type="button"
            disabled={exporting}
            onClick={handleSave}
            className="min-h-[36px] px-2.5 text-[15px] font-extrabold text-[#FF6B00] hover:text-[#EA580C] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {exporting ? '...' : 'Next'}
          </button>
        </div>

        {/* Center Preview Stage with Ambient Blurred Photo Backdrop */}
        <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto">
          <div className="px-3 sm:px-4 pt-1 flex-1 flex items-center justify-center">
            <div className="relative w-full min-h-[250px] sm:min-h-[320px] rounded-[20px] overflow-hidden flex items-center justify-center py-3 px-2 bg-[#14171D]">
              {/* Soft blurred photo backdrop */}
              {imgUrl && (
                <img
                  src={imgUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-45 pointer-events-none select-none"
                />
              )}
              <div className="absolute inset-0 bg-black/28 pointer-events-none" />

              {/* Sharp Interactive Crop Frame */}
              <div
                ref={stageRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheelZoom}
                style={{ ...stageStyle, touchAction: 'none' }}
                className="relative z-10 overflow-hidden bg-slate-950 touch-none cursor-grab active:cursor-grabbing select-none shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
              >
                {imgUrl && (
                  <img
                    src={imgUrl}
                    alt="Crop preview"
                    draggable={false}
                    style={{
                      width: `${naturalSize.w}px`,
                      height: `${naturalSize.h}px`,
                      maxWidth: 'none',
                      maxHeight: 'none',
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) rotate(${rotation + straighten}deg) scale(${
                        (flipX ? -1 : 1) * baseScale * zoom
                      }, ${baseScale * zoom})`,
                      filter: cssFilter,
                    }}
                  />
                )}

                {/* Crisp 3x3 Rule-of-Thirds Grid */}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="border-[0.5px] border-white/45"
                    />
                  ))}
                </div>

                {/* Bold White L-Shaped Corner Brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 w-5 h-5 border-t-[3.5px] border-l-[3.5px] border-white rounded-tl-[2px]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 w-5 h-5 border-t-[3.5px] border-r-[3.5px] border-white rounded-tr-[2px]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-0 w-5 h-5 border-b-[3.5px] border-l-[3.5px] border-white rounded-bl-[2px]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 border-b-[3.5px] border-r-[3.5px] border-white rounded-br-[2px]"
                />
              </div>
            </div>
          </div>

          {/* Controls Stack */}
          <div className="px-3.5 sm:px-4 pt-3.5 pb-2 space-y-3 shrink-0">
            {/* Aspect Ratio Row: Rotate | Ratios | Flip */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Rotate 90 degrees"
                onClick={() => {
                  setRotation((r) => (r + 90) % 360);
                  setPan({ x: 0, y: 0 });
                }}
                className={`w-9 h-9 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${surfaceBtnClass}`}
              >
                <RotateCw className="w-4 h-4" />
              </button>

              {allowAspectSwitch ? (
                <div className="flex-1 flex items-center justify-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  {visibleAspectOptions.map((opt) => {
                    const active = aspectKey === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setAspectKey(opt.key);
                          setPan({ x: 0, y: 0 });
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold border whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                          active
                            ? isDarkArena
                              ? 'bg-[#26160C] border-[#FF6B00] text-[#FF8C33]'
                              : 'bg-[#FFF3E8] border-[#FF6B00] text-[#EA580C]'
                            : surfaceBtnClass
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className={`text-xs font-semibold tabular-nums ${mutedTextClass}`}>
                  {computedOutputSize.w} × {computedOutputSize.h} px
                </span>
              )}

              <button
                type="button"
                aria-label="Flip horizontally"
                onClick={() => setFlipX((v) => !v)}
                className={`w-9 h-9 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  flipX
                    ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                    : surfaceBtnClass
                }`}
              >
                <FlipHorizontal2 className="w-4 h-4" />
              </button>
            </div>

            {/* 4-Tab Bar: Crop | Adjust | Filters | More */}
            <div className={`grid grid-cols-4 border-b ${tabBorderClass}`}>
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative pb-2.5 pt-1 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#FF6B00]'
                        : isDarkArena
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 2} />
                    <span className="text-[11px] font-bold tracking-tight">{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-full bg-[#FF6B00]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Tab Tool Content */}
            <div className="min-h-[82px] flex flex-col justify-center">
              {activeTab === 'crop' && (
                <div className="space-y-2">
                  {/* Centered degree pill readout */}
                  <div className="flex justify-center">
                    <span
                      className={`px-3 py-0.5 rounded-full text-[12px] font-bold tabular-nums border ${
                        isDarkArena
                          ? 'bg-[#171B24] border-white/10 text-white'
                          : 'bg-slate-100 border-slate-200 text-slate-800'
                      }`}
                    >
                      {straighten > 0 ? `+${straighten}` : straighten}°
                    </span>
                  </div>

                  {/* Interactive Tick-Mark Straighten Ruler */}
                  <div className="flex items-center gap-2.5 px-1">
                    <button
                      type="button"
                      aria-label="Tilt left"
                      onClick={() => setStraighten((s) => Math.max(-45, s - 1))}
                      className={`p-1.5 rounded-full transition-colors cursor-pointer ${mutedTextClass} hover:text-[#FF6B00]`}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>

                    <div className="relative flex-1 h-8 flex items-center justify-center">
                      {/* Visual ruler ticks shifting inversely to straighten angle */}
                      <div className="w-full h-full flex items-center justify-between overflow-hidden pointer-events-none px-1">
                        {RULER_TICKS.map((tick) => {
                          const isMajor = tick % 6 === 0;
                          const distFromCenter = Math.abs(tick - Math.round(straighten / 2.5));
                          const fade = Math.max(0.18, 1 - distFromCenter * 0.055);
                          const isCenterMark = tick === 0;
                          return (
                            <span
                              key={tick}
                              style={{ opacity: isCenterMark ? 1 : fade }}
                              className={`rounded-full shrink-0 ${
                                isCenterMark
                                  ? 'w-[2.5px] h-5 bg-[#FF6B00]'
                                  : isMajor
                                    ? isDarkArena
                                      ? 'w-[1.5px] h-3.5 bg-white/75'
                                      : 'w-[1.5px] h-3.5 bg-slate-500'
                                    : isDarkArena
                                      ? 'w-[1px] h-2 bg-white/40'
                                      : 'w-[1px] h-2 bg-slate-300'
                              }`}
                            />
                          );
                        })}
                      </div>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        step={1}
                        value={straighten}
                        onChange={(e) => setStraighten(Number(e.target.value))}
                        aria-label="Straighten angle"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                      />
                    </div>

                    <button
                      type="button"
                      aria-label="Tilt right"
                      onClick={() => setStraighten((s) => Math.min(45, s + 1))}
                      className={`p-1.5 rounded-full transition-colors cursor-pointer ${mutedTextClass} hover:text-[#FF6B00]`}
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'adjust' && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-1">
                  <label className="space-y-1 text-[11px] font-semibold">
                    <span className="flex items-center justify-between">
                      <span className={mutedTextClass}>Zoom</span>
                      <span className="tabular-nums">{zoom.toFixed(1)}×</span>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => {
                        const nextZoom = Number(e.target.value);
                        setZoom(nextZoom);
                        setPan((p) => clampPan(p.x, p.y, nextZoom));
                      }}
                      className="w-full accent-[#FF6B00] cursor-pointer"
                    />
                  </label>

                  <label className="space-y-1 text-[11px] font-semibold">
                    <span className="flex items-center justify-between">
                      <span className={mutedTextClass}>Brightness</span>
                      <span className="tabular-nums">{brightness}%</span>
                    </span>
                    <input
                      type="range"
                      min={70}
                      max={135}
                      step={1}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-[#FF6B00] cursor-pointer"
                    />
                  </label>

                  <label className="space-y-1 text-[11px] font-semibold">
                    <span className="flex items-center justify-between">
                      <span className={mutedTextClass}>Contrast</span>
                      <span className="tabular-nums">{contrast}%</span>
                    </span>
                    <input
                      type="range"
                      min={70}
                      max={140}
                      step={1}
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full accent-[#FF6B00] cursor-pointer"
                    />
                  </label>

                  <label className="space-y-1 text-[11px] font-semibold">
                    <span className="flex items-center justify-between">
                      <span className={mutedTextClass}>Saturation</span>
                      <span className="tabular-nums">{saturation}%</span>
                    </span>
                    <input
                      type="range"
                      min={40}
                      max={150}
                      step={1}
                      value={saturation}
                      onChange={(e) => setSaturation(Number(e.target.value))}
                      className="w-full accent-[#FF6B00] cursor-pointer"
                    />
                  </label>
                </div>
              )}

              {activeTab === 'filters' && (
                <div className="flex items-center justify-start sm:justify-center gap-2.5 overflow-x-auto no-scrollbar py-1 px-0.5">
                  {FILTER_PRESETS.map((preset) => {
                    const active = presetKey === preset.key;
                    const thumbFilter = `brightness(${preset.brightness}%) contrast(${preset.contrast}%) saturate(${preset.saturate}%) sepia(${preset.sepia}%) grayscale(${preset.grayscale}%)`;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setPresetKey(preset.key)}
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                      >
                        <div
                          className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-all ${
                            active
                              ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/25 scale-105'
                              : isDarkArena
                                ? 'border-white/15 group-hover:border-white/35'
                                : 'border-slate-200 group-hover:border-slate-400'
                          }`}
                        >
                          {imgUrl && (
                            <img
                              src={imgUrl}
                              alt={preset.label}
                              style={{ filter: thumbFilter }}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <span
                          className={`text-[10.5px] font-bold ${
                            active ? 'text-[#FF6B00]' : mutedTextClass
                          }`}
                        >
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'more' && (
                <div className={`rounded-2xl border p-3 space-y-2.5 ${panelClass}`}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${mutedTextClass}`}>Output Resolution</span>
                    <span className="font-bold tabular-nums">
                      {computedOutputSize.w} × {computedOutputSize.h} px
                    </span>
                  </div>
                  {showSizeSelector && (
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold ${mutedTextClass}`}>Export Size</span>
                      <div className="flex items-center gap-1.5">
                        {SIZE_PRESETS.map((preset) => (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => setSizePresetKey(preset.key)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              sizePresetKey === preset.key
                                ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                                : surfaceBtnClass
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {onSkipOriginal && (
                    <button
                      type="button"
                      onClick={() => onSkipOriginal(file)}
                      className={`w-full py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${surfaceBtnClass}`}
                    >
                      Use Original Without Cropping
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Footer: Reset | Apply */}
        <div
          className={`px-3.5 sm:px-4 pt-2.5 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] grid grid-cols-2 gap-3 shrink-0 ${
            isDarkArena ? 'bg-[#07090E]' : 'bg-white'
          }`}
        >
          <button
            type="button"
            disabled={exporting}
            onClick={resetAllEdits}
            className={`min-h-[46px] rounded-2xl border text-[14px] font-bold inline-flex items-center justify-center gap-2 transition-colors active:scale-[.98] cursor-pointer disabled:opacity-50 ${surfaceBtnClass}`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleSave}
            className="min-h-[46px] rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#F45A00] hover:brightness-105 text-white text-[14px] font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(255,107,0,0.35)] active:scale-[.98] transition-all cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" strokeWidth={2.8} />
            <span>{exporting ? 'Applying...' : applyButtonLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

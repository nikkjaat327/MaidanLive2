import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  FlipHorizontal2,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';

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

export function ImageCropEditModal({
  open,
  file,
  title = 'Crop & Edit Photo',
  defaultAspect = 'original',
  allowedAspects,
  autoSelectClosestAspect = false,
  outputSize,
  allowAspectSwitch = true,
  showSizeSelector = false,
  applyButtonLabel = 'Apply & Continue',
  onCancel,
  onSkipOriginal,
  onApply,
}: ImageCropEditModalProps) {
  const [imgUrl, setImgUrl] = useState('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [aspectKey, setAspectKey] = useState<CropAspectKey>(defaultAspect);
  const [sizePresetKey, setSizePresetKey] = useState<(typeof SIZE_PRESETS)[number]['key']>('standard');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [presetKey, setPresetKey] = useState<(typeof FILTER_PRESETS)[number]['key']>('original');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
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

  useEffect(() => {
    if (!open || !file) {
      setImgUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    setAspectKey(defaultAspect);
    setSizePresetKey('standard');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setFlipX(false);
    setPresetKey('original');
    setBrightness(100);
    setContrast(100);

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
    return `brightness(${effBrightness}%) contrast(${effContrast}%) saturate(${activePreset.saturate}%) sepia(${activePreset.sepia}%) grayscale(${activePreset.grayscale}%)`;
  }, [brightness, contrast, activePreset]);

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
      typeof window !== 'undefined' ? Math.max(260, window.innerWidth - 48) : 440;
    const isWideCover = targetRatio >= 2;
    const maxW = Math.min(isWideCover ? 460 : 390, viewportMaxW);
    const maxH = isWideCover ? 280 : 420;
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

  // Clamp pan whenever zoom/aspect changes
  const clampPan = (nx: number, ny: number, curZoom: number) => {
    const stageW = parseFloat(stageStyle.width) || 320;
    const stageH = parseFloat(stageStyle.height) || 320;
    const baseScale = Math.max(stageW / rotatedDims.w, stageH / rotatedDims.h);
    const drawnW = rotatedDims.w * baseScale * curZoom;
    const drawnH = rotatedDims.h * baseScale * curZoom;
    const maxPanX = Math.max(0, (drawnW - stageW) / 2);
    const maxPanY = Math.max(0, (drawnH - stageH) / 2);
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, nx)),
      y: Math.max(-maxPanY, Math.min(maxPanY, ny)),
    };
  };

  useEffect(() => {
    setPan((prev) => {
      const clamped = clampPan(prev.x, prev.y, zoom);
      if (clamped.x === prev.x && clamped.y === prev.y) return prev;
      return clamped;
    });
  }, [stageStyle.width, stageStyle.height, rotatedDims.w, rotatedDims.h, zoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      // Check double-tap / double-click zoom toggle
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
    if (!file || !imgUrl) return;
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
      const opt = ASPECT_OPTIONS.find((o) => o.key === aspectKey);
      const effTargetRatio = opt?.ratio || effRotatedW / Math.max(1, effRotatedH);

      const stageW = parseFloat(stageStyle.width) || 320;
      const stageH = parseFloat(stageStyle.height) || 320;

      const outW = computedOutputSize.w;
      const outH = computedOutputSize.h;

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
      if (cssFilter !== 'brightness(100%) contrast(100%) saturate(100%) sepia(0%) grayscale(0%)') {
        try {
          ctx.filter = cssFilter;
        } catch {
          // ignore on browsers without canvas filter support
        }
      }

      const outBaseScale = Math.max(outW / effRotatedW, outH / effRotatedH);
      const effScale = outBaseScale * zoom;
      const drawnOutW = effRotatedW * effScale;
      const drawnOutH = effRotatedH * effScale;
      const maxOutPanX = Math.max(0, (drawnOutW - outW) / 2);
      const maxOutPanY = Math.max(0, (drawnOutH - outH) / 2);
      const scaleToOut = outW / stageW;
      const clampedOutPanX = Math.max(-maxOutPanX, Math.min(maxOutPanX, pan.x * scaleToOut));
      const clampedOutPanY = Math.max(-maxOutPanY, Math.min(maxOutPanY, pan.y * scaleToOut));

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      ctx.translate(outW / 2 + clampedOutPanX, outH / 2 + clampedOutPanY);
      ctx.rotate((rotation * Math.PI) / 180);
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

      const baseName = (file.name || 'edited_photo')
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
  const baseScale = Math.max(stageW / rotatedDims.w, stageH / rotatedDims.h);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl w-full max-w-lg max-h-[92dvh] sm:max-h-[94dvh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top bar */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#EA580C] shrink-0" />
            <h3 className="text-sm font-bold truncate">{title}</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onSkipOriginal && (
              <button
                type="button"
                onClick={() => onSkipOriginal(file)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                Use Original
              </button>
            )}
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel crop"
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Crop Stage */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-center bg-black/50 rounded-xl p-2 min-h-[240px]">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheelZoom}
              style={{ ...stageStyle, touchAction: 'none' }}
              className="relative overflow-hidden rounded-lg border-2 border-white/60 bg-slate-950 touch-none cursor-grab active:cursor-grabbing select-none"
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
                    transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${
                      (flipX ? -1 : 1) * baseScale * zoom
                    }, ${baseScale * zoom})`,
                    filter: cssFilter,
                  }}
                />
              )}
              {/* Rule-of-thirds overlay */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/25" />
                ))}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-center text-slate-400">
            <span className="font-semibold text-slate-300 mr-1.5 tabular-nums">
              {computedOutputSize.w} × {computedOutputSize.h} px ·
            </span>
            Pinch or slide to zoom · Double-tap 2× · Drag to fit frame
          </p>

          {/* Aspect Ratio + Rotate/Flip Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {allowAspectSwitch && (
              <div className="flex flex-wrap items-center gap-1.5">
                {visibleAspectOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setAspectKey(opt.key);
                      setPan({ x: 0, y: 0 });
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      aspectKey === opt.key
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => {
                  setRotation((r) => (r + 90) % 360);
                  setPan({ x: 0, y: 0 });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Rotate
              </button>
              <button
                type="button"
                onClick={() => setFlipX((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                  flipX
                    ? 'bg-[#EA580C] border-[#EA580C] text-white'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                Flip
              </button>
            </div>
          </div>

          {/* Zoom + Adjustments */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
            <label className="space-y-1 text-[11px] font-semibold text-slate-300">
              <span className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <ZoomIn className="w-3 h-3 text-[#EA580C]" /> Zoom
                </span>
                <span className="tabular-nums">{zoom.toFixed(1)}x</span>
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
                className="w-full accent-[#EA580C]"
              />
            </label>

            <label className="space-y-1 text-[11px] font-semibold text-slate-300">
              <span className="flex items-center justify-between">
                <span>Brightness</span>
                <span className="tabular-nums">{brightness}%</span>
              </span>
              <input
                type="range"
                min={70}
                max={135}
                step={1}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-[#EA580C]"
              />
            </label>

            <label className="space-y-1 text-[11px] font-semibold text-slate-300">
              <span className="flex items-center justify-between">
                <span>Contrast</span>
                <span className="tabular-nums">{contrast}%</span>
              </span>
              <input
                type="range"
                min={70}
                max={140}
                step={1}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-[#EA580C]"
              />
            </label>
          </div>

          {/* Optional Output Size Selector */}
          {showSizeSelector && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2">
              <span className="text-[11px] font-semibold text-slate-300">
                Output Size
              </span>
              <div className="flex items-center gap-1.5">
                {SIZE_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setSizePresetKey(preset.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      sizePresetKey === preset.key
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filter Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 shrink-0 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
              Filter:
            </span>
            {FILTER_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => setPresetKey(preset.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                  presetKey === preset.key
                    ? 'bg-white text-slate-900 border-white'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 pt-3 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleSave}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {exporting ? 'Applying Edits...' : applyButtonLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

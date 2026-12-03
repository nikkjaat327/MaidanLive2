import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FlipHorizontal2,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';

export type CropAspectKey = 'original' | '1:1' | '4:5' | '9:16' | '16:9';

interface ImageCropEditModalProps {
  open: boolean;
  file: File | null;
  title?: string;
  defaultAspect?: CropAspectKey;
  allowAspectSwitch?: boolean;
  onCancel: () => void;
  onSkipOriginal?: (file: File) => void;
  onApply: (editedFile: File) => void;
}

const ASPECT_OPTIONS: Array<{ key: CropAspectKey; label: string; ratio: number | null }> = [
  { key: 'original', label: 'Original', ratio: null },
  { key: '1:1', label: '1:1', ratio: 1 },
  { key: '4:5', label: '4:5', ratio: 4 / 5 },
  { key: '9:16', label: '9:16', ratio: 9 / 16 },
  { key: '16:9', label: '16:9', ratio: 16 / 9 },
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
  allowAspectSwitch = true,
  onCancel,
  onSkipOriginal,
  onApply,
}: ImageCropEditModalProps) {
  const [imgUrl, setImgUrl] = useState('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [aspectKey, setAspectKey] = useState<CropAspectKey>(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [presetKey, setPresetKey] = useState<(typeof FILTER_PRESETS)[number]['key']>('original');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [exporting, setExporting] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  useEffect(() => {
    if (!open || !file) {
      setImgUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    setAspectKey(defaultAspect);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setFlipX(false);
    setPresetKey('original');
    setBrightness(100);
    setContrast(100);

    const img = new Image();
    img.onload = () => {
      setNaturalSize({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
    };
    img.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [open, file, defaultAspect]);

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

  const stageStyle = useMemo(() => {
    const maxW = 360;
    const maxH = 340;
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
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

      const stageW = parseFloat(stageStyle.width) || 320;
      const stageH = parseFloat(stageStyle.height) || 320;

      const maxOutSide = 1440;
      const outW =
        targetRatio >= 1
          ? maxOutSide
          : Math.max(320, Math.round(maxOutSide * targetRatio));
      const outH =
        targetRatio >= 1
          ? Math.max(320, Math.round(maxOutSide / targetRatio))
          : maxOutSide;

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, outW, outH);
      ctx.filter = cssFilter;

      const baseScale = Math.max(stageW / rotatedDims.w, stageH / rotatedDims.h);
      const scaleToOut = outW / stageW;

      ctx.save();
      ctx.translate(outW / 2 + pan.x * scaleToOut, outH / 2 + pan.y * scaleToOut);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale((flipX ? -1 : 1) * zoom * baseScale * scaleToOut, zoom * baseScale * scaleToOut);
      ctx.drawImage(img, -naturalSize.w / 2, -naturalSize.h / 2, naturalSize.w, naturalSize.h);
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

  if (!open || !file) return null;

  const stageW = parseFloat(stageStyle.width) || 320;
  const stageH = parseFloat(stageStyle.height) || 320;
  const baseScale = Math.max(stageW / rotatedDims.w, stageH / rotatedDims.h);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl w-full max-w-lg max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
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
              style={stageStyle}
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
            Drag to reposition · Pinch or adjust zoom below
          </p>

          {/* Aspect Ratio + Rotate/Flip Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {allowAspectSwitch && (
              <div className="flex flex-wrap items-center gap-1.5">
                {ASPECT_OPTIONS.map((opt) => (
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
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-2 shrink-0">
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
            {exporting ? 'Applying Edits...' : 'Apply & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}

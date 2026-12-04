import React, { useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw, X, ZoomIn } from 'lucide-react';
import { hapticLight } from '../../utils/haptics.ts';
import { MediaGalleryCarousel } from './MediaGalleryCarousel.tsx';

export interface LightboxMediaItem {
  url: string;
  caption?: string;
}

interface MediaLightboxModalProps {
  open: boolean;
  items: LightboxMediaItem[];
  initialIndex?: number;
  title?: string;
  isLiked?: boolean;
  likesCount?: number;
  onToggleLike?: () => void;
  onClose: () => void;
}

export function MediaLightboxModal({
  open,
  items,
  initialIndex = 0,
  title,
  isLiked,
  likesCount,
  onToggleLike,
  onClose,
}: MediaLightboxModalProps) {
  const [index, setIndex] = useState(initialIndex);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isGesturing, setIsGesturing] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pinchStateRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
  }>({ active: false, startDist: 0, startScale: 1 });
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  useEffect(() => {
    if (!open) return;
    setIndex(Math.max(0, Math.min(items.length - 1, initialIndex)));
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  }, [open, initialIndex, items.length]);

  useEffect(() => {
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  }, [index]);

  useEffect(() => {
    if (!open) {
      delete document.documentElement.dataset.modalOverlayOpen;
      return;
    }
    document.documentElement.dataset.modalOverlayOpen = 'true';
    const onCloseOverlay = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        setIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        setIndex((i) => (i - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
    window.addEventListener('keydown', onKey);
    return () => {
      delete document.documentElement.dataset.modalOverlayOpen;
      window.removeEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, items.length, onClose]);

  if (!open || items.length === 0) return null;
  const current = items[index] || items[0];
  const isZoomed = zoomScale > 1.05;

  function clampPan(nextX: number, nextY: number, scale: number): { x: number; y: number } {
    if (scale <= 1.02) return { x: 0, y: 0 };
    const w = stageRef.current?.clientWidth || 320;
    const h = stageRef.current?.clientHeight || 420;
    const maxX = Math.max(40, ((scale - 1) * w) / 2);
    const maxY = Math.max(40, ((scale - 1) * h) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  }

  function resetZoom() {
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
    setIsGesturing(false);
  }

  function toggleZoomStep() {
    if (isZoomed) {
      resetZoom();
    } else {
      setZoomScale(2.1);
      setPan({ x: 0, y: 0 });
    }
  }

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      pinchStateRef.current = {
        active: true,
        startDist: Math.max(10, dist),
        startScale: zoomScale,
      };
      panStateRef.current.active = false;
      setIsGesturing(true);
    } else if (e.touches.length === 1 && zoomScale > 1.05) {
      const t = e.touches[0];
      panStateRef.current = {
        active: true,
        startX: t.clientX,
        startY: t.clientY,
        originX: pan.x,
        originY: pan.y,
      };
      setIsGesturing(true);
    }
  }

  function handleTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    if (e.touches.length === 2 && pinchStateRef.current.active) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const nextScale = Math.max(
        1,
        Math.min(3.2, pinchStateRef.current.startScale * (dist / pinchStateRef.current.startDist))
      );
      setZoomScale(nextScale);
      setPan((prev) => clampPan(prev.x, prev.y, nextScale));
    } else if (e.touches.length === 1 && panStateRef.current.active && zoomScale > 1.05) {
      const t = e.touches[0];
      const dx = t.clientX - panStateRef.current.startX;
      const dy = t.clientY - panStateRef.current.startY;
      setPan(clampPan(panStateRef.current.originX + dx, panStateRef.current.originY + dy, zoomScale));
    }
  }

  function handleTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    if (e.touches.length < 2) {
      pinchStateRef.current.active = false;
    }
    if (e.touches.length === 0) {
      panStateRef.current.active = false;
      setIsGesturing(false);
      if (zoomScale < 1.06) {
        resetZoom();
      }
    }
  }

  const triggerLikeBurst = () => {
    if (!onToggleLike) return;
    hapticLight();
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 680);
    if (!isLiked) {
      onToggleLike();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Full frame media preview'}
      onClick={onClose}
      className="fixed inset-0 z-[105] bg-slate-950/95 backdrop-blur-xs flex flex-col justify-between p-3 sm:p-5"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 text-white z-10">
        <div className="min-w-0">
          {title && <p className="text-sm font-bold truncate">{title}</p>}
          {items.length > 1 && (
            <p className="text-xs text-slate-400 tabular-nums">
              {index + 1} / {items.length}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleZoomStep();
            }}
            aria-label={isZoomed ? 'Reset zoom' : 'Zoom in photo'}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-full bg-slate-900/90 border border-slate-700 text-white hover:bg-slate-800 text-xs font-semibold"
          >
            {isZoomed ? <RotateCcw className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            <span>{isZoomed ? '1x' : 'Zoom'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close full frame view"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-lg"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* Swipeable & Pinch-Zoomable Full-Frame Gallery */}
      <div
        ref={stageRef}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{ touchAction: isZoomed || isGesturing ? 'none' : 'pan-y' }}
        className="relative flex-1 flex items-center justify-center my-2 min-h-0 overflow-hidden"
      >
        <div
          className="w-full h-full flex items-center justify-center will-change-transform"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomScale})`,
            transition: isGesturing ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <MediaGalleryCarousel
            items={items.map((it) => ({ type: 'image', url: it.url, caption: it.caption }))}
            activeIndex={index}
            onIndexChange={setIndex}
            title={title || 'Full size media'}
            variant="lightbox"
            imageVariant="post"
            containerClassName="w-full h-full max-w-5xl"
            slideClassName="h-[74vh]"
            imageClassName="max-w-[94vw] max-h-[74vh] rounded-xl object-contain shadow-2xl"
            imageMaxWidth={1440}
            showCounterBadge={false}
            showHeartBurst={showHeartBurst}
            disableSwipe={isZoomed || isGesturing}
            onImageDoubleTap={onToggleLike ? triggerLikeBurst : toggleZoomStep}
          />
        </div>
      </div>

      {/* Footer Like / Caption */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-wrap items-center justify-between gap-3 text-white z-10 max-w-3xl mx-auto w-full"
      >
        <p className="text-xs text-slate-300 line-clamp-2 flex-1">
          {current.caption ||
            (onToggleLike
              ? 'Pinch to zoom · Double-tap to like · Swipe to browse'
              : 'Pinch or double-tap to zoom · Swipe to browse')}
        </p>
        {onToggleLike && (
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onToggleLike();
            }}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
              isLiked
                ? 'bg-rose-600 border-rose-500 text-white'
                : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-white' : ''}`} />
            <span className="tabular-nums">{likesCount ?? 0}</span>
          </button>
        )}
      </div>
    </div>
  );
}

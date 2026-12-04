import { useEffect, useState } from 'react';
import { Heart, X } from 'lucide-react';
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

  useEffect(() => {
    if (!open) return;
    setIndex(Math.max(0, Math.min(items.length - 1, initialIndex)));
  }, [open, initialIndex, items.length]);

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

  const triggerLikeBurst = () => {
    if (!onToggleLike) return;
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

      {/* Swipeable Full-Frame Gallery */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex-1 flex items-center justify-center my-2 min-h-0"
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
          onImageDoubleTap={onToggleLike ? triggerLikeBurst : undefined}
        />
      </div>

      {/* Footer Like / Caption */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-wrap items-center justify-between gap-3 text-white z-10 max-w-3xl mx-auto w-full"
      >
        <p className="text-xs text-slate-300 line-clamp-2 flex-1">
          {current.caption || (onToggleLike ? 'Double-tap photo to like · Swipe to browse' : 'Swipe left or right to browse photos')}
        </p>
        {onToggleLike && (
          <button
            type="button"
            onClick={onToggleLike}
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

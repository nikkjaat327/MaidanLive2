import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, X } from 'lucide-react';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';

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
  const lastTapRef = useRef(0);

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
    setTimeout(() => setShowHeartBurst(false), 680);
    if (!isLiked) {
      onToggleLike();
    }
  };

  const handleImagePointerUp = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      triggerLikeBurst();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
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

      {/* Main Image Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerUp={handleImagePointerUp}
        onDoubleClick={triggerLikeBurst}
        className="relative flex-1 flex items-center justify-center my-2 select-none"
      >
        <img
          src={resolveApiMediaUrl(current.url)}
          alt={current.caption || title || 'Full size media'}
          referrerPolicy="no-referrer"
          className="max-w-[95vw] max-h-[76vh] rounded-xl object-contain shadow-2xl"
        />

        {showHeartBurst && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-ping opacity-90" />
          </div>
        )}

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIndex((index - 1 + items.length) % items.length);
              }}
              aria-label="Previous image"
              className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIndex((index + 1) % items.length);
              }}
              aria-label="Next image"
              className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Footer Like / Caption */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-wrap items-center justify-between gap-3 text-white z-10 max-w-3xl mx-auto w-full"
      >
        <p className="text-xs text-slate-300 line-clamp-2 flex-1">
          {current.caption || (onToggleLike ? 'Double-tap photo to like' : '')}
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

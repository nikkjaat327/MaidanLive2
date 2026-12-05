import React, { useEffect, useMemo, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { AppImage, type AppImageVariant } from './AppImage.tsx';
import { MediaGalleryCarousel } from '../community/MediaGalleryCarousel.tsx';
import { MediaLightboxModal } from '../community/MediaLightboxModal.tsx';

interface AutoScrollPhotoGalleryProps {
  images: string[];
  title: string;
  imageVariant?: AppImageVariant;
  aspectClassName?: string;
  containerClassName?: string;
  showThumbnails?: boolean;
  showFullSizeButton?: boolean;
  autoAdvanceMs?: number;
}

export function AutoScrollPhotoGallery({
  images,
  title,
  imageVariant = 'tournament',
  aspectClassName = 'aspect-video',
  containerClassName = '',
  showThumbnails = false,
  showFullSizeButton = true,
  autoAdvanceMs = 2000,
}: AutoScrollPhotoGalleryProps) {
  const cleanImages = useMemo(
    () =>
      Array.isArray(images)
        ? images.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)
        : [],
    [images]
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    setActiveIdx((prev) => (cleanImages.length === 0 ? 0 : Math.min(prev, cleanImages.length - 1)));
  }, [cleanImages.length]);

  useEffect(() => {
    if (cleanImages.length <= 1 || paused || lightboxIdx !== null || autoAdvanceMs <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % cleanImages.length);
    }, autoAdvanceMs);
    return () => window.clearInterval(timer);
  }, [cleanImages.length, paused, lightboxIdx, autoAdvanceMs]);

  if (cleanImages.length === 0) return null;

  const carouselItems = cleanImages.map((url, idx) => ({
    type: 'image' as const,
    url,
    caption: `${title} photo ${idx + 1}`,
  }));

  return (
    <>
      <div
        className={`space-y-2.5 ${containerClassName}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`relative ${aspectClassName} overflow-hidden bg-slate-900 group`}>
          <MediaGalleryCarousel
            items={carouselItems}
            activeIndex={activeIdx}
            onIndexChange={setActiveIdx}
            title={title}
            variant="academy"
            imageVariant={imageVariant}
            containerClassName="w-full h-full"
            slideClassName="w-full h-full"
            imageClassName="w-full h-full object-cover"
            imageMaxWidth={1080}
            showCounterBadge
            counterBadgePositionClassName="top-3 left-3"
            allowWrapChevrons
            onImageTap={(i) => setLightboxIdx(i)}
          />

          {showFullSizeButton && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx(activeIdx);
              }}
              aria-label="Open image in full size"
              className="absolute top-3 right-3 z-10 px-2.5 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs transition-opacity"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Full Size</span>
            </button>
          )}
        </div>

        {showThumbnails && cleanImages.length > 1 && (
          <div data-no-swipe="true" className="flex gap-2 overflow-x-auto pb-1">
            {cleanImages.map((url, i) => (
              <button
                key={`${url}_${i}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIdx(i);
                }}
                className={`w-24 sm:w-28 shrink-0 aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                  activeIdx === i
                    ? 'border-[#EA580C] scale-[1.02]'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <AppImage
                  src={url}
                  alt={`${title} ${i + 1}`}
                  variant={imageVariant}
                  fallbackMode="icon"
                  maxWidth={240}
                  showSkeleton={false}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover"
                  fallbackClassName="bg-slate-800 text-white/40"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <MediaLightboxModal
        open={lightboxIdx !== null && cleanImages.length > 0}
        items={cleanImages.map((url, i) => ({
          url,
          caption: `${title} photo ${i + 1}`,
        }))}
        initialIndex={lightboxIdx ?? 0}
        title={title}
        onClose={() => setLightboxIdx(null)}
      />
    </>
  );
}

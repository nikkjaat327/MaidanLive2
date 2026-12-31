import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { resolveVideoPosterUrl } from '../../utils/mediaProcessing.ts';
import { prefetchGalleryAdjacentSlides } from '../../utils/imageCache.ts';
import { AppImage, type AppImageVariant } from '../common/AppImage.tsx';
import { ShortVideoPlayer } from './ShortVideoPlayer.tsx';

export interface CarouselMediaItem {
  type?: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
  caption?: string;
  skillId?: string;
}

interface MediaGalleryCarouselProps {
  items: CarouselMediaItem[];
  activeIndex?: number;
  onIndexChange?: (idx: number) => void;
  title?: string;
  isPreview?: boolean;
  variant?: 'post' | 'lightbox' | 'academy';
  imageVariant?: AppImageVariant;
  containerClassName?: string;
  slideClassName?: string;
  slideStyle?: React.CSSProperties;
  imageClassName?: string;
  imageMaxWidth?: number;
  autoPlayVideoWhenVisible?: boolean;
  showCounterBadge?: boolean;
  counterBadgePositionClassName?: string;
  showHeartBurst?: boolean;
  heartBurstPoint?: { xPct: number; yPct: number } | null;
  dotsBelow?: boolean;
  onImageTap?: (index: number) => void;
  onImageDoubleTap?: (index: number, point?: { xPct: number; yPct: number }) => void;
  onImageLoadSuccess?: (index: number, dims: { width: number; height: number }) => void;
  onVideoTap?: (index: number, item: CarouselMediaItem) => void;
  onVideoDoubleTap?: (index: number, item: CarouselMediaItem, point?: { xPct: number; yPct: number }) => void;
  allowWrapChevrons?: boolean;
  disableSwipe?: boolean;
}

export function MediaGalleryCarousel({
  items,
  activeIndex,
  onIndexChange,
  title = 'Gallery media',
  isPreview = false,
  variant = 'post',
  imageVariant = 'post',
  containerClassName = '',
  slideClassName = '',
  slideStyle,
  imageClassName = 'w-full h-full object-cover',
  imageMaxWidth = 960,
  autoPlayVideoWhenVisible = false,
  showCounterBadge = true,
  counterBadgePositionClassName = 'top-3 right-3',
  showHeartBurst = false,
  heartBurstPoint = null,
  dotsBelow = false,
  onImageTap,
  onImageDoubleTap,
  onImageLoadSuccess,
  onVideoTap,
  onVideoDoubleTap,
  allowWrapChevrons = true,
  disableSwipe = false,
}: MediaGalleryCarouselProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const currentIdx = Math.max(
    0,
    Math.min(Math.max(0, items.length - 1), activeIndex ?? internalIndex)
  );

  const [visitedSet, setVisitedSet] = useState<Set<number>>(() => new Set([0]));
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideZoomRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const singleTapTimerRef = useRef<number | null>(null);
  const lastTapAtRef = useRef(0);
  const lastTapIdxRef = useRef(-1);
  const pinchStateRef = useRef<{
    active: boolean;
    idx: number;
    initialDist: number;
    initialCenterX: number;
    initialCenterY: number;
    scale: number;
    tx: number;
    ty: number;
    endedAt: number;
  }>({
    active: false,
    idx: -1,
    initialDist: 0,
    initialCenterX: 0,
    initialCenterY: 0,
    scale: 1,
    tx: 0,
    ty: 0,
    endedAt: 0,
  });
  const wheelResetTimerRef = useRef<number | null>(null);
  const [isPinching, setIsPinching] = useState(false);

  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    axisLock: 'none' | 'horizontal' | 'vertical';
    moved: boolean;
    lastDx: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    axisLock: 'none',
    moved: false,
    lastDx: 0,
  });

  function applyZoomTransform(idx: number, scale: number, tx: number, ty: number, animate: boolean) {
    const el = slideZoomRefs.current[idx];
    if (!el) return;
    el.style.transition = animate
      ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
      : 'none';
    el.style.willChange = scale > 1.01 ? 'transform' : 'auto';
    el.style.transform =
      scale > 1.01
        ? `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
        : '';
    el.style.zIndex = scale > 1.01 ? '30' : '';
  }

  function resetPinchZoom(idx: number) {
    pinchStateRef.current.scale = 1;
    pinchStateRef.current.tx = 0;
    pinchStateRef.current.ty = 0;
    applyZoomTransform(idx, 1, 0, 0, true);
    setIsPinching(false);
  }

  function commitIndex(next: number) {
    if (items.length === 0) return;
    const bounded = Math.max(0, Math.min(items.length - 1, next));
    if (pinchStateRef.current.scale > 1.01 && pinchStateRef.current.idx >= 0) {
      resetPinchZoom(pinchStateRef.current.idx);
    }
    if (activeIndex === undefined) {
      setInternalIndex(bounded);
    }
    onIndexChange?.(bounded);
  }

  useEffect(() => {
    setVisitedSet((prev) => {
      if (prev.has(currentIdx) && (currentIdx + 1 >= items.length || prev.has(currentIdx + 1))) {
        return prev;
      }
      const next = new Set(prev);
      next.add(currentIdx);
      if (currentIdx + 1 < items.length) next.add(currentIdx + 1);
      if (currentIdx - 1 >= 0) next.add(currentIdx - 1);
      return next;
    });

    if (items.length > 1) {
      prefetchGalleryAdjacentSlides(items, currentIdx, {
        thumbWidth: 360,
        fullWidth: imageMaxWidth,
      });
    }
  }, [currentIdx, items, imageMaxWidth]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      if (wheelResetTimerRef.current) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
    };
  }, []);

  const srcSetWidths = useMemo(
    () => (variant === 'lightbox' ? [640, 960, 1280, 1600] : [360, 640, 960]),
    [variant]
  );

  if (!items || items.length === 0) return null;

  function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  }

  function handleContainerTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    if (!disableSwipe && items.length > 1) {
      e.stopPropagation();
    }
    if (e.touches.length === 2 && !isPreview) {
      const activeItem = items[currentIdx];
      if (!activeItem || activeItem.type === 'video') return;
      e.stopPropagation();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = getTouchDistance(t1, t2);
      if (dist > 8) {
        pinchStateRef.current = {
          active: true,
          idx: currentIdx,
          initialDist: dist,
          initialCenterX: (t1.clientX + t2.clientX) / 2,
          initialCenterY: (t1.clientY + t2.clientY) / 2,
          scale: 1,
          tx: 0,
          ty: 0,
          endedAt: 0,
        };
        pointerStateRef.current.active = false;
        setIsDragging(false);
        setDragOffsetPx(0);
        setIsPinching(true);
      }
    }
  }

  function handleContainerTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    if (pinchStateRef.current.active && e.touches.length === 2) {
      e.preventDefault();
      e.stopPropagation();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = getTouchDistance(t1, t2);
      const centerX = (t1.clientX + t2.clientX) / 2;
      const centerY = (t1.clientY + t2.clientY) / 2;
      const rawScale = dist / Math.max(10, pinchStateRef.current.initialDist);
      const scale = Math.max(1, Math.min(3.5, rawScale));
      const tx = scale > 1.01 ? (centerX - pinchStateRef.current.initialCenterX) * 0.95 : 0;
      const ty = scale > 1.01 ? (centerY - pinchStateRef.current.initialCenterY) * 0.95 : 0;
      pinchStateRef.current.scale = scale;
      pinchStateRef.current.tx = tx;
      pinchStateRef.current.ty = ty;
      applyZoomTransform(pinchStateRef.current.idx, scale, tx, ty, false);
      return;
    }
    if (!disableSwipe && items.length > 1) {
      e.stopPropagation();
    }
  }

  function handleContainerTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    if (pinchStateRef.current.active && e.touches.length < 2) {
      const idx = pinchStateRef.current.idx;
      pinchStateRef.current.active = false;
      pinchStateRef.current.endedAt = Date.now();
      resetPinchZoom(idx);
      e.stopPropagation();
      return;
    }
    if (!disableSwipe && items.length > 1) {
      e.stopPropagation();
    }
  }

  function handleContainerWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (!e.ctrlKey || isPreview) return;
    const activeItem = items[currentIdx];
    if (!activeItem || activeItem.type === 'video') return;
    e.preventDefault();
    const cur = pinchStateRef.current.idx === currentIdx ? pinchStateRef.current.scale : 1;
    const nextScale = Math.max(1, Math.min(3.5, cur - e.deltaY * 0.008));
    pinchStateRef.current.idx = currentIdx;
    pinchStateRef.current.scale = nextScale;
    pinchStateRef.current.tx = 0;
    pinchStateRef.current.ty = 0;
    applyZoomTransform(currentIdx, nextScale, 0, 0, false);
    if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current);
    if (nextScale <= 1.01) {
      setIsPinching(false);
    } else {
      setIsPinching(true);
      wheelResetTimerRef.current = window.setTimeout(() => {
        resetPinchZoom(currentIdx);
      }, 2400);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (disableSwipe || items.length <= 1 || pinchStateRef.current.active) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input')) return;

    pointerStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      axisLock: 'none',
      moved: false,
      lastDx: 0,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (pinchStateRef.current.active) return;
    const st = pointerStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    if (st.axisLock === 'vertical') return;

    if (st.axisLock === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        st.axisLock = 'vertical';
        st.active = false;
        setIsDragging(false);
        setDragOffsetPx(0);
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        st.axisLock = 'horizontal';
        st.moved = true;
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture rejection on synthetic events
        }
      } else {
        return;
      }
    }

    st.lastDx = dx;
    const atStart = currentIdx === 0 && dx > 0;
    const atEnd = currentIdx === items.length - 1 && dx < 0;
    const damped = atStart || atEnd ? dx * 0.28 : dx;
    setDragOffsetPx(damped);
  }

  function finishPointerDrag(e: React.PointerEvent<HTMLDivElement>) {
    const st = pointerStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;

    const wasHorizontal = st.axisLock === 'horizontal';
    const dx = st.lastDx;
    const elapsedMs = Math.max(16, performance.now() - st.startTime);
    const velocityPxPerMs = dx / elapsedMs;
    const width = containerRef.current?.clientWidth || 320;

    pointerStateRef.current.active = false;
    pointerStateRef.current.pointerId = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (wasHorizontal) {
      const distanceThreshold = width * 0.2;
      const velocityThreshold = 0.38;
      if (
        (dx < -distanceThreshold || velocityPxPerMs < -velocityThreshold) &&
        currentIdx < items.length - 1
      ) {
        commitIndex(currentIdx + 1);
      } else if (
        (dx > distanceThreshold || velocityPxPerMs > velocityThreshold) &&
        currentIdx > 0
      ) {
        commitIndex(currentIdx - 1);
      }
    }
  }

  function extractTapPoint(e: React.MouseEvent<HTMLDivElement>): { xPct: number; yPct: number } {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return { xPct: 50, yPct: 50 };
    const xPct = Math.max(12, Math.min(88, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(15, Math.min(85, ((e.clientY - rect.top) / rect.height) * 100));
    return { xPct, yPct };
  }

  function handleSlideClick(idx: number, e: React.MouseEvent<HTMLDivElement>) {
    if (pointerStateRef.current.moved) {
      pointerStateRef.current.moved = false;
      return;
    }
    // Ignore clicks synthesized immediately after a multi-touch pinch gesture
    if (pinchStateRef.current.active || Date.now() - pinchStateRef.current.endedAt < 250) {
      return;
    }
    const item = items[idx];
    if (!item || isPreview) return;

    const now = Date.now();
    const isDoubleTap = lastTapIdxRef.current === idx && now - lastTapAtRef.current < 320;

    if (item.type === 'video') {
      if (onVideoDoubleTap && isDoubleTap) {
        if (singleTapTimerRef.current) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapAtRef.current = 0;
        lastTapIdxRef.current = -1;
        onVideoDoubleTap(idx, item, extractTapPoint(e));
        return;
      }
      lastTapAtRef.current = now;
      lastTapIdxRef.current = idx;
      if (onVideoTap) {
        if (onVideoDoubleTap) {
          if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = window.setTimeout(() => {
            singleTapTimerRef.current = null;
            onVideoTap(idx, item);
          }, 260);
        } else {
          onVideoTap(idx, item);
        }
      }
      return;
    }

    // Anywhere-on-image double-tap like: no coordinate distance check between 1st and 2nd tap
    if (onImageDoubleTap && isDoubleTap) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapAtRef.current = 0;
      lastTapIdxRef.current = -1;
      onImageDoubleTap(idx, extractTapPoint(e));
      return;
    }

    lastTapAtRef.current = now;
    lastTapIdxRef.current = idx;
    if (onImageTap) {
      if (onImageDoubleTap) {
        if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = window.setTimeout(() => {
          singleTapTimerRef.current = null;
          onImageTap(idx);
        }, 280);
      } else {
        onImageTap(idx);
      }
    }
  }

  const stepPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (items.length <= 1) return;
    if (currentIdx === 0) {
      if (allowWrapChevrons) commitIndex(items.length - 1);
    } else {
      commitIndex(currentIdx - 1);
    }
  };

  const stepNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (items.length <= 1) return;
    if (currentIdx === items.length - 1) {
      if (allowWrapChevrons) commitIndex(0);
    } else {
      commitIndex(currentIdx + 1);
    }
  };

  const isolateHorizontalSwipe = !disableSwipe && items.length > 1;

  return (
    <div
      ref={containerRef}
      data-no-swipe={isolateHorizontalSwipe || isPinching ? 'true' : undefined}
      onTouchStart={handleContainerTouchStart}
      onTouchMove={handleContainerTouchMove}
      onTouchEnd={handleContainerTouchEnd}
      onTouchCancel={handleContainerTouchEnd}
      onWheel={handleContainerWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerDrag}
      onPointerCancel={finishPointerDrag}
      style={{
        touchAction: disableSwipe || isPinching ? 'none' : items.length > 1 ? 'pan-y' : 'auto',
        overflow: isPinching ? 'visible' : undefined,
      }}
      className={`relative ${isPinching ? 'z-30' : 'overflow-hidden'} select-none ${containerClassName}`}
    >
      <div
        className="flex w-full h-full will-change-transform"
        style={{
          transform: `translate3d(calc(${-currentIdx * 100}% + ${dragOffsetPx}px), 0, 0)`,
          transition: isDragging ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {items.map((item, idx) => {
          const isNear = Math.abs(idx - currentIdx) <= 2 || visitedSet.has(idx);
          const isVideo = item.type === 'video';
          return (
            <div
              key={`${item.url}_${idx}`}
              onClick={(e) => handleSlideClick(idx, e)}
              style={variant === 'post' && !isVideo ? slideStyle : undefined}
              className={`w-full shrink-0 flex items-center justify-center relative ${slideClassName} ${
                (isVideo && !isPreview && (onVideoTap || onVideoDoubleTap)) ||
                (!isVideo && !isPreview && (onImageTap || onImageDoubleTap))
                  ? 'cursor-pointer'
                  : ''
              }`}
            >
              {!isNear ? (
                <div className="w-full h-full min-h-[260px] bg-slate-100" aria-hidden="true" />
              ) : isVideo ? (
                <ShortVideoPlayer
                  src={resolveApiMediaUrl(item.url)}
                  poster={resolveVideoPosterUrl(item.url, item.thumbnailUrl) || undefined}
                  durationSeconds={item.durationSeconds}
                  autoPlayWhenVisible={autoPlayVideoWhenVisible && idx === currentIdx && !isPreview}
                  disableInternalClickToggle={Boolean(!isPreview && (onVideoTap || onVideoDoubleTap))}
                  className={
                    variant === 'post' ? 'aspect-[4/5] sm:aspect-video w-full' : 'w-full h-full'
                  }
                />
              ) : (
                <div
                  ref={(el) => {
                    slideZoomRefs.current[idx] = el;
                  }}
                  className="w-full h-full flex items-center justify-center relative"
                >
                  <AppImage
                    src={item.url}
                    alt={item.caption || `${title} (${idx + 1} of ${items.length})`}
                    variant={imageVariant}
                    loading={idx === currentIdx ? 'eager' : 'lazy'}
                    maxWidth={imageMaxWidth}
                    srcSetWidths={srcSetWidths}
                    showRetryButton={variant !== 'academy' || items.length === 1}
                    showSkeleton
                    draggable={false}
                    onLoadSuccess={onImageLoadSuccess ? (dims) => onImageLoadSuccess(idx, dims) : undefined}
                    className="w-full h-full flex items-center justify-center"
                    imgClassName={imageClassName}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showHeartBurst && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <span
            aria-hidden="true"
            style={
              heartBurstPoint
                ? {
                    position: 'absolute',
                    left: `${heartBurstPoint.xPct}%`,
                    top: `${heartBurstPoint.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }
                : {
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                  }
            }
          >
            <img
              src="/assets/aistudio/Glowing_Neon_Heart_Ripples_75bd8f71.png"
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              className="w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] object-contain select-none pointer-events-none ml-heart-burst drop-shadow-[0_4px_14px_rgba(255,45,85,0.4)]"
            />
          </span>
        </div>
      )}

      {items.length > 1 && showCounterBadge && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute ${counterBadgePositionClassName} z-10 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-xs text-white text-[11px] font-bold tabular-nums shadow-sm`}
        >
          {currentIdx + 1}/{items.length}
        </div>
      )}

      {items.length > 1 && (
        <>
          {(allowWrapChevrons || currentIdx > 0) && (
            <button
              type="button"
              aria-label="Previous media"
              onClick={stepPrev}
              className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 text-white items-center justify-center hover:bg-black/80 transition-opacity"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}
          {(allowWrapChevrons || currentIdx < items.length - 1) && (
            <button
              type="button"
              aria-label="Next media"
              onClick={stepNext}
              className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 text-white items-center justify-center hover:bg-black/80 transition-opacity"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {!dotsBelow && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs">
              {items.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    commitIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === currentIdx ? 'bg-[#EA580C] w-3.5' : 'bg-white/50 w-1.5 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

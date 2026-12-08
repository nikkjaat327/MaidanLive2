import type React from 'react';
import { useRef } from 'react';

interface SwipeOptions {
  enabled?: boolean;
  minDistancePx?: number;
  maxVerticalRatio?: number;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

function isInteractiveOrHorizontalScrollTarget(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el) {
    if (el.dataset.noSwipe === 'true' || el.dataset.appNav === 'true') return true;
    const role = el.getAttribute('role');
    if (role === 'tab' || role === 'tablist') return true;
    const tag = el.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      tag === 'VIDEO' ||
      tag === 'BUTTON'
    ) {
      return true;
    }
    const style = window.getComputedStyle(el);
    if (
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      el.scrollWidth > el.clientWidth + 6
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function useHorizontalSwipe({
  enabled = true,
  minDistancePx = 56,
  maxVerticalRatio = 0.7,
  onSwipeLeft,
  onSwipeRight,
}: SwipeOptions) {
  const startRef = useRef<{ x: number; y: number; time: number; blocked: boolean } | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    if (!enabled || e.touches.length !== 1) {
      startRef.current = null;
      return;
    }
    const touch = e.touches[0];
    startRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      blocked: isInteractiveOrHorizontalScrollTarget(e.target),
    };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = startRef.current;
    startRef.current = null;
    if (!enabled || !start || start.blocked || e.changedTouches.length !== 1) return;

    // Do not swipe pages while any fullscreen viewer or modal overlay is open
    const ds = document.documentElement.dataset;
    if (
      ds.huddleViewerOpen === 'true' ||
      ds.modalOverlayOpen === 'true' ||
      ds.fullscreenDrawerOpen === 'true' ||
      ds.layoutOverlayOpen === 'true'
    ) {
      return;
    }

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.time;

    if (elapsed > 700) return;
    if (Math.abs(dx) < minDistancePx) return;
    if (Math.abs(dy) > Math.abs(dx) * maxVerticalRatio) return;

    if (dx < 0) {
      onSwipeLeft?.();
    } else {
      onSwipeRight?.();
    }
  };

  return {
    onTouchStart,
    onTouchEnd,
  };
}

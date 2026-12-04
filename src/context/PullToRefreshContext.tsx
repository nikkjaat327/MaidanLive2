import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { getSocketClient } from '../services/socket/socketClient.ts';

type PullPhase = 'idle' | 'pulling' | 'ready' | 'refreshing';
type RefreshHandler = () => Promise<void> | void;

interface PullToRefreshContextValue {
  routeRefreshKey: number;
  isRefreshing: boolean;
  registerRefreshHandler: (handler: RefreshHandler) => () => void;
  triggerRefresh: () => Promise<void>;
}

const PullToRefreshContext = createContext<PullToRefreshContextValue | null>(null);

const PULL_THRESHOLD_PX = 68;
const MAX_PULL_PX = 108;
const MIN_SPINNER_DURATION_MS = 420;
const REFRESH_SAFETY_TIMEOUT_MS = 6000;

const EXCLUDED_TARGET_SELECTOR = [
  '[data-no-pull-refresh="true"]',
  '[role="dialog"]',
  '[aria-modal="true"]',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[role="slider"]',
  'iframe',
  'video',
  'canvas',
  '[data-draggable="true"]',
].join(', ');

function isExcludedRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/broadcast/overlay/view') ||
    pathname.startsWith('/camera-connect')
  );
}

function getDocumentScrollTop(): number {
  if (typeof window === 'undefined') return 0;
  return Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0
  );
}

function hasScrolledAncestor(target: HTMLElement | null): boolean {
  let node: HTMLElement | null = target;
  while (node && node !== document.body && node !== document.documentElement) {
    try {
      const style = window.getComputedStyle(node);
      const oy = style.overflowY;
      if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
        if (node.scrollTop > 2) {
          return true;
        }
      }
    } catch {
      // Ignore computed style issues on detached/SVG nodes
    }
    node = node.parentElement;
  }
  return false;
}

export function PullToRefreshProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [routeRefreshKey, setRouteRefreshKey] = useState(0);
  const [phase, setPhase] = useState<PullPhase>('idle');

  const handlersRef = useRef<Set<RefreshHandler>>(new Set());
  const isRefreshingRef = useRef(false);
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLDivElement | null>(null);
  const pullDistanceRef = useRef(0);
  const phaseRef = useRef<PullPhase>('idle');

  const updatePhase = useCallback((next: PullPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const applyIndicatorTransform = useCallback(
    (pullPx: number, animate: boolean, refreshingState = false) => {
      const el = indicatorRef.current;
      const iconEl = iconRef.current;
      if (!el) return;

      el.style.transition = animate
        ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease'
        : 'none';

      if (refreshingState) {
        el.style.opacity = '1';
        el.style.transform = 'translate3d(-50%, calc(env(safe-area-inset-top, 0px) + 18px), 0) scale(1)';
        if (iconEl) iconEl.style.transform = 'rotate(0deg)';
        return;
      }

      if (pullPx <= 0) {
        el.style.opacity = '0';
        el.style.transform = 'translate3d(-50%, -56px, 0) scale(0.75)';
        if (iconEl) iconEl.style.transform = 'rotate(0deg)';
        return;
      }

      const progress = Math.min(1, pullPx / PULL_THRESHOLD_PX);
      const translateY = Math.round(pullPx - 36);
      const scale = 0.78 + 0.22 * progress;
      el.style.opacity = String(Math.min(1, 0.25 + progress * 0.75));
      el.style.transform = `translate3d(-50%, ${translateY}px, 0) scale(${scale.toFixed(3)})`;
      if (iconEl) {
        iconEl.style.transform = `rotate(${Math.round(progress * 240)}deg)`;
      }
    },
    []
  );

  const registerRefreshHandler = useCallback((handler: RefreshHandler) => {
    handlersRef.current.add(handler);
    return () => {
      handlersRef.current.delete(handler);
    };
  }, []);

  const triggerRefresh = useCallback(async () => {
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    updatePhase('refreshing');
    applyIndicatorTransform(PULL_THRESHOLD_PX, true, true);

    try {
      const sock = getSocketClient();
      if (!sock.connected && (typeof navigator === 'undefined' || navigator.onLine)) {
        sock.connect();
      }
    } catch {
      // Ignore socket reconnect check failures
    }

    const start = Date.now();
    try {
      const activeHandlers = Array.from(handlersRef.current);
      if (activeHandlers.length > 0) {
        await Promise.race([
          Promise.allSettled(activeHandlers.map((fn) => Promise.resolve(fn()))),
          new Promise<void>((resolve) => window.setTimeout(resolve, REFRESH_SAFETY_TIMEOUT_MS)),
        ]);
      } else {
        setRouteRefreshKey((prev) => prev + 1);
      }
    } finally {
      const elapsed = Date.now() - start;
      if (elapsed < MIN_SPINNER_DURATION_MS) {
        await new Promise<void>((resolve) =>
          window.setTimeout(resolve, MIN_SPINNER_DURATION_MS - elapsed)
        );
      }
      isRefreshingRef.current = false;
      pullDistanceRef.current = 0;
      updatePhase('idle');
      applyIndicatorTransform(0, true, false);
    }
  }, [applyIndicatorTransform, updatePhase]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (isExcludedRoute(location.pathname)) {
      pullDistanceRef.current = 0;
      if (!isRefreshingRef.current) {
        updatePhase('idle');
        applyIndicatorTransform(0, false, false);
      }
      return;
    }

    let tracking = false;
    let engaged = false;
    let startX = 0;
    let startY = 0;
    let gestureStartScrollEl: HTMLElement | null = null;

    const resetGesture = (animate: boolean) => {
      tracking = false;
      engaged = false;
      gestureStartScrollEl = null;
      pullDistanceRef.current = 0;
      if (!isRefreshingRef.current) {
        updatePhase('idle');
        applyIndicatorTransform(0, animate, false);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isRefreshingRef.current || e.touches.length !== 1) return;
      if (
        document.fullscreenElement ||
        document.documentElement.getAttribute('data-broadcast-fullscreen') === 'true' ||
        document.documentElement.getAttribute('data-huddle-viewer-open') === 'true'
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && target.closest(EXCLUDED_TARGET_SELECTOR)) {
        return;
      }
      if (getDocumentScrollTop() > 2 || hasScrolledAncestor(target)) {
        return;
      }

      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      gestureStartScrollEl = target;
      tracking = true;
      engaged = false;
      pullDistanceRef.current = 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!tracking || isRefreshingRef.current) return;
      if (document.documentElement.getAttribute('data-huddle-viewer-open') === 'true') {
        resetGesture(false);
        return;
      }
      if (e.touches.length !== 1) {
        resetGesture(true);
        return;
      }
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!engaged) {
        if (dy < -6) {
          tracking = false;
          return;
        }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 0.9) {
          tracking = false;
          return;
        }
        if (getDocumentScrollTop() > 2 || hasScrolledAncestor(gestureStartScrollEl)) {
          tracking = false;
          return;
        }
        if (dy > 10 && dy > Math.abs(dx) * 1.15) {
          engaged = true;
        } else {
          return;
        }
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      const clampedPull = Math.max(0, Math.min(MAX_PULL_PX, (dy - 10) * 0.48));
      pullDistanceRef.current = clampedPull;
      const nextPhase: PullPhase = clampedPull >= PULL_THRESHOLD_PX ? 'ready' : 'pulling';
      if (phaseRef.current !== nextPhase) {
        updatePhase(nextPhase);
      }
      applyIndicatorTransform(clampedPull, false, false);
    };

    const handleTouchEnd = () => {
      if (!tracking) return;
      const wasEngaged = engaged;
      const finalPull = pullDistanceRef.current;
      tracking = false;
      engaged = false;
      gestureStartScrollEl = null;

      if (wasEngaged && finalPull >= PULL_THRESHOLD_PX) {
        void triggerRefresh();
      } else {
        pullDistanceRef.current = 0;
        if (!isRefreshingRef.current) {
          updatePhase('idle');
          applyIndicatorTransform(0, true, false);
        }
      }
    };

    const handleTouchCancel = () => {
      if (!tracking) return;
      resetGesture(true);
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    document.addEventListener('touchcancel', handleTouchCancel, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('touchcancel', handleTouchCancel);
    };
  }, [location.pathname, applyIndicatorTransform, triggerRefresh, updatePhase]);

  const contextValue = useMemo<PullToRefreshContextValue>(
    () => ({
      routeRefreshKey,
      isRefreshing: phase === 'refreshing',
      registerRefreshHandler,
      triggerRefresh,
    }),
    [routeRefreshKey, phase, registerRefreshHandler, triggerRefresh]
  );

  const excluded = isExcludedRoute(location.pathname);

  return (
    <PullToRefreshContext.Provider value={contextValue}>
      {children}
      {!excluded &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={indicatorRef}
            aria-hidden={phase === 'idle'}
            role={phase === 'refreshing' ? 'status' : undefined}
            aria-label={phase === 'refreshing' ? 'Refreshing screen' : undefined}
            style={{
              opacity: 0,
              transform: 'translate3d(-50%, -56px, 0) scale(0.75)',
            }}
            className={`fixed top-0 left-1/2 z-[110] pointer-events-none w-10 h-10 rounded-full flex items-center justify-center shadow-lg border transition-colors duration-150 ${
              phase === 'ready' || phase === 'refreshing'
                ? 'bg-[#EA580C] border-[#EA580C] text-white'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <div ref={iconRef} className={phase === 'refreshing' ? 'animate-spin' : ''}>
              <RefreshCw className="w-5 h-5" />
            </div>
          </div>,
          document.body
        )}
    </PullToRefreshContext.Provider>
  );
}

/**
 * Registers an async in-place refresh callback for the current screen when the user pulls to refresh.
 * Screens that do not register a custom handler automatically remount cleanly on pull-to-refresh.
 */
export function usePullToRefresh(handler: RefreshHandler): void {
  const ctx = useContext(PullToRefreshContext);
  const handlerRef = useRef<RefreshHandler>(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!ctx) return;
    return ctx.registerRefreshHandler(() => handlerRef.current());
  }, [ctx]);
}

export function usePullToRefreshRouteKey(): number {
  const ctx = useContext(PullToRefreshContext);
  return ctx?.routeRefreshKey ?? 0;
}

import { Suspense, lazy, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HomePage } from '../../pages/customer/HomePage.tsx';
import { UpdatesPage } from '../../pages/customer/UpdatesPage.tsx';
import { MessagesPage } from '../../pages/customer/MessagesPage.tsx';
import { ReelsPage } from '../../pages/customer/ReelsPage.tsx';
import { CustomerQuickNavBar, isHomeQuickNavPath } from './CustomerQuickNavBar.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { markInitialDefaultTabHandled } from '../../utils/defaultTab.ts';

const LazyLiveStreamsPage = lazy(() =>
  import('../../pages/customer/LiveStreamsPage.tsx').then((m) => ({ default: m.LiveStreamsPage })),
);
const LazyTournamentsPage = lazy(() =>
  import('../../pages/customer/TournamentsPage.tsx').then((m) => ({ default: m.TournamentsPage })),
);
const LazyTeamsPage = lazy(() =>
  import('../../pages/customer/TeamsPage.tsx').then((m) => ({ default: m.TeamsPage })),
);
const LazyPlayersPage = lazy(() =>
  import('../../pages/customer/PlayersPage.tsx').then((m) => ({ default: m.PlayersPage })),
);
const LazyAcademyDirectoryPage = lazy(() =>
  import('../../pages/customer/AcademyDirectoryPage.tsx').then((m) => ({
    default: m.AcademyDirectoryPage,
  })),
);
const LazyLeaderboardsPage = lazy(() =>
  import('../../pages/customer/LeaderboardsPage.tsx').then((m) => ({
    default: m.LeaderboardsPage,
  })),
);

function HomeSubPageFallback() {
  const { isDarkArena } = useCustomerTheme();
  const blockClass = isDarkArena ? 'bg-white/10' : 'bg-slate-200/80';
  const cardClass = isDarkArena ? 'bg-white/[0.06]' : 'bg-slate-200/70';

  return (
    <div
      className="w-full mx-auto px-3 sm:px-5 lg:px-8 pt-3 pb-24 space-y-4 animate-pulse"
      aria-busy="true"
      aria-label="Loading section"
    >
      <div className={`h-40 sm:h-52 w-full rounded-2xl ${blockClass}`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className={`h-36 rounded-2xl ${cardClass}`} />
        <div className={`h-36 rounded-2xl ${cardClass}`} />
        <div className={`hidden lg:block h-36 rounded-2xl ${cardClass}`} />
      </div>
    </div>
  );
}

function renderHomeSubPage(subPath: string) {
  switch (subPath) {
    case '/live':
      return <LazyLiveStreamsPage />;
    case '/tournaments':
      return <LazyTournamentsPage />;
    case '/teams':
      return <LazyTeamsPage />;
    case '/players':
      return <LazyPlayersPage />;
    case '/academies':
      return <LazyAcademyDirectoryPage />;
    case '/leaderboards':
      return <LazyLeaderboardsPage />;
    default:
      return <HomePage />;
  }
}

export type PrimaryPagerRoute = '/' | '/updates' | '/messages' | '/skills';

interface TabDefinition {
  route: PrimaryPagerRoute;
  /** 0-indexed column in the 5-slot mobile bottom navigation bar (slot 2 is the + Create button) */
  bottomNavSlot: number;
  id: 'home' | 'updates' | 'messages' | 'skills';
  internalScroll: boolean;
}

const ALL_TABS: readonly TabDefinition[] = [
  { route: '/', bottomNavSlot: 0, id: 'home', internalScroll: false },
  { route: '/updates', bottomNavSlot: 1, id: 'updates', internalScroll: false },
  { route: '/messages', bottomNavSlot: 3, id: 'messages', internalScroll: true },
  { route: '/skills', bottomNavSlot: 4, id: 'skills', internalScroll: true },
];

const GUEST_TABS: readonly TabDefinition[] = [
  { route: '/', bottomNavSlot: 0, id: 'home', internalScroll: false },
  { route: '/updates', bottomNavSlot: 1, id: 'updates', internalScroll: false },
  { route: '/skills', bottomNavSlot: 4, id: 'skills', internalScroll: true },
];

export function isPrimaryPagerLocation(
  pathname: string,
  search: string,
  hasCustomerUser: boolean,
): boolean {
  if (isHomeQuickNavPath(pathname) || pathname === '/updates') return true;
  if (pathname === '/messages') return hasCustomerUser;
  if (pathname === '/skills') {
    const params = new URLSearchParams(search);
    return !params.get('postId') && !params.get('videoUrl');
  }
  return false;
}

export function getBottomNavSlotForPath(pathname: string): number | null {
  if (isHomeQuickNavPath(pathname)) return 0;
  if (pathname === '/updates' || pathname.startsWith('/updates/')) return 1;
  if (pathname.startsWith('/messages')) return 3;
  if (
    pathname === '/skills' ||
    pathname.startsWith('/skills/') ||
    pathname === '/reels' ||
    pathname.startsWith('/reels/')
  ) {
    return 4;
  }
  return null;
}

interface TouchSample {
  x: number;
  t: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isOverlayBlockingSwipe(): boolean {
  if (typeof document === 'undefined') return false;
  const ds = document.documentElement.dataset;
  return (
    ds.huddleViewerOpen === 'true' ||
    ds.modalOverlayOpen === 'true' ||
    ds.fullscreenDrawerOpen === 'true' ||
    ds.layoutOverlayOpen === 'true' ||
    ds.broadcastFullscreen === 'true' ||
    Boolean(document.fullscreenElement)
  );
}

function isHardBlockedSwipeTarget(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el) {
    if (el.dataset.noSwipe === 'true' || el.dataset.appNav === 'true') return true;
    const role = el.getAttribute('role');
    if (role === 'tab' || role === 'tablist' || role === 'slider') return true;
    const tag = el.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      el.isContentEditable
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function findScrollableXAncestor(
  target: EventTarget | null,
  boundary: HTMLElement | null,
): HTMLElement | null {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== boundary) {
    try {
      const style = window.getComputedStyle(el);
      if (
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        el.scrollWidth > el.clientWidth + 6
      ) {
        return el;
      }
    } catch {
      // Ignore computed style issues on exotic nodes
    }
    el = el.parentElement;
  }
  return null;
}

function canScrollHorizontallyInDirection(el: HTMLElement, dx: number): boolean {
  if (dx < 0) {
    return el.scrollLeft < el.scrollWidth - el.clientWidth - 2;
  }
  if (dx > 0) {
    return el.scrollLeft > 2;
  }
  return false;
}

const SNAP_DURATION_MS = 260;
const SNAP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const AXIS_LOCK_PX = 8;
const EDGE_GUARD_PX = 18;
const RUBBER_BAND_FACTOR = 0.24;

interface BottomTabSwipePagerProps {
  visible: boolean;
  activePath: string;
  activeHomeSubPath: string;
  hasCustomerUser: boolean;
  swipeEnabled: boolean;
  routeRefreshKey: number;
  bottomIndicatorRef: React.RefObject<HTMLSpanElement | null>;
  onNavigateTab: (route: PrimaryPagerRoute) => void;
  onPrefetchRoute: (path: string) => void;
}

export const BottomTabSwipePager = memo(function BottomTabSwipePager({
  visible,
  activePath,
  activeHomeSubPath,
  hasCustomerUser,
  swipeEnabled,
  routeRefreshKey,
  bottomIndicatorRef,
  onNavigateTab,
  onPrefetchRoute,
}: BottomTabSwipePagerProps) {
  const tabs = useMemo(
    () => (hasCustomerUser ? ALL_TABS : GUEST_TABS),
    [hasCustomerUser],
  );

  const normalizedRoute: PrimaryPagerRoute = isHomeQuickNavPath(activePath)
    ? '/'
    : (activePath as PrimaryPagerRoute);

  const activeIndex = useMemo(() => {
    const idx = tabs.findIndex((t) => t.route === normalizedRoute);
    return idx >= 0 ? idx : 0;
  }, [tabs, normalizedRoute]);

  const homePaneRef = useRef<HTMLDivElement | null>(null);
  const lastScrolledSubPathRef = useRef<string>(activeHomeSubPath);

  useEffect(() => {
    if (lastScrolledSubPathRef.current === activeHomeSubPath) return;
    lastScrolledSubPathRef.current = activeHomeSubPath;
    if (homePaneRef.current) {
      homePaneRef.current.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [activeHomeSubPath]);

  // Keep the active pane mounted immediately; warm adjacent/remaining panes right after first paint
  const [mountedIds, setMountedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    const current = tabs[activeIndex]?.id;
    if (current) initial.add(current);
    return initial;
  });

  const mountAllTabs = useCallback(() => {
    setMountedIds((prev) => {
      if (tabs.every((t) => prev.has(t.id))) return prev;
      const next = new Set(prev);
      for (const t of tabs) next.add(t.id);
      return next;
    });
  }, [tabs]);

  useEffect(() => {
    const currentId = tabs[activeIndex]?.id;
    if (currentId && !mountedIds.has(currentId)) {
      setMountedIds((prev) => {
        const next = new Set(prev);
        next.add(currentId);
        return next;
      });
    }
  }, [activeIndex, tabs, mountedIds]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      const timer = window.setTimeout(() => {
        if (!cancelled) mountAllTabs();
      }, 90);
      cleanupTimer = timer;
    });
    let cleanupTimer: number | null = null;
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (cleanupTimer !== null) window.clearTimeout(cleanupTimer);
    };
  }, [visible, mountAllTabs]);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const tabsRef = useRef(tabs);
  const visibleRef = useRef(visible);
  const swipeEnabledRef = useRef(swipeEnabled);
  const onNavigateTabRef = useRef(onNavigateTab);
  const snapTimerRef = useRef<number | null>(null);
  const gestureActiveRef = useRef(false);
  const pendingTargetIdxRef = useRef<number | null>(null);

  activeIndexRef.current = activeIndex;
  tabsRef.current = tabs;
  visibleRef.current = visible;
  swipeEnabledRef.current = swipeEnabled;
  onNavigateTabRef.current = onNavigateTab;

  const updateIndicatorForFloatIndex = useCallback(
    (floatIdx: number, animate: boolean) => {
      const indicator = bottomIndicatorRef.current;
      if (!indicator) return;
      const list = tabsRef.current;
      const maxIdx = Math.max(0, list.length - 1);
      const clamped = Math.max(0, Math.min(maxIdx, floatIdx));
      const lowIdx = Math.floor(clamped);
      const highIdx = Math.min(maxIdx, lowIdx + 1);
      const frac = clamped - lowIdx;
      const slot =
        list[lowIdx].bottomNavSlot +
        (list[highIdx].bottomNavSlot - list[lowIdx].bottomNavSlot) * frac;

      indicator.style.transition =
        animate && !prefersReducedMotion()
          ? `transform ${SNAP_DURATION_MS}ms ${SNAP_EASING}`
          : 'none';
      indicator.style.transform = `translate3d(${slot * 100}%, 0, 0)`;
    },
    [bottomIndicatorRef],
  );

  const applyTrackTransformPx = useCallback(
    (translateXPx: number, animate: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      track.style.transition =
        animate && !prefersReducedMotion()
          ? `transform ${SNAP_DURATION_MS}ms ${SNAP_EASING}`
          : 'none';
      track.style.transform = `translate3d(${translateXPx}px, 0, 0)`;
    },
    [],
  );

  // Sync track & bottom indicator when activeIndex changes via tap/navigation (not mid-drag)
  useEffect(() => {
    if (!visible) return;
    if (gestureActiveRef.current) return;

    const width = viewportRef.current?.clientWidth || window.innerWidth;
    const isSamePendingTarget = pendingTargetIdxRef.current === activeIndex;
    pendingTargetIdxRef.current = null;

    if (!isSamePendingTarget) {
      applyTrackTransformPx(-activeIndex * width, true);
      updateIndicatorForFloatIndex(activeIndex, true);
    }
  }, [activeIndex, visible, applyTrackTransformPx, updateIndicatorForFloatIndex]);

  // Keep pixel alignment crisp on window resize / orientation change
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSize = () => {
      if (!visibleRef.current || gestureActiveRef.current) return;
      const width = viewportRef.current?.clientWidth || window.innerWidth;
      applyTrackTransformPx(-activeIndexRef.current * width, false);
      updateIndicatorForFloatIndex(activeIndexRef.current, false);
    };
    syncSize();
    const ro =
      typeof ResizeObserver !== 'undefined' && viewportRef.current
        ? new ResizeObserver(syncSize)
        : null;
    if (ro && viewportRef.current) ro.observe(viewportRef.current);
    window.addEventListener('resize', syncSize);
    window.addEventListener('orientationchange', syncSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('orientationchange', syncSize);
    };
  }, [visible, applyTrackTransformPx, updateIndicatorForFloatIndex]);

  // Clean up snap timer on unmount
  useEffect(() => {
    return () => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
    };
  }, []);

  // Native 120fps direct-DOM touch gesture engine (zero React re-renders during drag)
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    let tracking = false;
    let axis: 'pending' | 'horizontal' | 'vertical' = 'pending';
    let startX = 0;
    let startY = 0;
    let lockStartX = 0;
    let appliedDx = 0;
    let startIdx = 0;
    let viewportWidth = 1;
    let scrollXEl: HTMLElement | null = null;
    let samples: TouchSample[] = [];
    let rafId: number | null = null;
    let pendingDx = 0;

    const flushFrame = () => {
      rafId = null;
      const baseX = -startIdx * viewportWidth;
      applyTrackTransformPx(baseX + pendingDx, false);
      updateIndicatorForFloatIndex(startIdx - pendingDx / viewportWidth, false);
    };

    const scheduleFrame = (dx: number) => {
      pendingDx = dx;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushFrame);
      }
    };

    const clearPendingRaf = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!visibleRef.current || !swipeEnabledRef.current) return;
      if (e.touches.length !== 1) return;
      if (isOverlayBlockingSwipe()) return;

      const touch = e.touches[0];
      const vw = viewport.clientWidth || window.innerWidth;
      if (touch.clientX < EDGE_GUARD_PX || touch.clientX > vw - EDGE_GUARD_PX) {
        return;
      }
      if (isHardBlockedSwipeTarget(e.target)) return;

      // Ensure neighboring panes are mounted as soon as the user touches the screen
      mountAllTabs();

      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
      }

      tracking = true;
      axis = 'pending';
      startX = touch.clientX;
      startY = touch.clientY;
      lockStartX = touch.clientX;
      appliedDx = 0;
      startIdx = activeIndexRef.current;
      viewportWidth = vw;
      scrollXEl = findScrollableXAncestor(e.target, viewport);
      samples = [{ x: touch.clientX, t: performance.now() }];
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!tracking) return;
      if (e.touches.length !== 1 || isOverlayBlockingSwipe()) {
        onTouchEnd();
        return;
      }

      const touch = e.touches[0];
      const rawDx = touch.clientX - startX;
      const rawDy = touch.clientY - startY;

      if (axis === 'pending') {
        const isSkillsTab = tabsRef.current[startIdx]?.id === 'skills';
        const minLockPx = isSkillsTab ? 18 : AXIS_LOCK_PX;
        if (Math.abs(rawDx) < minLockPx && Math.abs(rawDy) < AXIS_LOCK_PX) {
          return;
        }
        // On the vertical Reels/Skills feed, bias strongly toward vertical scroll so swiping videos never hijacks tab switching
        const horizontalBias = isSkillsTab ? 2.1 : 1.05;
        if (
          Math.abs(rawDy) > (isSkillsTab ? Math.abs(rawDx) / horizontalBias : Math.abs(rawDx) * horizontalBias)
        ) {
          axis = 'vertical';
          tracking = false;
          return;
        }
        // Let nested horizontal scroll strips scroll smoothly when they have remaining room in this direction
        if (scrollXEl && canScrollHorizontallyInDirection(scrollXEl, rawDx)) {
          axis = 'vertical';
          tracking = false;
          return;
        }
        axis = 'horizontal';
        lockStartX = touch.clientX;
        gestureActiveRef.current = true;
        if (trackRef.current) {
          trackRef.current.style.willChange = 'transform';
        }
      }

      if (axis !== 'horizontal') return;

      if (e.cancelable) {
        e.preventDefault();
      }

      const now = performance.now();
      samples.push({ x: touch.clientX, t: now });
      while (samples.length > 2 && now - samples[0].t > 120) {
        samples.shift();
      }

      let dx = touch.clientX - lockStartX;
      const maxIdx = Math.max(0, tabsRef.current.length - 1);

      // Gentle rubber-band resistance at first & last tabs
      if ((startIdx === 0 && dx > 0) || (startIdx === maxIdx && dx < 0)) {
        dx *= RUBBER_BAND_FACTOR;
      } else {
        dx = Math.max(-viewportWidth, Math.min(viewportWidth, dx));
      }

      appliedDx = dx;
      scheduleFrame(dx);
    };

    const onTouchEnd = () => {
      if (!tracking) return;
      const wasHorizontal = axis === 'horizontal';
      tracking = false;
      axis = 'pending';
      scrollXEl = null;

      if (!wasHorizontal) return;

      clearPendingRaf();
      gestureActiveRef.current = false;

      const list = tabsRef.current;
      const maxIdx = Math.max(0, list.length - 1);

      let vx = 0;
      if (samples.length >= 2) {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = last.t - first.t;
        if (dt > 0) vx = (last.x - first.x) / dt;
      }
      samples = [];

      let targetIdx = startIdx;
      const distThreshold = viewportWidth * 0.22;
      const velocityThreshold = 0.35;

      if (appliedDx < -distThreshold || (vx < -velocityThreshold && appliedDx < -20)) {
        targetIdx = Math.min(maxIdx, startIdx + 1);
      } else if (appliedDx > distThreshold || (vx > velocityThreshold && appliedDx > 20)) {
        targetIdx = Math.max(0, startIdx - 1);
      }

      applyTrackTransformPx(-targetIdx * viewportWidth, true);
      updateIndicatorForFloatIndex(targetIdx, true);

      if (targetIdx !== startIdx) {
        markInitialDefaultTabHandled();
        pendingTargetIdxRef.current = targetIdx;
        const targetRoute = list[targetIdx].route;
        onNavigateTabRef.current(targetRoute);
      }

      snapTimerRef.current = window.setTimeout(() => {
        snapTimerRef.current = null;
        if (trackRef.current) {
          trackRef.current.style.transition = 'none';
        }
      }, SNAP_DURATION_MS + 40);
    };

    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: false });
    viewport.addEventListener('touchend', onTouchEnd, { passive: true });
    viewport.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      clearPendingRaf();
      viewport.removeEventListener('touchstart', onTouchStart);
      viewport.removeEventListener('touchmove', onTouchMove);
      viewport.removeEventListener('touchend', onTouchEnd);
      viewport.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [applyTrackTransformPx, updateIndicatorForFloatIndex, mountAllTabs]);

  return (
    <div
      ref={viewportRef}
      aria-hidden={!visible}
      className={
        visible
          ? 'relative w-full h-full flex-1 min-h-0 overflow-hidden touch-pan-y select-none sm:select-auto'
          : 'hidden'
      }
    >
      <div
        ref={trackRef}
        style={{
          transform: `translate3d(${-activeIndex * 100}%, 0, 0)`,
          willChange: 'transform',
        }}
        className="flex w-full h-full"
      >
        {tabs.map((tab, idx) => {
          const isMounted = mountedIds.has(tab.id);
          const isPaneActive = visible && idx === activeIndex;

          return (
            <div
              key={`${tab.id}:${routeRefreshKey}`}
              ref={tab.id === 'home' ? homePaneRef : undefined}
              data-pager-pane={tab.id}
              aria-hidden={!isPaneActive}
              className={
                tab.internalScroll
                  ? 'w-full min-w-full h-full shrink-0 overflow-hidden flex flex-col'
                  : 'w-full min-w-full h-full shrink-0 overflow-y-auto overflow-x-hidden overscroll-y-contain'
              }
            >
              {isMounted ? (
                tab.id === 'home' ? (
                  <>
                    <CustomerQuickNavBar
                      onPrefetchRoute={onPrefetchRoute}
                      forceShow
                      activePathOverride={activeHomeSubPath}
                    />
                    <Suspense fallback={<HomeSubPageFallback />}>
                      {renderHomeSubPage(activeHomeSubPath)}
                    </Suspense>
                  </>
                ) : tab.id === 'updates' ? (
                  <UpdatesPage />
                ) : tab.id === 'messages' ? (
                  <MessagesPage />
                ) : (
                  <ReelsPage isTabActive={isPaneActive} />
                )
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
});

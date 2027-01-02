import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Compass,
  Home,
  MessageCircle,
  PlaySquare,
  Plus,
  Radio,
  RefreshCw,
  Search,
  User,
  Wifi,
  X,
} from 'lucide-react';
import { markInitialDefaultTabHandled } from '../../utils/defaultTab.ts';
import { buildLoginUrlWithReturn, saveLastCustomerRoute } from '../../utils/authReturn.ts';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { usePullToRefreshRouteKey } from '../../context/PullToRefreshContext.tsx';
import {
  BottomTabSwipePager,
  getBottomNavSlotForPath,
  isPrimaryPagerLocation,
  type PrimaryPagerRoute,
} from './BottomTabSwipePager.tsx';
import { retainFeedRoom, getSocketClient } from '../../services/socket/socketClient.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useUnreadDmCountQuery } from '../../hooks/queries/useCommunityQueries.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
} from '../../utils/playerIdGate.ts';
import { prefetchRouteChunks, scheduleIdleRoutePrefetch } from '../../utils/routePrefetch.ts';
import { PWAInstallButton } from '../common/PWAInstallButton.tsx';
import { NearMeControl } from '../common/NearMeControl.tsx';
import { OfflineIndicator } from '../common/OfflineIndicator.tsx';
import { ServerWakeupBanner } from '../common/ServerWakeupBanner.tsx';
import { MatchStartAlertManager } from '../common/MatchStartAlertManager.tsx';
import { LiveNotificationToast } from '../common/LiveNotificationToast.tsx';
import { FirstVisitSetupModal } from '../common/FirstVisitSetupModal.tsx';
import { BrandLogo } from '../common/BrandLogo.tsx';
import { AppImage } from '../common/AppImage.tsx';
import {
  CreateActionSheet,
  type CreateSheetAction,
} from '../community/CreateActionSheet.tsx';
import { CustomerQuickNavBar, isHomeQuickNavPath } from './CustomerQuickNavBar.tsx';

const LazyGlobalSearchModal = lazy(() =>
  import('../common/GlobalSearchModal.tsx').then((m) => ({ default: m.GlobalSearchModal }))
);
const LazyCreatePostModal = lazy(() =>
  import('../community/CreatePostModal.tsx').then((m) => ({ default: m.CreatePostModal }))
);
const LazyCreateHuddleModal = lazy(() =>
  import('../community/CreateHuddleModal.tsx').then((m) => ({ default: m.CreateHuddleModal }))
);
const LazyCreateReelModal = lazy(() =>
  import('../community/CreateReelModal.tsx').then((m) => ({ default: m.CreateReelModal }))
);

export function CustomerLayout() {
  const {
    customerUser,
    unreadNotifications,
    hasUnseenUpdates,
    clearUnseenUpdates,
  } = useAuth();
  const { t } = useLanguage();
  const { theme } = useCustomerTheme();
  const { lowDataMode } = useLowDataMode();
  const location = useLocation();
  const navigate = useNavigate();
  const isDarkArena = theme === 'dark';
  const isUpdatesRoute =
    location.pathname === '/updates' || location.pathname.startsWith('/updates/');
  const isReelsRoute =
    location.pathname === '/skills' ||
    location.pathname.startsWith('/skills/') ||
    location.pathname === '/reels' ||
    location.pathname.startsWith('/reels/');
  const isMessagesRoute = location.pathname.startsWith('/messages');
  const isFullscreenCanvasRoute = isMessagesRoute || isReelsRoute;
  const isMessageThreadRoute = /^\/messages\/[^/]+/.test(location.pathname);
  const isPrimaryPagerActive = isPrimaryPagerLocation(
    location.pathname,
    location.search,
    Boolean(customerUser),
  );
  const isHomeTabActive = isHomeQuickNavPath(location.pathname);
  const lastHomeRouteRef = useRef<{ pathname: string; search: string }>(
    isHomeTabActive
      ? { pathname: location.pathname, search: location.search }
      : { pathname: '/', search: '' },
  );
  if (isHomeTabActive) {
    lastHomeRouteRef.current = {
      pathname: location.pathname,
      search: location.search,
    };
  }
  const activeHomeSubPath = lastHomeRouteRef.current.pathname;
  const lastHomeHref = `${lastHomeRouteRef.current.pathname}${lastHomeRouteRef.current.search}`;
  const activeBottomSlot = getBottomNavSlotForPath(location.pathname);
  const bottomIndicatorRef = useRef<HTMLSpanElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [composerChooserOpen, setComposerChooserOpen] = useState(false);
  const [globalCreatePostOpen, setGlobalCreatePostOpen] = useState(false);
  const [postInitialFocus, setPostInitialFocus] = useState<'default' | 'photo'>('default');
  const [globalCreateHuddleOpen, setGlobalCreateHuddleOpen] = useState(false);
  const [huddleInitialMode, setHuddleInitialMode] = useState<'pick' | 'text'>('pick');
  const [globalCreateReelOpen, setGlobalCreateReelOpen] = useState(false);
  const [reelComposerMode, setReelComposerMode] = useState<'video' | 'drill'>('video');
  const [uploadToast, setUploadToast] = useState<{
    message: string;
    to: string;
    actionLabel: string;
  } | null>(null);
  const uploadToastTimerRef = useRef<number | null>(null);
  const [swWaiting, setSwWaiting] = useState<ServiceWorker | null>(null);
  const [messagesViewportHeight, setMessagesViewportHeight] = useState<number | null>(null);
  const [showDesktopNav, setShowDesktopNav] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const showDesktopNavRef = useRef<boolean>(showDesktopNav);
  showDesktopNavRef.current = showDesktopNav;
  const headerRowRef = useRef<HTMLDivElement | null>(null);
  const brandZoneRef = useRef<HTMLDivElement | null>(null);
  const actionsZoneRef = useRef<HTMLDivElement | null>(null);
  const navMeasureRef = useRef<HTMLDivElement | null>(null);
  const queryClient = useQueryClient();
  const { customerScope, scope, isCustomer } = useViewerScope();
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const playerSummary = playerSummaryQuery.data ?? null;
  const prefetchRoute = useCallback(
    (path: string) => {
      prefetchRouteChunks(path, { isCustomer, customerScope, scope });
    },
    [isCustomer, customerScope, scope]
  );

  useEffect(() => {
    return scheduleIdleRoutePrefetch({ isCustomer, customerScope, scope });
  }, [isCustomer, customerScope, scope]);

  useEffect(() => {
    if (!composerChooserOpen) return;
    const timer = window.setTimeout(() => {
      void import('../community/CreatePostModal.tsx');
      void import('../community/CreateHuddleModal.tsx');
      void import('../community/CreateReelModal.tsx');
      prefetchRoute('/tournaments');
      prefetchRoute('/teams');
      prefetchRoute('/academies/register');
    }, 300);
    return () => window.clearTimeout(timer);
  }, [composerChooserOpen, prefetchRoute]);
  const unreadDmQuery = useUnreadDmCountQuery(Boolean(customerUser));
  const unreadDmCount = customerUser ? unreadDmQuery.data ?? 0 : 0;
  const routeRefreshKey = usePullToRefreshRouteKey();

  useEffect(() => {
    if (isUpdatesRoute) {
      clearUnseenUpdates();
    }
  }, [isUpdatesRoute, clearUnseenUpdates]);

  useEffect(() => {
    saveLastCustomerRoute(`${location.pathname}${location.search}${location.hash}`);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    return retainFeedRoom();
  }, []);

  useEffect(() => {
    if (!customerUser) {
      return;
    }
    const socket = getSocketClient();
    const refreshDmCount = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.unreadDmCount(customerScope) });
    };
    const onUnreadUpdate = (payload: {
      userId?: string;
      unreadCount?: number;
      unreadUsersCount?: number;
    }) => {
      if (payload?.userId && payload.userId !== customerUser.id) return;
      const nextCount = Number(payload?.unreadUsersCount ?? payload?.unreadCount ?? 0);
      queryClient.setQueryData(queryKeys.unreadDmCount(customerScope), nextCount);
    };
    socket.on('dm:unread-update', onUnreadUpdate);
    socket.on('dm:message', refreshDmCount);
    socket.on('dm:seen', refreshDmCount);
    socket.on('dm:group-invite', refreshDmCount);
    socket.on('dm:group-removed', refreshDmCount);
    const onChanged = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerSummary(customerScope) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myAcademySummary(customerScope) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.unreadDmCount(customerScope) });
    };
    window.addEventListener('maidanlive:profile-summary-changed', onChanged);
    return () => {
      socket.off('dm:unread-update', onUnreadUpdate);
      socket.off('dm:message', refreshDmCount);
      socket.off('dm:seen', refreshDmCount);
      socket.off('dm:group-invite', refreshDmCount);
      socket.off('dm:group-removed', refreshDmCount);
      window.removeEventListener('maidanlive:profile-summary-changed', onChanged);
    };
  }, [customerUser?.id, customerScope, queryClient]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.customerTheme = theme;
    return () => {
      delete document.documentElement.dataset.customerTheme;
    };
  }, [theme]);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target as HTMLElement | null)?.isContentEditable
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    let cancelled = false;

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg || cancelled) return;
      if (reg.waiting) {
        setSwWaiting(reg.waiting);
      }
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller && !cancelled) {
            setSwWaiting(reg.waiting || installing);
          }
        });
      });
    });

    const onControllerChange = () => {
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  function handleApplySwUpdate() {
    if (!swWaiting) return;
    swWaiting.postMessage({ type: 'SKIP_WAITING' });
    setSwWaiting(null);
  }

  useEffect(() => {
    if (!isMessagesRoute || typeof window === 'undefined') {
      setMessagesViewportHeight(null);
      return;
    }
    const syncViewportHeight = () => {
      const vv = window.visualViewport;
      const nextHeight = vv?.height ? Math.round(vv.height) : window.innerHeight;
      setMessagesViewportHeight(nextHeight > 0 ? nextHeight : null);
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };
    syncViewportHeight();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewportHeight);
    vv?.addEventListener('scroll', syncViewportHeight);
    window.addEventListener('resize', syncViewportHeight);
    return () => {
      vv?.removeEventListener('resize', syncViewportHeight);
      vv?.removeEventListener('scroll', syncViewportHeight);
      window.removeEventListener('resize', syncViewportHeight);
    };
  }, [isMessagesRoute]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const anyOverlay =
      composerChooserOpen ||
      globalCreatePostOpen ||
      globalCreateHuddleOpen ||
      globalCreateReelOpen ||
      searchOpen;
    if (anyOverlay) {
      document.documentElement.dataset.layoutOverlayOpen = 'true';
    } else {
      delete document.documentElement.dataset.layoutOverlayOpen;
    }
    return () => {
      delete document.documentElement.dataset.layoutOverlayOpen;
    };
  }, [
    composerChooserOpen,
    globalCreatePostOpen,
    globalCreateHuddleOpen,
    globalCreateReelOpen,
    searchOpen,
  ]);

  useEffect(() => {
    const handleCloseOverlay = () => {
      if (globalCreateReelOpen) {
        setGlobalCreateReelOpen(false);
      } else if (globalCreatePostOpen) {
        setGlobalCreatePostOpen(false);
      } else if (globalCreateHuddleOpen) {
        setGlobalCreateHuddleOpen(false);
      } else if (composerChooserOpen) {
        setComposerChooserOpen(false);
      } else if (searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('maidanlive:close-layout-overlay', handleCloseOverlay);
    return () => window.removeEventListener('maidanlive:close-layout-overlay', handleCloseOverlay);
  }, [
    composerChooserOpen,
    globalCreatePostOpen,
    globalCreateHuddleOpen,
    globalCreateReelOpen,
    searchOpen,
  ]);

  useEffect(() => {
    const handleOpenReelComposer = () => {
      if (!customerUser) {
        navigate('/login?next=/skills');
        return;
      }
      setReelComposerMode('video');
      setGlobalCreateReelOpen(true);
    };
    window.addEventListener('maidanlive:open-reel-composer', handleOpenReelComposer);
    return () =>
      window.removeEventListener('maidanlive:open-reel-composer', handleOpenReelComposer);
  }, [customerUser, navigate]);

  useEffect(() => {
    return () => {
      if (uploadToastTimerRef.current) {
        window.clearTimeout(uploadToastTimerRef.current);
      }
    };
  }, []);

  const showUploadSuccessToast = useCallback(
    (message: string, to: string, actionLabel = 'View') => {
      setUploadToast({ message, to, actionLabel });
      if (uploadToastTimerRef.current) {
        window.clearTimeout(uploadToastTimerRef.current);
      }
      uploadToastTimerRef.current = window.setTimeout(() => {
        setUploadToast(null);
      }, 5200);
    },
    []
  );

  const anyLayoutOverlayOpen = Boolean(
    composerChooserOpen ||
      globalCreatePostOpen ||
      globalCreateHuddleOpen ||
      globalCreateReelOpen ||
      searchOpen
  );

  const handleNavigatePagerTab = useCallback(
    (route: PrimaryPagerRoute) => {
      markInitialDefaultTabHandled();
      if (route === '/') {
        const last = lastHomeRouteRef.current;
        navigate(`${last.pathname}${last.search}`);
        return;
      }
      navigate(route);
    },
    [navigate],
  );

  const scrollActivePagerPaneToTop = useCallback((paneId: 'home' | 'updates') => {
    const el = document.querySelector<HTMLElement>(`[data-pager-pane="${paneId}"]`);
    if (el) {
      el.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  function handleSelectCreateAction(action: CreateSheetAction) {
    setComposerChooserOpen(false);
    if (!customerUser) {
      if (action === 'upload_video' || action === 'add_skill_drill' || action === 'quick_reel') {
        navigate('/login?next=/skills');
      } else if (action === 'create_tournament') {
        navigate('/login?next=/tournaments?apply=1');
      } else if (action === 'create_team') {
        navigate('/login?next=/teams?create=1');
      } else if (action === 'add_academy') {
        navigate('/login?next=/academies/register');
      } else {
        navigate('/login?next=/updates');
      }
      return;
    }

    switch (action) {
      case 'upload_video':
      case 'quick_reel':
        setReelComposerMode('video');
        setGlobalCreateReelOpen(true);
        return;
      case 'add_skill_drill':
        setReelComposerMode('drill');
        setGlobalCreateReelOpen(true);
        return;
      case 'create_post':
        setPostInitialFocus('default');
        setGlobalCreatePostOpen(true);
        return;
      case 'quick_photo':
        setPostInitialFocus('photo');
        setGlobalCreatePostOpen(true);
        return;
      case 'quick_story':
        setHuddleInitialMode('pick');
        setGlobalCreateHuddleOpen(true);
        return;
      case 'quick_text':
        setHuddleInitialMode('text');
        setGlobalCreateHuddleOpen(true);
        return;
      case 'create_tournament':
        if (!playerSummaryQuery.isPending && !hasCompletedPlayerId(playerSummary)) {
          navigate(buildPlayerRegistrationRedirectPath('/tournaments?apply=1', 'tournament-create'));
          return;
        }
        navigate('/tournaments?apply=1');
        return;
      case 'create_team':
        if (!playerSummaryQuery.isPending && !hasCompletedPlayerId(playerSummary)) {
          navigate(buildPlayerRegistrationRedirectPath('/teams?create=1', 'team-create'));
          return;
        }
        navigate('/teams?create=1');
        return;
      case 'add_academy':
        navigate('/academies/register');
        return;
    }
  }

  const desktopLinks = [
    { to: '/', route: '/', label: t('nav.home') },
    { to: '/updates', route: '/updates', label: t('nav.updates') },
    { to: '/skills', route: '/skills', label: t('nav.skills', 'Skills') },
    {
      to: customerUser ? '/messages' : '/login?next=/messages',
      route: '/messages',
      label: t('nav.messages'),
    },
    {
      to: customerUser ? '/following' : '/login?next=/following',
      route: '/following',
      label: t('nav.following'),
    },
  ];

  const navUpdatesLabel = t('nav.updates');
  const navSkillsLabel = t('nav.skills', 'Skills');
  const navMessagesLabel = t('nav.messages');
  const navFollowingLabel = t('nav.following');

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId: number | null = null;

    const measure = () => {
      rafId = null;
      const row = headerRowRef.current;
      const brand = brandZoneRef.current;
      const actions = actionsZoneRef.current;
      const navMeasure = navMeasureRef.current;
      if (!row || !brand || !actions || !navMeasure) return;

      const rowStyle = window.getComputedStyle(row);
      const padLeft = parseFloat(rowStyle.paddingLeft || '0') || 0;
      const padRight = parseFloat(rowStyle.paddingRight || '0') || 0;
      const gapRaw = parseFloat(rowStyle.columnGap || rowStyle.gap || '16');
      const gapPx = Number.isFinite(gapRaw) ? gapRaw : 16;

      const innerWidth = row.clientWidth - padLeft - padRight;
      const brandWidth = brand.getBoundingClientRect().width;
      const actionsWidth = actions.getBoundingClientRect().width;
      const navWidth = navMeasure.getBoundingClientRect().width;

      const createReserve = showDesktopNavRef.current ? 0 : 40;
      const freeMargin = innerWidth - brandWidth - (actionsWidth + createReserve) - navWidth - gapPx * 2;
      const nextShow = freeMargin >= 10;
      if (showDesktopNavRef.current !== nextShow) {
        showDesktopNavRef.current = nextShow;
        setShowDesktopNav(nextShow);
      }
    };

    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(measure);
    };

    measure();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMeasure) : null;
    if (ro) {
      if (headerRowRef.current) ro.observe(headerRowRef.current);
      if (brandZoneRef.current) ro.observe(brandZoneRef.current);
      if (actionsZoneRef.current) ro.observe(actionsZoneRef.current);
      if (navMeasureRef.current) ro.observe(navMeasureRef.current);
    }

    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('orientationchange', scheduleMeasure);
    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      void fontsReady.then(scheduleMeasure);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('orientationchange', scheduleMeasure);
    };
  }, [
    navUpdatesLabel,
    navSkillsLabel,
    navMessagesLabel,
    navFollowingLabel,
    customerUser?.id,
    customerUser?.name,
    isReelsRoute,
    unreadNotifications,
    unreadDmCount,
    hasUnseenUpdates,
    lowDataMode,
  ]);

  return (
    <div
      style={{
        ...(isMessagesRoute && messagesViewportHeight
          ? { height: `${messagesViewportHeight}px`, maxHeight: `${messagesViewportHeight}px` }
          : {}),
        ['--ml-bottom-nav-offset' as string]:
          !isMessageThreadRoute && !showDesktopNav
            ? 'calc(3.4rem + env(safe-area-inset-bottom, 0px))'
            : '0px',
      }}
      className={`${
        isFullscreenCanvasRoute || isPrimaryPagerActive
          ? `h-[100dvh] max-h-[100dvh] overflow-hidden flex flex-col ${
              isMessageThreadRoute || showDesktopNav
                ? 'pb-0'
                : 'pb-[calc(54px+env(safe-area-inset-bottom,0px))]'
            }`
          : `min-h-screen flex flex-col ${
              isMessageThreadRoute || showDesktopNav
                ? 'pb-0'
                : 'pb-[calc(54px+env(safe-area-inset-bottom,0px))]'
            }`
      } transition-colors ${
        isDarkArena
          ? 'bg-[#080C16] text-slate-100'
          : 'bg-slate-50 text-slate-900'
      }`}
    >
      <OfflineIndicator />
      <ServerWakeupBanner />

      {swWaiting && (
        <div className="shrink-0 bg-slate-900 text-white px-4 py-2 text-xs flex items-center justify-center gap-3 border-b border-slate-800">
          <span>A new MaidanLive version is ready.</span>
          <button
            type="button"
            onClick={handleApplySwUpdate}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EA580C] text-white font-bold hover:bg-orange-600"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reload</span>
          </button>
        </div>
      )}

      {/* Desktop & Mobile Top Navigation */}
      <header
        data-app-nav="true"
        className={`shrink-0 sticky top-0 z-40 backdrop-blur-md border-b safe-pt transition-colors ${
          isReelsRoute && !isPrimaryPagerActive
            ? 'h-[calc(2.85rem+env(safe-area-inset-top,0px))] md:h-[calc(3.25rem+env(safe-area-inset-top,0px))]'
            : 'h-[calc(3rem+env(safe-area-inset-top,0px))] md:h-[calc(3.5rem+env(safe-area-inset-top,0px))]'
        } ${
          isDarkArena
            ? 'bg-[#0B101B]/95 border-white/10 text-white'
            : 'bg-white/95 border-slate-200 text-slate-900'
        }`}
      >
        <div
          ref={headerRowRef}
          className={`relative w-full mx-auto h-full flex items-center justify-between overflow-hidden ${
            isReelsRoute
              ? 'px-2.5 sm:px-5 lg:px-[2em] gap-1.5 sm:gap-4'
              : 'px-3 sm:px-6 lg:px-[2em] gap-2 lg:gap-4'
          }`}
        >
          {/* Off-screen measurement clone for exact 4-link desktop nav width */}
          <div
            ref={navMeasureRef}
            aria-hidden="true"
            className="pointer-events-none invisible fixed -top-[9999px] left-0 flex items-center gap-3.5 xl:gap-5 text-xs xl:text-[13px] font-semibold whitespace-nowrap"
          >
            {desktopLinks.slice(1).map((item) => (
              <span key={item.route} className="inline-flex items-center shrink-0 py-1">
                {item.label}
                {(item.route === '/updates' || item.route === '/messages') && (
                  <span className="ml-1 inline-block w-1.5 h-1.5" />
                )}
              </span>
            ))}
          </div>

          {/* Left Zone: Brand Wordmark */}
          <div ref={brandZoneRef} className="flex items-center shrink-0">
            <Link
              to="/"
              aria-label="MaidanLive Home"
              className="whitespace-nowrap flex items-center shrink-0"
            >
              <BrandLogo
                themeTone={theme}
                size="xs"
                wordmarkClassName={`!text-[12.5px] sm:!text-[14px] ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
                imgClassName="!h-5 !w-5 sm:!h-6 sm:!w-6"
              />
            </Link>
          </div>

          {/* Center Zone: Desktop Navigation Links (hidden automatically when free margin < 10px) */}
          {showDesktopNav && (
            <nav
              aria-label="Primary Navigation"
              className={`flex items-center gap-3.5 xl:gap-5 text-xs xl:text-[13px] font-medium whitespace-nowrap shrink-0 transition-opacity duration-150 ${
                isDarkArena ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {desktopLinks.slice(1).map((item) => {
                const isItemActive =
                  item.route === '/updates'
                    ? isUpdatesRoute
                    : item.route === '/skills'
                      ? isReelsRoute
                      : item.route === '/messages'
                        ? Boolean(customerUser) && isMessagesRoute
                        : Boolean(customerUser) &&
                          (location.pathname === '/following' ||
                            location.pathname.startsWith('/following/'));
                const canPrefetch =
                  item.route === '/updates' || item.route === '/skills' || Boolean(customerUser);

                return (
                  <NavLink
                    key={item.route}
                    to={item.to}
                    onClick={() => markInitialDefaultTabHandled()}
                    onPointerEnter={() => canPrefetch && prefetchRoute(item.route)}
                    onTouchStart={() => canPrefetch && prefetchRoute(item.route)}
                    className={() =>
                      `relative whitespace-nowrap shrink-0 py-1 transition-colors ${
                        isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'
                      } ${
                        isItemActive
                          ? `${isDarkArena ? 'text-white' : 'text-slate-900'} font-semibold border-b-2 border-[#FF6B00]`
                          : ''
                      }`
                    }
                  >
                    {item.label}
                    {item.route === '/updates' && hasUnseenUpdates && !isUpdatesRoute && (
                      <span
                        aria-label="New updates available"
                        className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-[#FF6B00] align-middle"
                      />
                    )}
                    {item.route === '/messages' && unreadDmCount > 0 && !isMessagesRoute && (
                      <span
                        aria-label="Unread messages"
                        className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-[#FF6B00] align-middle"
                      />
                    )}
                  </NavLink>
                );
              })}
            </nav>
          )}

          {/* Right Zone: Location, Search, Live/Data Saver on Skills, Create +, PWA Install, Notifications & Account */}
          <div ref={actionsZoneRef} className="flex items-center shrink-0 gap-1 sm:gap-1.5">
            <NearMeControl
              iconOnly
              defaultCityHint={customerUser?.city || ''}
              buttonClassName={`min-h-[30px] min-w-[30px] sm:min-h-[34px] sm:min-w-[34px] border ${
                isDarkArena
                  ? 'border-transparent sm:border-white/10 bg-transparent sm:bg-white/[0.06] text-slate-100 hover:bg-white/10'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              iconClassName={`w-4 h-4 sm:w-[15px] sm:h-[15px] ${
                isDarkArena ? 'text-white' : 'text-slate-600'
              }`}
            />

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search MaidanLive"
              title="Search (Ctrl+K)"
              className={`inline-flex items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                isReelsRoute
                  ? 'min-h-[30px] min-w-[30px] sm:min-h-[34px] sm:min-w-0 sm:px-2'
                  : 'min-h-[32px] min-w-[32px] sm:min-h-[34px] sm:min-w-0 sm:px-2'
              } ${
                isDarkArena
                  ? 'border-transparent sm:border-white/10 bg-transparent sm:bg-white/[0.06] text-slate-100 hover:bg-white/10'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Search
                className={`w-4 h-4 sm:w-[15px] sm:h-[15px] ${
                  isDarkArena ? 'text-white' : 'text-slate-600'
                }`}
              />
              <span className="hidden lg:inline">{t('nav.search', 'Search')}</span>
            </button>

            {isReelsRoute && (
              <>
                <Link
                  to="/live"
                  aria-label="Live Matches"
                  title="Live Matches"
                  onPointerEnter={() => prefetchRoute('/live')}
                  onTouchStart={() => prefetchRoute('/live')}
                  className={`min-h-[30px] min-w-[30px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg border transition-colors ${
                    isDarkArena
                      ? 'border-white/15 bg-white/10 text-white hover:bg-white/15'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent('maidanlive:reels-toggle-data-saver'))
                  }
                  aria-pressed={lowDataMode}
                  aria-label="Toggle Data Saver"
                  title={
                    lowDataMode
                      ? 'Data Saver ON (480p eco delivery)'
                      : 'Standard HD delivery (tap for Data Saver 480p)'
                  }
                  className={`min-h-[30px] min-w-[30px] sm:min-h-[34px] sm:min-w-0 inline-flex items-center justify-center gap-1 sm:px-2 rounded-lg border text-[11px] font-bold transition-colors ${
                    lowDataMode
                      ? 'bg-emerald-600/90 border-emerald-500 text-white'
                      : isDarkArena
                        ? 'border-white/15 bg-white/10 text-white/90 hover:bg-white/15'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Wifi className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">
                    {lowDataMode ? 'Data Saver On' : 'Data Saver'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setComposerChooserOpen(true)}
              aria-label="Create"
              title="Create"
              className={`${
                showDesktopNav ? 'inline-flex' : 'hidden'
              } min-h-[34px] min-w-[34px] items-center justify-center rounded-lg bg-[#EA580C] text-white hover:bg-orange-700 transition-colors shadow-xs cursor-pointer`}
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>

            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            {customerUser && (
              <Link
                to="/notifications"
                aria-label="Notifications"
                onPointerEnter={() => prefetchRoute('/notifications')}
                onTouchStart={() => prefetchRoute('/notifications')}
                className={`relative inline-flex items-center justify-center rounded-lg border transition-colors ${
                  isReelsRoute
                    ? 'min-h-[30px] min-w-[30px] sm:min-h-[34px] sm:min-w-[34px]'
                    : 'min-h-[32px] min-w-[32px] sm:min-h-[34px] sm:min-w-[34px]'
                } ${
                  isDarkArena
                    ? 'border-transparent sm:border-white/10 bg-transparent sm:bg-white/[0.06] text-slate-100 hover:bg-white/10'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bell className="w-4 h-4 sm:w-[15px] sm:h-[15px]" />
                {!location.pathname.startsWith('/notifications') && unreadNotifications > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#EF4444] text-white font-mono text-[9px] font-bold flex items-center justify-center">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </Link>
            )}

            {customerUser ? (
              <Link
                to="/profile"
                aria-label={`Profile (${customerUser.name})`}
                title={customerUser.name}
                onPointerEnter={() => prefetchRoute('/profile')}
                onTouchStart={() => prefetchRoute('/profile')}
                className={`${
                  isDarkArena
                    ? 'min-h-[30px] min-w-[30px] sm:min-h-[34px] bg-white/10 border border-white/15 hover:bg-white/15'
                    : 'min-h-[30px] min-w-[30px] sm:min-h-[34px] bg-slate-900 hover:bg-slate-800'
                } sm:min-w-0 inline-flex items-center justify-center gap-1.5 p-0.5 sm:pl-1 sm:pr-2.5 sm:py-1 text-[11px] font-semibold text-white rounded-full sm:rounded-lg transition-colors whitespace-nowrap shrink-0 overflow-hidden`}
              >
                <AppImage
                  src={customerUser.avatarUrl}
                  name={customerUser.name}
                  alt={customerUser.name}
                  variant="avatar"
                  maxWidth={96}
                  showSkeleton={false}
                  className="w-6 h-6 sm:w-5.5 sm:h-5.5 rounded-full shrink-0 text-[10px] font-bold"
                  fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                />
                <span className="hidden sm:inline max-w-[110px] truncate">{customerUser.name}</span>
              </Link>
            ) : (
              <Link
                to={buildLoginUrlWithReturn(location.pathname, location.search, location.hash)}
                aria-label={t('nav.signIn')}
                className={`${
                  isDarkArena
                    ? 'min-h-[30px] sm:min-h-[34px] px-2.5 py-1 bg-[#FF6B00] hover:bg-[#EA580C]'
                    : 'min-h-[30px] sm:min-h-[34px] px-2.5 py-1 bg-slate-900 hover:bg-slate-800'
                } inline-flex items-center justify-center text-[11px] font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0`}
              >
                {isReelsRoute ? (
                  <>
                    <User className="w-3.5 h-3.5 sm:hidden" />
                    <span className="hidden sm:inline">{t('nav.signIn')}</span>
                  </>
                ) : (
                  t('nav.signIn')
                )}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={
          isFullscreenCanvasRoute || isPrimaryPagerActive
            ? 'flex-1 min-h-0 w-full flex flex-col overflow-hidden'
            : 'flex-1 w-full'
        }
      >
        <BottomTabSwipePager
          visible={isPrimaryPagerActive}
          activePath={location.pathname}
          activeHomeSubPath={activeHomeSubPath}
          hasCustomerUser={Boolean(customerUser)}
          swipeEnabled={!anyLayoutOverlayOpen && !showDesktopNav}
          routeRefreshKey={routeRefreshKey}
          bottomIndicatorRef={bottomIndicatorRef}
          onNavigateTab={handleNavigatePagerTab}
          onPrefetchRoute={prefetchRoute}
        />
        {!isPrimaryPagerActive && (
          <>
            <CustomerQuickNavBar onPrefetchRoute={prefetchRoute} />
            <Outlet key={routeRefreshKey} />
          </>
        )}
      </main>

      {/* Quiet Footer (Desktop & Tablet — hidden inside fullscreen chat, reels & swipe pager) */}
      <footer
        className={`${
          isFullscreenCanvasRoute || isPrimaryPagerActive ? 'hidden' : 'hidden md:block'
        } border-t mt-12 ${
          isDarkArena
            ? 'border-white/10 bg-[#0B101B] text-slate-400'
            : 'border-slate-200 bg-white text-slate-500'
        }`}
      >
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div
            className={`flex items-center gap-2.5 font-medium ${
              isDarkArena ? 'text-slate-200' : 'text-slate-700'
            }`}
          >
            <BrandLogo themeTone={theme} size="xs" />
            <span className="text-slate-400">·</span>
            <span>Grassroots &amp; Tournament Sports Network</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/updates" className={isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'}>
              {t('nav.updates')}
            </Link>
            <Link to="/skills" className={isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'}>
              {t('nav.skills', 'Skills')}
            </Link>
            <Link to="/live" className={isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'}>
              {t('nav.live')}
            </Link>
            <Link
              to="/tournaments"
              className={isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'}
            >
              {t('nav.tournaments')}
            </Link>
            <Link
              to="/leaderboards"
              className={isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'}
            >
              {t('nav.leaderboards')}
            </Link>
            <Link to="/replays" className={isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'}>
              {t('nav.replays')}
            </Link>
            <Link to="/teams" className={isDarkArena ? 'hover:text-white' : 'hover:text-slate-900'}>
              {t('nav.teams')}
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation: shown immediately whenever desktop nav hides */}
      {!isMessageThreadRoute && !showDesktopNav && (
        <nav
          data-app-nav="true"
          aria-label="Mobile Navigation"
          className={`fixed bottom-0 left-0 right-0 z-40 h-[calc(3.4rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md border-t grid grid-cols-5 items-center safe-pb transition-colors ${
            isDarkArena
              ? 'bg-[#0B101B]/95 border-white/10'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          {activeBottomSlot !== null && (
            <span
              ref={bottomIndicatorRef}
              aria-hidden="true"
              style={{
                transform: `translate3d(${activeBottomSlot * 100}%, 0, 0)`,
              }}
              className="pointer-events-none absolute top-0 left-0 w-1/5 flex justify-center will-change-transform"
            >
              <span className="w-10 h-[2.5px] rounded-b-full bg-[#FF6B00]" />
            </span>
          )}

          <NavLink
            to={lastHomeHref}
            onClick={(e) => {
              markInitialDefaultTabHandled();
              if (isHomeTabActive) {
                e.preventDefault();
                scrollActivePagerPaneToTop('home');
              }
            }}
            className={() =>
              `relative flex flex-col items-center justify-center h-full px-1 pb-1 text-[10px] leading-none font-medium transition-colors ${
                isHomeTabActive
                  ? 'text-[#FF6B00] font-semibold'
                  : isDarkArena
                    ? 'text-slate-200 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            {() => (
              <>
                <Home
                  className="w-[18px] h-[18px]"
                  strokeWidth={isHomeTabActive ? 2.4 : 1.9}
                />
                <span className="mt-1 truncate max-w-full tracking-tight">{t('nav.home')}</span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/updates"
            onPointerEnter={() => prefetchRoute('/updates')}
            onTouchStart={() => prefetchRoute('/updates')}
            onClick={(e) => {
              markInitialDefaultTabHandled();
              if (location.pathname === '/updates') {
                e.preventDefault();
                scrollActivePagerPaneToTop('updates');
                window.dispatchEvent(new CustomEvent('maidanlive:refresh-updates'));
              }
            }}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center h-full px-1 pb-1 text-[10px] leading-none font-medium transition-colors ${
                isActive
                  ? 'text-[#FF6B00] font-semibold'
                  : isDarkArena
                    ? 'text-slate-200 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative inline-flex">
                  <Compass
                    className="w-[18px] h-[18px]"
                    strokeWidth={isActive ? 2.4 : 1.9}
                  />
                  {hasUnseenUpdates && !isUpdatesRoute && (
                    <span
                      aria-label="New updates available"
                      className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#FF6B00] ring-2 ${
                        isDarkArena ? 'ring-[#0B101B]' : 'ring-white'
                      }`}
                    />
                  )}
                </span>
                <span className="mt-1 truncate max-w-full tracking-tight">
                  {t('nav.explore', 'Explore')}
                </span>
              </>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setComposerChooserOpen(true)}
            aria-label="Create"
            className="flex items-center justify-center h-full px-1 cursor-pointer"
          >
            <span className="w-[40px] h-[40px] rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white shadow-[0_4px_14px_rgba(255,107,0,0.42)] flex items-center justify-center active:scale-95 transition">
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </span>
          </button>

          <NavLink
            to={customerUser ? '/messages' : '/login?next=/messages'}
            onPointerEnter={() => customerUser && prefetchRoute('/messages')}
            onTouchStart={() => customerUser && prefetchRoute('/messages')}
            className={() =>
              `relative flex flex-col items-center justify-center h-full px-1 pb-1 text-[10px] leading-none font-medium transition-colors ${
                isMessagesRoute
                  ? 'text-[#FF6B00] font-semibold'
                  : isDarkArena
                    ? 'text-slate-200 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            {() => (
              <>
                <span className="relative inline-flex">
                  <MessageCircle
                    className={`w-[18px] h-[18px] ${isMessagesRoute ? 'fill-[#FF6B00]/20' : ''}`}
                  />
                  {unreadDmCount > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EF4444] text-white font-mono text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ${
                        isDarkArena ? 'ring-[#0B101B]' : 'ring-white'
                      }`}
                    >
                      {unreadDmCount > 99 ? '99+' : unreadDmCount}
                    </span>
                  )}
                </span>
                <span className="mt-1 truncate max-w-full tracking-tight">
                  {t('nav.chat', 'Chat')}
                </span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/skills"
            onPointerEnter={() => prefetchRoute('/skills')}
            onTouchStart={() => prefetchRoute('/skills')}
            onClick={() => markInitialDefaultTabHandled()}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center h-full px-1 pb-1 text-[10px] leading-none font-medium transition-colors ${
                isActive || isReelsRoute
                  ? 'text-[#FF6B00] font-semibold'
                  : isDarkArena
                    ? 'text-slate-200 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <PlaySquare
                  className={`w-[18px] h-[18px] ${isActive || isReelsRoute ? 'fill-[#FF6B00]/20' : ''}`}
                />
                <span className="mt-1 truncate max-w-full tracking-tight">
                  {t('nav.skills', 'Skills')}
                </span>
              </>
            )}
          </NavLink>
        </nav>
      )}

      <CreateActionSheet
        open={composerChooserOpen}
        isDarkArena={isDarkArena}
        onClose={() => setComposerChooserOpen(false)}
        onSelect={handleSelectCreateAction}
      />

      {globalCreatePostOpen && (
        <Suspense fallback={null}>
          <LazyCreatePostModal
            open={globalCreatePostOpen}
            initialFocus={postInitialFocus}
            onClose={() => setGlobalCreatePostOpen(false)}
            onSaved={() => {
              setGlobalCreatePostOpen(false);
              void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
              void queryClient.invalidateQueries({ queryKey: queryKeys.reelsRoot });
              showUploadSuccessToast('Post published live!', '/updates', 'View');
            }}
          />
        </Suspense>
      )}

      {globalCreateHuddleOpen && (
        <Suspense fallback={null}>
          <LazyCreateHuddleModal
            open={globalCreateHuddleOpen}
            initialMode={huddleInitialMode}
            onClose={() => setGlobalCreateHuddleOpen(false)}
            onCreated={() => {
              setGlobalCreateHuddleOpen(false);
              void queryClient.invalidateQueries({ queryKey: queryKeys.huddles(customerScope) });
              showUploadSuccessToast('24h Huddle published!', '/updates', 'View');
            }}
          />
        </Suspense>
      )}

      {globalCreateReelOpen && (
        <Suspense fallback={null}>
          <LazyCreateReelModal
            open={globalCreateReelOpen}
            mode={reelComposerMode}
            onClose={() => setGlobalCreateReelOpen(false)}
            onCreated={(created) => {
              setGlobalCreateReelOpen(false);
              void queryClient.invalidateQueries({ queryKey: queryKeys.reelsRoot });
              if (
                location.pathname === '/skills' ||
                location.pathname.startsWith('/skills/') ||
                location.pathname === '/reels' ||
                location.pathname.startsWith('/reels/')
              ) {
                navigate(`/skills/${encodeURIComponent(created.id)}`, { replace: true });
              } else {
                showUploadSuccessToast(
                  reelComposerMode === 'drill' ? 'Skill drill published!' : 'Video published!',
                  `/skills/${encodeURIComponent(created.id)}`,
                  'View'
                );
              }
            }}
          />
        </Suspense>
      )}

      {uploadToast && (
        <div
          role="status"
          className="fixed bottom-[4.5rem] md:bottom-6 left-1/2 -translate-x-1/2 z-[75] px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-slate-700 flex items-center gap-3 max-w-[92vw]"
        >
          <span className="truncate">{uploadToast.message}</span>
          <button
            type="button"
            onClick={() => {
              const target = uploadToast.to;
              setUploadToast(null);
              navigate(target);
            }}
            className="min-h-[32px] px-3 py-1 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-bold shrink-0"
          >
            {uploadToast.actionLabel}
          </button>
          <button
            type="button"
            onClick={() => setUploadToast(null)}
            aria-label="Dismiss"
            className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <MatchStartAlertManager />
      <FirstVisitSetupModal />
      {searchOpen && (
        <Suspense fallback={null}>
          <LazyGlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
      <LiveNotificationToast portal="customer" />
    </div>
  );
}

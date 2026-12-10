import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Bell,
  Building2,
  Calendar,
  Camera,
  Film,
  Flame,
  Heart,
  Home,
  Languages,
  Menu,
  MessageCircle,
  Moon,
  PlaySquare,
  Plus,
  PlusSquare,
  Radio,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  Trophy,
  User,
  UserCheck,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { markInitialDefaultTabHandled } from '../../utils/defaultTab.ts';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { usePullToRefreshRouteKey } from '../../context/PullToRefreshContext.tsx';
import { useHorizontalSwipe } from '../../hooks/useHorizontalSwipe.ts';
import { retainFeedRoom, getSocketClient } from '../../services/socket/socketClient.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useMyAcademySummaryQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useUnreadDmCountQuery } from '../../hooks/queries/useCommunityQueries.ts';
import { prefetchRouteChunks, scheduleIdleRoutePrefetch } from '../../utils/routePrefetch.ts';
import { PWAInstallButton } from '../common/PWAInstallButton.tsx';
import { OfflineIndicator } from '../common/OfflineIndicator.tsx';
import { ServerWakeupBanner } from '../common/ServerWakeupBanner.tsx';
import { MatchStartAlertManager } from '../common/MatchStartAlertManager.tsx';
import { LiveNotificationToast } from '../common/LiveNotificationToast.tsx';
import { FirstVisitSetupModal } from '../common/FirstVisitSetupModal.tsx';
import { BrandLogo } from '../common/BrandLogo.tsx';
import { AppImage } from '../common/AppImage.tsx';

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
    adminUser,
    unreadNotifications,
    hasUnseenUpdates,
    clearUnseenUpdates,
  } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useCustomerTheme();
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
  const isMessagesListRoute = location.pathname === '/messages';
  const isMessageThreadRoute = /^\/messages\/[^/]+/.test(location.pathname);
  const isUpdatesOrReelsTab = isUpdatesRoute || isReelsRoute;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [composerChooserOpen, setComposerChooserOpen] = useState(false);
  const [globalCreatePostOpen, setGlobalCreatePostOpen] = useState(false);
  const [globalCreateHuddleOpen, setGlobalCreateHuddleOpen] = useState(false);
  const [globalCreateReelOpen, setGlobalCreateReelOpen] = useState(false);
  const [uploadToast, setUploadToast] = useState<{
    message: string;
    to: string;
    actionLabel: string;
  } | null>(null);
  const uploadToastTimerRef = useRef<number | null>(null);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [swWaiting, setSwWaiting] = useState<ServiceWorker | null>(null);
  const [messagesViewportHeight, setMessagesViewportHeight] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { customerScope, scope, isCustomer } = useViewerScope();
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
    void import('../community/CreatePostModal.tsx');
    void import('../community/CreateHuddleModal.tsx');
  }, [composerChooserOpen]);
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const academySummaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
  const unreadDmQuery = useUnreadDmCountQuery(Boolean(customerUser));
  const playerSummary = customerUser ? playerSummaryQuery.data ?? null : null;
  const academySummary =
    customerUser && academySummaryQuery.data
      ? {
          ownedCount: academySummaryQuery.data.ownedCount,
          unreadEnquiries: academySummaryQuery.data.unreadEnquiries,
        }
      : null;
  const unreadDmCount = customerUser ? unreadDmQuery.data ?? 0 : 0;
  const headerInnerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const requiredWidthRef = useRef<number>(0);
  const routeRefreshKey = usePullToRefreshRouteKey();

  useEffect(() => {
    if (isUpdatesRoute) {
      clearUnseenUpdates();
    }
  }, [isUpdatesRoute, clearUnseenUpdates]);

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
      mobileMenuOpen ||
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
    mobileMenuOpen,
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
      } else if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('maidanlive:close-layout-overlay', handleCloseOverlay);
    return () => window.removeEventListener('maidanlive:close-layout-overlay', handleCloseOverlay);
  }, [
    mobileMenuOpen,
    composerChooserOpen,
    globalCreatePostOpen,
    globalCreateHuddleOpen,
    globalCreateReelOpen,
    searchOpen,
  ]);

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
    mobileMenuOpen ||
      composerChooserOpen ||
      globalCreatePostOpen ||
      globalCreateHuddleOpen ||
      globalCreateReelOpen ||
      searchOpen
  );

  const isTopLevelSwipeRoute =
    !anyLayoutOverlayOpen &&
    (location.pathname === '/' ||
      location.pathname === '/updates' ||
      location.pathname === '/messages' ||
      location.pathname === '/live');

  const primarySwipeHandlers = useHorizontalSwipe({
    enabled: isTopLevelSwipeRoute,
    onSwipeLeft: () => {
      markInitialDefaultTabHandled();
      if (location.pathname === '/') {
        navigate('/updates');
      } else if (location.pathname === '/updates') {
        navigate(customerUser ? '/messages' : '/live');
      } else if (location.pathname === '/messages') {
        navigate('/live');
      }
    },
    onSwipeRight: () => {
      markInitialDefaultTabHandled();
      if (location.pathname === '/updates') {
        navigate('/');
      } else if (location.pathname === '/messages') {
        navigate('/updates');
      } else if (location.pathname === '/live') {
        navigate(customerUser ? '/messages' : '/updates');
      }
    },
  });

  function handleSelectComposerMode(mode: 'post' | 'huddle' | 'reel') {
    setComposerChooserOpen(false);
    if (!customerUser) {
      navigate(mode === 'reel' ? '/login?next=/skills' : '/login?next=/updates');
      return;
    }
    if (mode === 'reel') {
      setGlobalCreateReelOpen(true);
      return;
    }
    if (location.pathname === '/updates') {
      window.dispatchEvent(
        new CustomEvent('maidanlive:open-composer', { detail: { mode } })
      );
      return;
    }
    // Open composer right on the current page; redirect to /updates only after successful upload
    if (mode === 'post') {
      setGlobalCreatePostOpen(true);
    } else {
      setGlobalCreateHuddleOpen(true);
    }
  }

  const desktopLinks = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/updates', label: t('nav.updates'), icon: Flame },
    { to: '/skills', label: t('nav.skills', 'Skills'), icon: Film },
    { to: '/live', label: t('nav.live'), icon: Radio },
    { to: '/calendar', label: 'Schedule', icon: Calendar },
    { to: '/tournaments', label: t('nav.tournaments'), icon: Trophy },
    { to: '/teams', label: t('nav.teams'), icon: Users },
    { to: '/players', label: t('nav.players'), icon: UserCheck },
    { to: '/academies', label: 'Academy', icon: Building2 },
    { to: '/leaderboards', label: t('nav.leaderboards'), icon: Award },
    { to: '/replays', label: t('nav.replays'), icon: PlaySquare },
    ...(customerUser ? [{ to: '/messages', label: t('nav.messages'), icon: MessageCircle }] : []),
    ...(customerUser ? [{ to: '/following', label: t('nav.following'), icon: Heart }] : []),
  ];

  // Re-evaluate inline nav fit when language, auth user, or link count changes
  useEffect(() => {
    requiredWidthRef.current = 0;
    setNavCollapsed(false);
  }, [language, customerUser?.name, desktopLinks.length]);

  useLayoutEffect(() => {
    const checkNavFit = () => {
      if (typeof window === 'undefined') return;
      const headerEl = headerInnerRef.current;
      const navEl = navRef.current;

      if (navCollapsed) {
        if (requiredWidthRef.current > 0 && window.innerWidth >= requiredWidthRef.current) {
          setNavCollapsed(false);
        }
        return;
      }

      if (!headerEl || !navEl) return;
      const navVisible = window.getComputedStyle(navEl).display !== 'none';
      if (!navVisible) return;

      const overflowPx = Math.max(
        navEl.scrollWidth - navEl.clientWidth,
        headerEl.scrollWidth - headerEl.clientWidth
      );
      if (overflowPx > 2) {
        requiredWidthRef.current = window.innerWidth + overflowPx + 24;
        setNavCollapsed(true);
      }
    };

    checkNavFit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkNavFit) : null;
    if (ro && headerInnerRef.current) ro.observe(headerInnerRef.current);
    window.addEventListener('resize', checkNavFit);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', checkNavFit);
    };
  }, [navCollapsed, language, customerUser?.name, desktopLinks.length]);

  return (
    <div
      style={
        isMessagesRoute && messagesViewportHeight
          ? { height: `${messagesViewportHeight}px`, maxHeight: `${messagesViewportHeight}px` }
          : undefined
      }
      className={`${
        isFullscreenCanvasRoute
          ? `h-[100dvh] max-h-[100dvh] overflow-hidden flex flex-col ${
              isMessageThreadRoute
                ? 'pb-0'
                : 'pb-[calc(60px+env(safe-area-inset-bottom,0px))] md:pb-0'
            }`
          : `min-h-screen flex flex-col ${isMessageThreadRoute ? 'pb-0' : 'pb-16 md:pb-0'}`
      } transition-colors ${
        isReelsRoute
          ? 'bg-black text-white'
          : isDarkArena
            ? 'bg-[#060A14] text-slate-100'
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
          isReelsRoute
            ? 'h-[calc(3rem+env(safe-area-inset-top,0px))] md:h-[calc(3.5rem+env(safe-area-inset-top,0px))] bg-black/95 border-white/10 text-white'
            : 'h-[calc(3.5rem+env(safe-area-inset-top,0px))] md:h-[calc(4rem+env(safe-area-inset-top,0px))] bg-white/95 border-slate-200'
        }`}
      >
        <div
          ref={headerInnerRef}
          className={`w-full mx-auto h-full flex items-center justify-between overflow-hidden ${
            isReelsRoute
              ? 'px-2.5 sm:px-5 lg:px-[2em] gap-1.5 sm:gap-4'
              : 'px-3 sm:px-6 lg:px-[2em] gap-2 lg:gap-5'
          }`}
        >
          {/* Left Zone: Menu Trigger (Mobile/Tablet or when PC nav has insufficient space) + Brand Wordmark */}
          <div className={`flex items-center shrink-0 ${isReelsRoute ? 'gap-1.5 sm:gap-2' : 'gap-2'}`}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className={`${
                navCollapsed ? 'inline-flex' : 'inline-flex xl:hidden'
              } items-center justify-center rounded-xl border active:scale-95 transition shrink-0 ${
                isReelsRoute
                  ? 'min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] border-white/15 bg-white/10 text-white hover:bg-white/15'
                  : 'min-h-[36px] min-w-[36px] border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Menu className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </button>

            <Link
              to="/"
              aria-label="MaidanLive Home"
              className="whitespace-nowrap flex items-center shrink-0"
            >
              <BrandLogo
                themeTone={isReelsRoute ? 'dark' : theme}
                size={isReelsRoute ? 'xs' : 'sm'}
                wordmarkClassName={isReelsRoute ? '!text-[13px] sm:!text-[16px] text-white' : undefined}
                imgClassName={isReelsRoute ? '!h-6 !w-6 sm:!h-7 sm:!w-7' : undefined}
              />
            </Link>
          </div>

          {/* Center Zone: PC Navigation Links (hidden cleanly into Menu drawer whenever constrained — never shows a scrollbar) */}
          <nav
            ref={navRef}
            aria-label="Primary Navigation"
            className={`${
              navCollapsed ? 'hidden' : 'hidden xl:flex'
            } items-center gap-4 2xl:gap-6 text-sm font-medium overflow-hidden min-w-0 ${
              isReelsRoute ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {desktopLinks.slice(1).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onPointerEnter={() => prefetchRoute(item.to)}
                onTouchStart={() => prefetchRoute(item.to)}
                className={({ isActive }) =>
                  `relative whitespace-nowrap shrink-0 py-1 transition-colors ${
                    isReelsRoute ? 'hover:text-white' : 'hover:text-slate-900'
                  } ${
                    isActive
                      ? `${isReelsRoute ? 'text-white' : 'text-slate-900'} font-semibold border-b-2 border-[#EA580C]`
                      : ''
                  }`
                }
              >
                {item.label}
                {item.to === '/updates' && hasUnseenUpdates && !isUpdatesRoute && (
                  <span
                    aria-label="New updates available"
                    className="ml-1 inline-block w-2 h-2 rounded-full bg-[#EA580C] align-middle"
                  />
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Zone: Search (Always), Live/Data Saver on Skills, Create +, Language Toggle, PWA Install, Notifications & Account */}
          <div className={`flex items-center shrink-0 ${isReelsRoute ? 'gap-1 sm:gap-2' : 'gap-1.5 sm:gap-2'}`}>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search MaidanLive"
              title="Search (Ctrl+K)"
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                isReelsRoute
                  ? 'min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-0 sm:px-2.5 border-white/15 bg-white/10 text-white hover:bg-white/15'
                  : 'min-h-[38px] min-w-[38px] sm:min-w-0 sm:px-2.5 border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Search className={`w-4 h-4 ${isReelsRoute ? 'text-white' : 'text-slate-600'}`} />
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
                  className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/15 transition-colors"
                >
                  <Radio className="w-4 h-4" />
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
                  className={`min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 sm:px-2.5 rounded-lg border text-xs font-bold transition-colors ${
                    lowDataMode
                      ? 'bg-emerald-600/90 border-emerald-400 text-white'
                      : 'border-white/15 bg-white/10 text-white/90 hover:bg-white/15'
                  }`}
                >
                  <Wifi className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden lg:inline">
                    {lowDataMode ? 'Data Saver On' : 'Data Saver'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                if (!customerUser) {
                  navigate('/login?next=/updates');
                  return;
                }
                setComposerChooserOpen(true);
              }}
              aria-label="Create post, Huddle, or Skill"
              title="Create"
              className={`hidden md:inline-flex items-center justify-center rounded-lg bg-[#EA580C] text-white hover:bg-orange-700 transition-colors shadow-xs ${
                isReelsRoute ? 'min-h-[36px] min-w-[36px]' : 'min-h-[38px] min-w-[38px]'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              title="Switch English / Hindi"
              className={`${
                isReelsRoute ? 'hidden md:inline-flex min-h-[36px] border-white/15 bg-white/10 text-white hover:bg-white/15' : 'hidden sm:inline-flex min-h-[38px] border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              } items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors`}
            >
              <Languages className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>{language === 'en' ? 'EN' : 'हिन्दी'}</span>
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
                    ? 'min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] border-white/15 bg-white/10 text-white hover:bg-white/15'
                    : 'min-h-[38px] min-w-[38px] border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold flex items-center justify-center">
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
                  isReelsRoute
                    ? 'min-h-[32px] min-w-[32px] sm:min-h-[36px] bg-white/10 border border-white/15 hover:bg-white/15'
                    : 'min-h-[36px] min-w-[36px] sm:min-h-[38px] bg-slate-900 hover:bg-slate-800'
                } sm:min-w-0 inline-flex items-center justify-center gap-2 p-0.5 sm:pl-1.5 sm:pr-3 sm:py-1 text-xs font-semibold text-white rounded-full sm:rounded-lg transition-colors whitespace-nowrap shrink-0 overflow-hidden`}
              >
                <AppImage
                  src={customerUser.avatarUrl}
                  name={customerUser.name}
                  alt={customerUser.name}
                  variant="avatar"
                  maxWidth={96}
                  showSkeleton={false}
                  className={`${isReelsRoute ? 'w-7 h-7 sm:w-6 sm:h-6' : 'w-8 h-8 sm:w-6 sm:h-6'} rounded-full shrink-0 text-xs font-bold`}
                  fallbackClassName="bg-slate-800 text-white"
                />
                <span className="hidden sm:inline max-w-[120px] truncate">{customerUser.name}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                aria-label={t('nav.signIn')}
                className={`${
                  isReelsRoute
                    ? 'min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-0 sm:px-3 bg-white/10 border border-white/15 hover:bg-white/15'
                    : 'min-h-[36px] sm:min-h-[38px] px-3 py-1.5 bg-slate-900 hover:bg-slate-800'
                } inline-flex items-center justify-center text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0`}
              >
                {isReelsRoute ? (
                  <>
                    <User className="w-4 h-4 sm:hidden" />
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

      {/* Mobile Top-Left Animated Sidebar Drawer (contains ALL PC navigation items + utilities) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex"
          >
            <motion.aside
              key="mobile-drawer-panel"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="w-76 max-w-[85vw] h-full bg-white text-slate-900 shadow-2xl flex flex-col safe-pt safe-pb"
            >
              <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
                <Link
                  to="/"
                  aria-label="MaidanLive Home"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center shrink-0"
                >
                  <BrandLogo themeTone={theme} size="sm" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav aria-label="Mobile Full Navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
                {desktopLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onPointerEnter={() => prefetchRoute(item.to)}
                      onTouchStart={() => prefetchRoute(item.to)}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          isActive
                            ? 'bg-orange-50 text-[#EA580C]'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {item.to === '/updates' && hasUnseenUpdates && !isUpdatesRoute && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" />
                      )}
                      {item.to === '/messages' && unreadDmCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EA580C] text-white font-mono text-[11px] font-bold">
                          {unreadDmCount > 99 ? '99+' : unreadDmCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}

                <NavLink
                  to="/search"
                  onPointerEnter={() => prefetchRoute('/search')}
                  onTouchStart={() => prefetchRoute('/search')}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive ? 'bg-orange-50 text-[#EA580C]' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span>Search</span>
                </NavLink>

                {customerUser && (
                  <div className="pt-2 mt-2 border-t border-slate-200 space-y-1">
                    <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Athlete &amp; Academy Portal
                    </p>
                    <NavLink
                      to="/players/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          isActive ? 'bg-orange-50 text-[#EA580C]' : 'text-slate-700 hover:bg-slate-100'
                        }`
                      }
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>Register as a Player</span>
                    </NavLink>

                    {playerSummary?.isApproved && (
                      <NavLink
                        to="/my-player-id"
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          `min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                            isActive ? 'bg-orange-50 text-[#EA580C]' : 'text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100/70'
                          }`
                        }
                      >
                        <span className="flex items-center gap-3">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>My Player ID</span>
                        </span>
                        {playerSummary.uniquePlayerId && (
                          <span className="font-mono text-[10px] font-bold text-emerald-800">
                            {playerSummary.uniquePlayerId}
                          </span>
                        )}
                      </NavLink>
                    )}

                    {(academySummary?.ownedCount || 0) > 0 && (
                      <NavLink
                        to="/my-academy"
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          `min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                            isActive ? 'bg-orange-50 text-[#EA580C]' : 'text-slate-700 hover:bg-slate-100'
                          }`
                        }
                      >
                        <span className="flex items-center gap-3">
                          <Building2 className="w-4 h-4 shrink-0 text-[#EA580C]" />
                          <span>My Academy</span>
                        </span>
                        {(academySummary?.unreadEnquiries || 0) > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EA580C] text-white font-mono text-[11px] font-bold">
                            {academySummary?.unreadEnquiries}
                          </span>
                        )}
                      </NavLink>
                    )}

                    <NavLink
                      to="/notifications"
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          isActive ? 'bg-orange-50 text-[#EA580C]' : 'text-slate-700 hover:bg-slate-100'
                        }`
                      }
                    >
                      <span className="flex items-center gap-3">
                        <Bell className="w-4 h-4 shrink-0" />
                        <span>{t('nav.notifications')}</span>
                      </span>
                      {unreadNotifications > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-mono text-[11px] font-bold">
                          {unreadNotifications}
                        </span>
                      )}
                    </NavLink>
                  </div>
                )}

                <div className="pt-3 mt-3 border-t border-slate-200 space-y-1">
                  {customerUser ? (
                    <NavLink
                      to="/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                          isActive
                            ? 'bg-orange-50 text-[#EA580C]'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`
                      }
                    >
                      <AppImage
                        src={customerUser.avatarUrl}
                        name={customerUser.name}
                        alt={customerUser.name}
                        variant="avatar"
                        maxWidth={96}
                        showSkeleton={false}
                        className="w-6 h-6 rounded-full shrink-0 text-[11px] font-bold"
                        fallbackClassName="bg-slate-900 text-white"
                      />
                      <span className="truncate">{customerUser.name}</span>
                    </NavLink>
                  ) : (
                    <>
                      <NavLink
                        to="/login"
                        onClick={() => setMobileMenuOpen(false)}
                        className="min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <User className="w-4 h-4 shrink-0" />
                        <span>{t('nav.signIn')}</span>
                      </NavLink>
                      <NavLink
                        to="/register"
                        onClick={() => setMobileMenuOpen(false)}
                        className="min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#EA580C] hover:bg-orange-50"
                      >
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span>{t('nav.register')}</span>
                      </NavLink>
                    </>
                  )}

                  {adminUser && (
                    <NavLink
                      to="/admin/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200"
                    >
                      <Shield className="w-4 h-4 shrink-0 text-[#EA580C]" />
                      <span>{t('nav.admin')}</span>
                    </NavLink>
                  )}
                </div>
              </nav>

              <div className="p-4 border-t border-slate-200 space-y-2.5 bg-slate-50">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-full min-h-[42px] flex items-center justify-between px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    {isDarkArena ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-[#EA580C]" />
                    )}
                    <span>Appearance</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-900">
                    {isDarkArena ? 'Dark Arena' : 'Light Mode'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="w-full min-h-[42px] flex items-center justify-between px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                >
                  <span className="inline-flex items-center gap-2">
                    <Languages className="w-4 h-4 text-[#EA580C]" />
                    <span>Language / भाषा</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-900">
                    {language === 'en' ? 'English -> हिन्दी' : 'हिन्दी -> English'}
                  </span>
                </button>
                <PWAInstallButton className="w-full" />
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main
        onTouchStart={primarySwipeHandlers.onTouchStart}
        onTouchEnd={primarySwipeHandlers.onTouchEnd}
        className={
          isFullscreenCanvasRoute
            ? 'flex-1 min-h-0 w-full flex flex-col overflow-hidden'
            : 'flex-1 w-full'
        }
      >
        <Outlet key={routeRefreshKey} />
      </main>

      {/* Quiet Footer (Desktop & Tablet — hidden inside fullscreen chat & reels) */}
      <footer
        className={`${
          isFullscreenCanvasRoute ? 'hidden' : 'hidden md:block'
        } border-t border-slate-200 bg-white mt-12`}
      >
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5 font-medium text-slate-700">
            <BrandLogo themeTone={theme} size="xs" />
            <span className="text-slate-400">·</span>
            <span>Grassroots &amp; Tournament Sports Network</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/updates" className="hover:text-slate-900">
              {t('nav.updates')}
            </Link>
            <Link to="/skills" className="hover:text-slate-900">
              {t('nav.skills', 'Skills')}
            </Link>
            <Link to="/live" className="hover:text-slate-900">
              {t('nav.live')}
            </Link>
            <Link to="/tournaments" className="hover:text-slate-900">
              {t('nav.tournaments')}
            </Link>
            <Link to="/leaderboards" className="hover:text-slate-900">
              {t('nav.leaderboards')}
            </Link>
            <Link to="/replays" className="hover:text-slate-900">
              {t('nav.replays')}
            </Link>
            <Link to="/teams" className="hover:text-slate-900">
              {t('nav.teams')}
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation: Home · Updates · + · Chat (always) · Live (or Feed/Reels on Updates) */}
      {!isMessageThreadRoute && (
        <nav
          data-app-nav="true"
          aria-label="Mobile Navigation"
          className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 backdrop-blur-md border-t grid grid-cols-5 items-center safe-pb transition-colors ${
            isReelsRoute
              ? 'bg-black/95 border-white/10'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <NavLink
            to="/"
            end
            onClick={(e) => {
              markInitialDefaultTabHandled();
              if (location.pathname === '/') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center h-full px-1 text-[11px] font-medium ${
                isActive
                  ? 'text-[#EA580C] font-semibold'
                  : isReelsRoute
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-500'
              }`
            }
          >
            <Home className="w-5 h-5" />
            <span className="mt-0.5 truncate max-w-full">{t('nav.home')}</span>
          </NavLink>

          <NavLink
            to="/updates"
            onPointerEnter={() => prefetchRoute('/updates')}
            onTouchStart={() => prefetchRoute('/updates')}
            onClick={(e) => {
              markInitialDefaultTabHandled();
              if (location.pathname === '/updates') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                window.dispatchEvent(new CustomEvent('maidanlive:refresh-updates'));
              }
            }}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center h-full px-1 text-[11px] font-medium ${
                isActive
                  ? 'text-[#EA580C] font-semibold'
                  : isReelsRoute
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-500'
              }`
            }
          >
            <span className="relative inline-flex">
              <Flame className="w-5 h-5" />
              {hasUnseenUpdates && !isUpdatesRoute && (
                <span
                  aria-label="New updates available"
                  className={`absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-[#EA580C] ring-2 ${
                    isReelsRoute ? 'ring-black' : 'ring-white'
                  }`}
                />
              )}
            </span>
            <span className="mt-0.5 truncate max-w-full">{t('nav.updates')}</span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              if (!customerUser) {
                navigate('/login?next=/updates');
                return;
              }
              setComposerChooserOpen(true);
            }}
            aria-label="Create post, Huddle, or Skill"
            className="flex items-center justify-center h-full px-1"
          >
            <span className="w-10 h-10 rounded-xl bg-[#EA580C] text-white shadow-sm flex items-center justify-center active:scale-95 transition">
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </span>
          </button>

          <NavLink
            to={customerUser ? '/messages' : '/login?next=/messages'}
            onPointerEnter={() => customerUser && prefetchRoute('/messages')}
            onTouchStart={() => customerUser && prefetchRoute('/messages')}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center h-full px-1 text-[11px] font-medium ${
                isActive
                  ? 'text-[#EA580C] font-semibold'
                  : isReelsRoute
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-500'
              }`
            }
          >
            <span className="relative inline-flex">
              <MessageCircle className="w-5 h-5" />
              {unreadDmCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EA580C] text-white font-mono text-[10px] font-bold flex items-center justify-center">
                  {unreadDmCount > 99 ? '99+' : unreadDmCount}
                </span>
              )}
            </span>
            <span className="mt-0.5 truncate max-w-full">{t('nav.chat', 'Chat')}</span>
          </NavLink>

          {isUpdatesOrReelsTab ? (
            <NavLink
              to="/skills"
              onPointerEnter={() => prefetchRoute('/skills')}
              onTouchStart={() => prefetchRoute('/skills')}
              onClick={() => markInitialDefaultTabHandled()}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center h-full px-1 text-[11px] font-medium ${
                  isActive
                    ? 'text-[#EA580C] font-semibold'
                    : isReelsRoute
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-500'
                }`
              }
            >
              <Film className="w-5 h-5" />
              <span className="mt-0.5 truncate max-w-full">{t('nav.skills', 'Skills')}</span>
            </NavLink>
          ) : (
            <NavLink
              to="/live"
              onPointerEnter={() => prefetchRoute('/live')}
              onTouchStart={() => prefetchRoute('/live')}
              onClick={() => markInitialDefaultTabHandled()}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center h-full px-1 text-[11px] font-medium ${
                  isActive ? 'text-red-600 font-semibold' : 'text-slate-500'
                }`
              }
            >
              <Radio className="w-5 h-5" />
              <span className="mt-0.5 truncate max-w-full">{t('nav.live')}</span>
            </NavLink>
          )}
        </nav>
      )}

      {/* Mobile + Composer Chooser Sheet (Post Update vs Add 24h Huddle) */}
      <AnimatePresence>
        {composerChooserOpen && (
          <motion.div
            key="composer-chooser-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setComposerChooserOpen(false);
            }}
            className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-end justify-center px-3 pt-3 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:p-4 sm:items-center"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between pb-1">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Create on MaidanLive
                </h3>
                <button
                  type="button"
                  onClick={() => setComposerChooserOpen(false)}
                  aria-label="Close"
                  className="min-h-[36px] min-w-[36px] rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleSelectComposerMode('post')}
                className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 flex items-center gap-3 text-left transition"
              >
                <span className="w-10 h-10 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                  <PlusSquare className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Post Update</p>
                  <p className="text-[11px] text-slate-600">
                    Share photos, clips, or announcements live
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleSelectComposerMode('huddle')}
                className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center gap-3 text-left transition"
              >
                <span className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Add 24h Huddle</p>
                  <p className="text-[11px] text-slate-600">
                    Quick photo, clip, or status visible for 24 hours
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleSelectComposerMode('reel')}
                className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 flex items-center gap-3 text-left transition"
              >
                <span className="w-10 h-10 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">Upload Skill</p>
                  <p className="text-[11px] text-slate-300">
                    Vertical 9:16 sports clip up to 60s
                  </p>
                </div>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {globalCreatePostOpen && (
        <Suspense fallback={null}>
          <LazyCreatePostModal
            open={globalCreatePostOpen}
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
                  'Skill published!',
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

import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { computeSmartTabScrollLeft } from '../../utils/smartTabScroll.ts';
import { useStreamsListQuery } from '../../hooks/queries/useMatchesQueries.ts';

export const HOME_QUICK_NAV_PATHS = new Set([
  '/',
  '/live',
  '/tournaments',
  '/teams',
  '/players',
  '/academies',
  '/leaderboards',
]);

export function isHomeQuickNavPath(pathname: string): boolean {
  return HOME_QUICK_NAV_PATHS.has(pathname);
}

interface CustomerQuickNavBarProps {
  onPrefetchRoute?: (path: string) => void;
  forceShow?: boolean;
  activePathOverride?: string;
}

export const CustomerQuickNavBar = memo(function CustomerQuickNavBar({
  onPrefetchRoute,
  forceShow = false,
  activePathOverride,
}: CustomerQuickNavBarProps) {
  const location = useLocation();
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const navRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});

  const activePath = activePathOverride ?? (forceShow ? '/' : location.pathname);
  const shouldShow = forceShow || HOME_QUICK_NAV_PATHS.has(location.pathname);

  const streamsQuery = useStreamsListQuery(undefined, shouldShow);
  const anyLiveMatchActive = useMemo(
    () => Boolean(streamsQuery.data?.some((s) => s.status === 'LIVE')),
    [streamsQuery.data],
  );

  const items = useMemo(
    () => [
      { to: '/', label: t('home.forYou', 'For You'), isForYou: true },
      { to: '/live', label: t('home.liveNow', 'Live Now'), showLiveDot: true },
      { to: '/tournaments', label: t('nav.tournaments', 'Tournaments') },
      { to: '/teams', label: t('nav.teams', 'Teams') },
      { to: '/players', label: t('nav.players', 'Players') },
      { to: '/academies', label: t('nav.academies', 'Academy') },
      { to: '/leaderboards', label: t('nav.leaderboards', 'Leaderboard') },
    ],
    [t],
  );

  const scrollItemIntoContext = useCallback(
    (toPath: string, smooth = true) => {
      const container = navRef.current;
      if (!container) return;

      const renderedElements: HTMLElement[] = [];
      let activeIndex = -1;
      for (const item of items) {
        const el = itemRefs.current[item.to];
        if (!el) continue;
        if (item.to === toPath) activeIndex = renderedElements.length;
        renderedElements.push(el);
      }

      const targetScroll = computeSmartTabScrollLeft(container, renderedElements, activeIndex);
      if (targetScroll === null) return;

      container.scrollTo({
        left: targetScroll,
        behavior: smooth ? 'smooth' : 'auto',
      });
    },
    [items],
  );

  // Recalculate after route / active tab style / item changes
  useEffect(() => {
    if (!shouldShow) return;
    const rafId = window.requestAnimationFrame(() => {
      scrollItemIntoContext(activePath, true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activePath, shouldShow, scrollItemIntoContext]);

  // Recalculate when container dimensions change (resize / orientation change)
  useEffect(() => {
    if (!shouldShow) return;
    const container = navRef.current;
    if (!container) return;

    const handleResize = () => {
      scrollItemIntoContext(activePath, false);
    };

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(handleResize);
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activePath, shouldShow, scrollItemIntoContext]);

  if (!shouldShow) return null;

  const activePillClass =
    'min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white border border-[#FF6B00] text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 shadow-md shadow-orange-600/15 cursor-pointer transition-all active:scale-[.97] inline-flex items-center gap-1.5';

  const inactivePillClass = `min-h-[38px] px-3.5 py-1.5 rounded-full border text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all active:scale-[.97] shadow-sm ${
    isDarkArena
      ? 'bg-[#111726] border-white/15 hover:border-white/30 text-slate-100'
      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
  }`;

  return (
    <div className="w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2.5 md:pt-4">
      <nav
        ref={navRef}
        aria-label="Quick section navigation"
        className="relative flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5 scroll-smooth touch-pan-x"
      >
        {items.map((item) => {
          const isActive = activePath === item.to;

          if (item.isForYou && activePath === '/') {
            return (
              <button
                key={item.to}
                ref={(el) => {
                  itemRefs.current[item.to] = el;
                }}
                type="button"
                aria-current="page"
                onClick={() => {
                  scrollItemIntoContext(item.to, true);
                  document
                    .getElementById('for-you-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={activePillClass}
              >
                {item.label}
              </button>
            );
          }

          return (
            <Link
              key={item.to}
              ref={(el) => {
                itemRefs.current[item.to] = el;
              }}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                // Route change effect measures the updated active pill width and smoothly scrolls
                if (isActive) {
                  scrollItemIntoContext(item.to, true);
                }
              }}
              onPointerEnter={() => onPrefetchRoute?.(item.to)}
              onTouchStart={() => onPrefetchRoute?.(item.to)}
              className={isActive ? activePillClass : inactivePillClass}
            >
              <span>{item.label}</span>
              {item.showLiveDot && anyLiveMatchActive && (
                <span
                  className={`w-2 h-2 rounded-full animate-pulse ${
                    isActive ? 'bg-white' : 'bg-[#EF4444]'
                  }`}
                  aria-label="Live matches active"
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
});

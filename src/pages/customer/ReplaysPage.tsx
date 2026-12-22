import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, PlaySquare, Search, X } from 'lucide-react';
import type { LiveStreamData } from '../../types/index.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { usePreferredSport, useSpoilerFreeMode } from '../../utils/viewerPreferences.ts';
import { getCachedViewerData, setCachedViewerData } from '../../utils/viewerCache.ts';
import { hapticLight } from '../../utils/haptics.ts';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useReplaysListQuery } from '../../hooks/queries/useMatchesQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function ReplaysPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;
  const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();
  const { isDarkArena } = useCustomerTheme();
  const { t } = useLanguage();

  const { preferredSport, setPreferredSport } = usePreferredSport();
  const sportFilter = preferredSport === 'ALL' ? '' : preferredSport;
  const setSportFilter = (next: string) => {
    hapticLight();
    setPreferredSport(next || 'ALL');
  };
  const [search, setSearch] = useState('');
  const [errorDismissed, setErrorDismissed] = useState(false);

  const cacheKey = `replays_list_v1_${sportFilter || 'ALL'}`;
  const cachedReplays = useMemo(
    () => (isAuthenticated ? getCachedViewerData<LiveStreamData[]>(cacheKey, 5 * 60 * 1000) : null),
    [isAuthenticated, cacheKey]
  );

  const replaysQuery = useReplaysListQuery(
    false,
    sportFilter,
    !authLoading && isAuthenticated
  );

  useEffect(() => {
    if (isAuthenticated && replaysQuery.data) {
      setCachedViewerData(cacheKey, replaysQuery.data);
    }
  }, [isAuthenticated, replaysQuery.data, cacheKey]);

  const replays = isAuthenticated ? replaysQuery.data || cachedReplays || [] : [];
  const loading = authLoading || (isAuthenticated && replaysQuery.isPending && !replays.length && !replaysQuery.data);
  const error =
    !errorDismissed && isAuthenticated && replaysQuery.isError
      ? extractApiError(replaysQuery.error, 'Unable to load replays.')
      : null;

  const loadReplays = useCallback(async () => {
    if (!isAuthenticated) return;
    setErrorDismissed(false);
    await replaysQuery.refetch();
  }, [isAuthenticated, replaysQuery]);

  usePullToRefresh(loadReplays);
  useScrollRestoration(`replays:${sportFilter}`, { ready: !loading });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return replays;
    return replays.filter((r) => (
      (r.matchTitle || '').toLowerCase().includes(q) ||
      (r.teamAName || '').toLowerCase().includes(q) ||
      (r.teamBName || '').toLowerCase().includes(q) ||
      (r.tournamentName || '').toLowerCase().includes(q) ||
      (r.replayDescription || '').toLowerCase().includes(q)
    ));
  }, [replays, search]);

  const hasActiveFilters = Boolean(sportFilter || search.trim());

  return (
    <div className="w-full mx-auto px-3 sm:px-6 lg:px-[2em] py-3.5 sm:py-6 pb-24 space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1
            className={`font-display text-xl sm:text-3xl font-bold tracking-tight ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            {t('replays.title', 'Verified Match Replays')}
          </h1>
          <p
            className={`text-xs sm:text-sm mt-0.5 sm:mt-1 ${
              isDarkArena ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {t('replays.subtitle', 'Watch full-match YouTube replays paired with preserved final scoreboards & key highlights.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              toggleSpoilerFree();
            }}
            aria-pressed={spoilerFree}
            className={`min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              spoilerFree
                ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                : isDarkArena
                  ? 'bg-[#121927] border-white/15 text-slate-200 hover:bg-white/10'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {spoilerFree ? (
              <EyeOff className="w-4 h-4 text-orange-100" />
            ) : (
              <Eye className={`w-4 h-4 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`} />
            )}
            <span>{t('replays.spoilerFree', 'Spoiler-Free')}: {spoilerFree ? 'ON' : 'OFF'}</span>
          </button>

          {isAuthenticated && (
            <div className="relative flex-1 sm:flex-initial min-w-[160px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('replays.searchPlaceholder', 'Search replays...')}
                className={`min-h-[42px] pl-9 pr-8 py-1.5 text-sm border rounded-xl w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                  isDarkArena
                    ? 'bg-[#121927] border-white/15 text-white placeholder:text-slate-400'
                    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                }`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear replay search"
                  className={`absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                    isDarkArena ? 'text-slate-400 hover:bg-white/10' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {isAuthenticated && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            aria-pressed={sportFilter === ''}
            onClick={() => setSportFilter('')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
              sportFilter === ''
                ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                : isDarkArena
                  ? 'bg-[#121927] text-slate-200 border-white/10 hover:bg-white/10'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t('common.allSports', 'All Sports')}
          </button>
          {SPORT_OPTIONS.map((sp) => (
            <button
              key={sp}
              type="button"
              aria-pressed={sportFilter === sp}
              onClick={() => setSportFilter(sp)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                sportFilter === sp
                  ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                  : isDarkArena
                    ? 'bg-[#121927] text-slate-200 border-white/10 hover:bg-white/10'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {sp}
            </button>
          ))}
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setErrorDismissed(true)} />

      {authLoading || loading ? (
        <CardGridSkeleton count={6} />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={<Lock className="w-6 h-6 text-[#FF6B00]" />}
          title={t('replays.signInTitle', 'Sign in required for Match Replays')}
          description="Sign in with your MaidanLive account to watch full-match replays and jump to timestamped match highlights."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/login?next=%2Freplays"
                className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-xl bg-[#FF6B00] text-white text-sm font-semibold hover:bg-[#EA580C]"
              >
                {t('nav.signIn', 'Sign In')}
              </Link>
              <Link
                to="/register?next=%2Freplays"
                className={`min-h-[42px] inline-flex items-center px-5 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  isDarkArena
                    ? 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                    : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                }`}
              >
                {t('auth.createAccount', 'Create Account')}
              </Link>
            </div>
          }
        />
      ) : !isOnline && replays.length === 0 ? (
        <OfflineState onRetry={() => void loadReplays()} />
      ) : error && replays.length === 0 ? (
        <ErrorState message={error} onRetry={() => void loadReplays()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={<PlaySquare className="w-6 h-6" />}
          title={
            hasActiveFilters
              ? t('replays.noMatchesFound', 'No replays match your filters')
              : t('replays.emptyTitle', 'No replays published yet')
          }
          description={
            hasActiveFilters
              ? 'Clear your search or switch sports to explore all published replays.'
              : 'Only verified, available YouTube replays published by admins appear here.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSportFilter('');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer"
              >
                {t('common.clearFilters', 'Clear Filters')}
              </button>
            ) : (
              <Link
                to="/live"
                className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C]"
              >
                {t('replays.browseLive', 'Browse Live Matches')}
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((stream) => (
            <div key={stream.id} className="space-y-1.5">
              <StreamCard
                stream={stream}
                to={`/live/${stream.id}?mode=replay`}
                useReplayThumbnail
              />
              {stream.replayDescription && !spoilerFree && (
                <p
                  className={`text-xs px-1 line-clamp-2 ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {stream.replayDescription}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


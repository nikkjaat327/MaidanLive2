import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Film, Lock, PlaySquare, Search, X } from 'lucide-react';
import type { LiveStreamData } from '../../types/index.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { usePreferredSport, useSpoilerFreeMode } from '../../utils/viewerPreferences.ts';
import { getCachedViewerData, setCachedViewerData } from '../../utils/viewerCache.ts';
import { hapticLight } from '../../utils/haptics.ts';
import { scrollTabIntoSmartView } from '../../utils/smartTabScroll.ts';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useReplaysListQuery, useStreamsListQuery } from '../../hooks/queries/useMatchesQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

type ArchiveTab = 'highlights' | 'replays';

function parseTab(raw: string | null): ArchiveTab {
  if (raw === 'highlights' || raw === 'completed') return 'highlights';
  return 'replays';
}

export function ReplaysPage() {
  const isOnline = useOnlineStatus();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseTab(searchParams.get('tab'));
  const setActiveTab = (next: ArchiveTab) => {
    hapticLight();
    setSearchParams({ tab: next }, { replace: true });
  };

  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;
  const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();
  const { isDarkArena } = useCustomerTheme();
  const { t, language } = useLanguage();
  const isHi = language === 'hi';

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
  const cachedStreams = useMemo(
    () => getCachedViewerData<LiveStreamData[]>('home_streams_v1'),
    []
  );

  const replaysQuery = useReplaysListQuery(
    false,
    sportFilter,
    !authLoading && isAuthenticated
  );
  const streamsQuery = useStreamsListQuery();

  useEffect(() => {
    if (isAuthenticated && replaysQuery.data) {
      setCachedViewerData(cacheKey, replaysQuery.data);
    }
  }, [isAuthenticated, replaysQuery.data, cacheKey]);

  const replays = isAuthenticated ? replaysQuery.data || cachedReplays || [] : [];
  const allStreams = streamsQuery.data || cachedStreams || [];

  const matchesSportAndQuery = useCallback(
    (r: LiveStreamData) => {
      if (sportFilter && r.gameName !== sportFilter && r.score?.sportType !== sportFilter) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        (r.matchTitle || '').toLowerCase().includes(q) ||
        (r.teamAName || '').toLowerCase().includes(q) ||
        (r.teamBName || '').toLowerCase().includes(q) ||
        (r.tournamentName || '').toLowerCase().includes(q) ||
        (r.replayDescription || '').toLowerCase().includes(q)
      );
    },
    [sportFilter, search]
  );

  const completedList = useMemo(() => {
    return allStreams
      .filter((s) => s.status === 'ENDED')
      .sort((a, b) => {
        const aTime = new Date(a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0).getTime() || 0;
        const bTime = new Date(b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0).getTime() || 0;
        return bTime - aTime;
      });
  }, [allStreams]);

  const highlightsList = useMemo(() => {
    const merged = new Map<string, LiveStreamData>();
    for (const r of replays) merged.set(r.id, r);
    for (const c of completedList) {
      if (!merged.has(c.id)) merged.set(c.id, c);
    }
    return Array.from(merged.values()).sort((a, b) => {
      const aTime = new Date(a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0).getTime() || 0;
      const bTime = new Date(b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0).getTime() || 0;
      return bTime - aTime;
    });
  }, [replays, completedList]);

  const filteredReplays = useMemo(
    () => replays.filter(matchesSportAndQuery),
    [replays, matchesSportAndQuery]
  );
  const filteredHighlights = useMemo(
    () => highlightsList.filter(matchesSportAndQuery),
    [highlightsList, matchesSportAndQuery]
  );

  const activeItems = activeTab === 'highlights' ? filteredHighlights : filteredReplays;

  const loading =
    activeTab === 'replays'
      ? authLoading || (isAuthenticated && replaysQuery.isPending && !replays.length && !replaysQuery.data)
      : (streamsQuery.isPending && allStreams.length === 0) &&
        (authLoading || (isAuthenticated && replaysQuery.isPending && !replays.length));

  const error =
    !errorDismissed && activeTab === 'replays' && isAuthenticated && replaysQuery.isError
      ? extractApiError(replaysQuery.error, isHi ? 'रीप्ले लोड नहीं हो सके।' : 'Unable to load replays.')
      : !errorDismissed && activeTab !== 'replays' && streamsQuery.isError && allStreams.length === 0
        ? extractApiError(streamsQuery.error, isHi ? 'मैच लोड नहीं हो सके।' : 'Unable to load matches.')
        : null;

  const loadAll = useCallback(async () => {
    setErrorDismissed(false);
    await Promise.all([
      streamsQuery.refetch(),
      isAuthenticated ? replaysQuery.refetch() : Promise.resolve(),
    ]);
  }, [isAuthenticated, replaysQuery, streamsQuery]);

  usePullToRefresh(loadAll);
  useScrollRestoration(`replays:${activeTab}:${sportFilter}`, { ready: !loading });

  const hasActiveFilters = Boolean(sportFilter || search.trim());
  const requiresAuthEmpty = activeTab === 'replays' && !isAuthenticated;

  const headingTitle =
    activeTab === 'highlights'
      ? isHi ? 'हाइलाइट्स' : 'Highlights'
      : t('replays.title', 'Verified Match Replays');

  const headingSubtitle =
    activeTab === 'highlights'
      ? isHi
        ? 'हाल के मैचों के हाइलाइट्स, फाइनल स्कोरकार्ड और उपलब्ध रीप्ले।'
        : 'Recent match highlights, preserved final scoreboards, and published replays.'
      : t('replays.subtitle', 'Watch full-match YouTube replays paired with preserved final scoreboards & key highlights.');

  return (
    <div className="w-full mx-auto px-3 sm:px-6 lg:px-[2em] py-3.5 sm:py-6 pb-24 space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1
            className={`font-display text-xl sm:text-3xl font-bold tracking-tight ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            {headingTitle}
          </h1>
          <p
            className={`text-xs sm:text-sm mt-0.5 sm:mt-1 ${
              isDarkArena ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {headingSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {!requiresAuthEmpty && (
            <div className="relative flex-1 sm:flex-initial min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('replays.searchPlaceholder', 'Search matches...')}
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
                  aria-label="Clear search"
                  className={`absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                    isDarkArena ? 'text-slate-400 hover:bg-white/10' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              hapticLight();
              toggleSpoilerFree();
            }}
            aria-pressed={spoilerFree}
            aria-label={`${t('replays.spoilerFree', 'Spoiler-Free')}: ${spoilerFree ? 'ON' : 'OFF'}`}
            title={`${t('replays.spoilerFree', 'Spoiler-Free')}: ${spoilerFree ? 'ON' : 'OFF'}`}
            className={`min-h-[42px] min-w-[42px] h-[42px] w-[42px] ml-auto sm:ml-0 inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]/50 ${
              spoilerFree
                ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                : isDarkArena
                  ? 'bg-[#121927] border-white/15 text-slate-200 hover:bg-white/10'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {spoilerFree ? (
              <EyeOff className="w-[18px] h-[18px] text-white" />
            ) : (
              <Eye className={`w-[18px] h-[18px] ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`} />
            )}
          </button>
        </div>
      </div>

      {/* Section Tabs: Highlights | Replays */}
      <div
        role="tablist"
        aria-label="Match archive sections"
        className={`flex items-center gap-5 border-b overflow-x-auto no-scrollbar scroll-smooth touch-pan-x ${
          isDarkArena ? 'border-white/10' : 'border-slate-200'
        }`}
      >
        {(
          [
            {
              id: 'highlights' as const,
              label: isHi ? 'हाइलाइट्स' : 'Highlights',
              count: filteredHighlights.length,
              icon: Film,
            },
            {
              id: 'replays' as const,
              label: t('home.replays', 'Replays'),
              count: isAuthenticated ? filteredReplays.length : null,
              icon: PlaySquare,
            },
          ] as const
        ).map(({ id, label, count, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={(e) => {
                setActiveTab(id);
                scrollTabIntoSmartView(e.currentTarget);
              }}
              className={`min-h-[42px] pb-2.5 inline-flex items-center gap-1.5 border-b-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]/40 rounded-t-md ${
                active
                  ? 'border-[#FF6B00] text-[#FF6B00]'
                  : isDarkArena
                    ? 'border-transparent text-slate-400 hover:text-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
              {typeof count === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                    active
                      ? 'bg-[#FF6B00]/15 text-[#FF6B00]'
                      : isDarkArena
                        ? 'bg-white/10 text-slate-300'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!requiresAuthEmpty && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x pb-0.5">
          <button
            type="button"
            aria-pressed={sportFilter === ''}
            onClick={(e) => {
              setSportFilter('');
              scrollTabIntoSmartView(e.currentTarget);
            }}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]/40 ${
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
              onClick={(e) => {
                setSportFilter(sp);
                scrollTabIntoSmartView(e.currentTarget);
              }}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]/40 ${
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

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : requiresAuthEmpty ? (
        <EmptyState
          icon={<Lock className="w-6 h-6 text-[#FF6B00]" />}
          title={t('replays.signInTitle', 'Sign in required for Match Replays')}
          description="Sign in with your MaidanLive account to watch full-match replays and jump to timestamped match highlights."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/login?next=%2Freplays%3Ftab%3Dreplays"
                className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-xl bg-[#FF6B00] text-white text-sm font-semibold hover:bg-[#EA580C]"
              >
                {t('nav.signIn', 'Sign In')}
              </Link>
              <Link
                to="/register?next=%2Freplays%3Ftab%3Dreplays"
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
      ) : !isOnline && activeItems.length === 0 ? (
        <OfflineState onRetry={() => void loadAll()} />
      ) : error && activeItems.length === 0 ? (
        <ErrorState message={error} onRetry={() => void loadAll()} />
      ) : activeItems.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={activeTab === 'highlights' ? <Film className="w-6 h-6" /> : <PlaySquare className="w-6 h-6" />}
          title={
            hasActiveFilters
              ? t('replays.noMatchesFound', 'No matches found for your filters')
              : activeTab === 'highlights'
                ? isHi
                  ? 'अभी कोई हाइलाइट उपलब्ध नहीं है'
                  : 'No match highlights available yet'
                : t('replays.emptyTitle', 'No replays published yet')
          }
          description={
            hasActiveFilters
              ? 'Clear your search or switch sports to explore all available matches.'
              : activeTab === 'highlights'
                ? isHi
                  ? 'मैच समाप्त होने पर हाइलाइट्स और रीप्ले यहाँ दिखेंगे।'
                  : 'Finished match highlights and replays will appear here automatically.'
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
          {activeItems.map((stream) => {
            const useReplayLink =
              activeTab === 'replays' ||
              (activeTab === 'highlights' && (stream.replayVideoId || stream.replayPublished));
            const targetUrl = useReplayLink ? `/live/${stream.id}?mode=replay` : `/live/${stream.id}`;

            return (
              <div key={stream.id} className="space-y-1.5">
                <StreamCard
                  stream={stream}
                  to={targetUrl}
                  useReplayThumbnail={Boolean(useReplayLink)}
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
            );
          })}
        </div>
      )}
    </div>
  );
}


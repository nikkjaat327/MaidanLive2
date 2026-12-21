import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, PlaySquare, Search } from 'lucide-react';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { usePreferredSport, useSpoilerFreeMode } from '../../utils/viewerPreferences.ts';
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
  const { t } = useLanguage();

  const { preferredSport, setPreferredSport } = usePreferredSport();
  const sportFilter = preferredSport === 'ALL' ? '' : preferredSport;
  const setSportFilter = (next: string) => setPreferredSport(next || 'ALL');
  const [search, setSearch] = useState('');
  const [errorDismissed, setErrorDismissed] = useState(false);

  const replaysQuery = useReplaysListQuery(
    false,
    sportFilter,
    !authLoading && isAuthenticated
  );

  const replays = isAuthenticated ? replaysQuery.data || [] : [];
  const loading = authLoading || (isAuthenticated && replaysQuery.isPending && !replaysQuery.data);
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

  const filtered = replays.filter((r) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (r.matchTitle || '').toLowerCase().includes(q) ||
      (r.teamAName || '').toLowerCase().includes(q) ||
      (r.teamBName || '').toLowerCase().includes(q) ||
      (r.tournamentName || '').toLowerCase().includes(q) ||
      (r.replayDescription || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {t('replays.title', 'Verified Match Replays')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t('replays.subtitle', 'Watch full-match YouTube replays paired with preserved final scoreboards & key highlights.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={toggleSpoilerFree}
            aria-pressed={spoilerFree}
            className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              spoilerFree
                ? 'bg-[#EA580C] border-[#EA580C] text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {spoilerFree ? (
              <EyeOff className="w-4 h-4 text-orange-100" />
            ) : (
              <Eye className="w-4 h-4 text-slate-500" />
            )}
            <span>{t('replays.spoilerFree', 'Spoiler-Free')}: {spoilerFree ? 'ON' : 'OFF'}</span>
          </button>

          {isAuthenticated && (
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('replays.searchPlaceholder', 'Search replays...')}
                className="min-h-[44px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-full sm:w-56"
              />
            </div>
          )}
        </div>
      </div>

      {isAuthenticated && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSportFilter('')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${
              sportFilter === ''
                ? 'bg-[#EA580C] text-white border-[#EA580C]'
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
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${
                sportFilter === sp
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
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
          icon={<Lock className="w-6 h-6 text-[#EA580C]" />}
          title={t('replays.signInTitle', 'Sign in required for Match Replays')}
          description="Sign in with your MaidanLive account to watch full-match replays and jump to timestamped match highlights."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/login?next=%2Freplays"
                className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-orange-700"
              >
                {t('nav.signIn', 'Sign In')}
              </Link>
              <Link
                to="/register?next=%2Freplays"
                className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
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
          title={t('replays.emptyTitle', 'No replays published yet')}
          description="Only verified, available YouTube replays published by admins appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((stream) => (
            <div key={stream.id} className="space-y-1.5">
              <StreamCard
                stream={stream}
                to={`/live/${stream.id}?mode=replay`}
                useReplayThumbnail
              />
              {stream.replayDescription && !spoilerFree && (
                <p className="text-xs text-slate-600 px-1 line-clamp-2">{stream.replayDescription}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

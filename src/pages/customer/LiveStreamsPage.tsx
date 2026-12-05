import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Lock, Radio, Search } from 'lucide-react';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { LiveStreamData } from '../../types/index.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { MatchStatusBadge } from '../../components/common/MatchStatusBadge.tsx';
import { NearMeControl } from '../../components/common/NearMeControl.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { getCachedViewerData, setCachedViewerData } from '../../utils/viewerCache.ts';
import { useStreamsListQuery } from '../../hooks/queries/useMatchesQueries.ts';
import { useFollowingFeedQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import {
  isNearMeActivePref,
  useNearMePreference,
  useNearMeRanked,
} from '../../utils/locationPref.ts';

export function LiveStreamsPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;

  const cachedStreams = useMemo(() => getCachedViewerData<LiveStreamData[]>('live_streams_list_v1'), []);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'ENDED'>('ALL');
  const [sportFilter, setSportFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  const [errorDismissed, setErrorDismissed] = useState(false);

  const streamsQuery = useStreamsListQuery();
  const followingQuery = useFollowingFeedQuery(Boolean(customerUser));

  const streams = streamsQuery.data || cachedStreams || [];
  const followedMatches = useMemo(() => {
    if (!customerUser || !followingQuery.data) return [];
    return [
      ...(followingQuery.data.liveMatches || []),
      ...(followingQuery.data.upcomingMatches || []).slice(0, 4),
    ];
  }, [customerUser, followingQuery.data]);

  const loading = streamsQuery.isPending && streams.length === 0;
  const error =
    !errorDismissed && streamsQuery.isError && streams.length === 0
      ? extractApiError(streamsQuery.error, 'Failed to load live streams.')
      : null;

  useEffect(() => {
    if (streamsQuery.data) {
      setCachedViewerData('live_streams_list_v1', streamsQuery.data);
    }
  }, [streamsQuery.data]);

  const fetchStreams = useCallback(async () => {
    setErrorDismissed(false);
    await Promise.all([
      streamsQuery.refetch(),
      customerUser ? followingQuery.refetch() : Promise.resolve(),
    ]);
  }, [streamsQuery, followingQuery, customerUser]);

  usePullToRefresh(fetchStreams);
  useScrollRestoration(`live_streams:${statusFilter}:${sportFilter}`, { ready: !loading });

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) {
        void streamsQuery.refetch();
      }
      hasConnectedOnce = true;
    };

    socket.on('connect', handleConnect);
    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
    };
  }, [streamsQuery]);

  const filteredBase = useMemo(
    () =>
      streams.filter((s) => {
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        if (sportFilter !== 'ALL' && s.gameName !== sportFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const hay = [s.matchTitle, s.teamAName, s.teamBName, s.tournamentName, s.location, s.gameName]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [streams, statusFilter, sportFilter, search]
  );

  const getStreamGeoTarget = useCallback((s: LiveStreamData) => {
    const venueObj = typeof s.venueId === 'object' && s.venueId ? s.venueId : null;
    return {
      lat: venueObj?.latitude ?? null,
      lng: venueObj?.longitude ?? null,
      locationText: s.location || (venueObj ? `${venueObj.name} ${venueObj.city}` : ''),
    };
  }, []);

  const filteredEntries = useNearMeRanked(filteredBase, nearMePref, getStreamGeoTarget).ranked;

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Live &amp; Scheduled Broadcasts
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Select any stream to watch the YouTube Live feed with instant score updates.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teams, match, location..."
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
      </div>

      {/* Followed Teams Quick Ticker */}
      {followedMatches.length > 0 && (
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
          {followedMatches.map((fm) => {
            const fmId = fm.id || fm._id;
            const liveObj = streams.find((s) => (s.id || s._id) === fmId);
            const activeScore = liveObj?.score || fm.score;
            return (
              <Link
                key={`live-fol-${fm.id}`}
                to={`/live/${fm.id}`}
                className="min-w-[220px] shrink-0 bg-white border border-slate-200 hover:border-orange-300 rounded-xl px-3 py-2 flex flex-col gap-1 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-bold text-[#EA580C]">
                    <Heart className="w-3 h-3" />
                    <span>{fm.gameName || 'Followed'}</span>
                  </span>
                  <MatchStatusBadge stream={liveObj || fm} score={activeScore} compact />
                </div>
                <p className="text-xs font-bold text-slate-900 truncate">
                  {fm.matchTitle || `${fm.teamAName || 'Team A'} vs ${fm.teamBName || 'Team B'}`}
                </p>
                {activeScore && (
                  <p className="font-mono tabular-nums text-[11px] text-slate-600">
                    {activeScore.teamAScore} - {activeScore.teamBScore}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 max-w-full">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
            {(['ALL', 'LIVE', 'UPCOMING', 'ENDED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All Streams' : st === 'LIVE' ? 'Live Now' : st === 'UPCOMING' ? 'Upcoming' : 'Ended'}
              </button>
            ))}
          </div>
          <NearMeControl compact defaultCityHint={customerUser?.city || ''} />
          {isNearMeActive && (
            <span className="text-[11px] text-slate-500">
              Sorted near to far{nearMePref.radiusKm ? ` · ${nearMePref.radiusKm} km` : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSportFilter('ALL')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              sportFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Sports
          </button>
          {SPORT_OPTIONS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSportFilter(sp)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                sportFilter === sp
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sp}
            </button>
          ))}
        </div>
      </div>

      {!authLoading && !isAuthenticated && (
        <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-800">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-slate-200">
              Sign in is required to play live streams, match highlights, and full replays.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login?next=%2Flive"
              className="min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold hover:bg-orange-600"
            >
              Sign In
            </Link>
            <Link
              to="/register?next=%2Flive"
              className="min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-white text-xs font-semibold hover:bg-white/20"
            >
              Create Account
            </Link>
          </div>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setErrorDismissed(true)} />

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && streams.length === 0 ? (
        <OfflineState onRetry={() => void fetchStreams()} />
      ) : error && streams.length === 0 ? (
        <ErrorState message={error} onRetry={() => void fetchStreams()} />
      ) : filteredEntries.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={<Radio className="w-6 h-6" />}
          title="No streams match your filters"
          description="Try clearing your search query, Near Me radius, or switching to All Streams."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEntries.map(({ item: stream, distanceKm }) => (
            <StreamCard
              key={stream.id}
              stream={stream}
              to={`/live/${stream.id}`}
              distanceKm={distanceKm}
            />
          ))}
        </div>
      )}
    </div>
  );
}

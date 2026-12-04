import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Lock, Radio, Search } from 'lucide-react';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { LiveStreamData } from '../../types/index.ts';
import { liveStreamService } from '../../services/liveStream/liveStreamService.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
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
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import {
  getCachedViewerData,
  pickFresherScore,
  setCachedViewerData,
} from '../../utils/viewerCache.ts';

export function LiveStreamsPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;
  const [followedMatches, setFollowedMatches] = useState<LiveStreamData[]>([]);

  const cachedStreams = getCachedViewerData<LiveStreamData[]>('live_streams_list_v1');
  const [streams, setStreams] = useState<LiveStreamData[]>(() => cachedStreams || []);
  const [loading, setLoading] = useState(() => !cachedStreams);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'ENDED'>('ALL');
  const [sportFilter, setSportFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const lastSyncAtRef = useRef<number>(0);

  const fetchStreams = useCallback(async () => {
    try {
      const [data, followingFeed] = await Promise.all([
        liveStreamService.listStreams(),
        customerUser ? engagementService.getFollowingFeed().catch(() => null) : Promise.resolve(null),
      ]);
      lastSyncAtRef.current = Date.now();
      setStreams((prev) => {
        if (prev.length === 0) return data;
        const prevMap = new Map(prev.map((s) => [s.id || s._id, s]));
        return data.map((incoming) => {
          const existing = prevMap.get(incoming.id || incoming._id);
          if (!existing?.score || !incoming.score) return incoming;
          return {
            ...incoming,
            score: pickFresherScore(existing.score, incoming.score) || incoming.score,
          };
        });
      });
      if (followingFeed) {
        setFollowedMatches([
          ...(followingFeed.liveMatches || []),
          ...(followingFeed.upcomingMatches || []).slice(0, 4),
        ]);
      } else {
        setFollowedMatches([]);
      }
      setCachedViewerData('live_streams_list_v1', data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load live streams.'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, customerUser]);

  usePullToRefresh(fetchStreams);

  useEffect(() => {
    fetchStreams();
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();

    const matchStreamId = (s: LiveStreamData, targetId?: string) =>
      Boolean(targetId && (s.id === targetId || s._id === targetId));

    const handleStreamStarted = (started: LiveStreamData & { streamId?: string }) => {
      const targetId = started?.id || started?._id || started?.streamId;
      if (!targetId) {
        void fetchStreams();
        return;
      }
      setStreams((prev) => {
        const exists = prev.some((s) => matchStreamId(s, targetId));
        if (!exists) {
          void fetchStreams();
          return started.broadcastPublished === false ? prev : [{ ...started, id: targetId }, ...prev];
        }
        return prev.map((s) =>
          matchStreamId(s, targetId)
            ? { ...s, ...started, score: started.score ?? s.score }
            : s
        );
      });
      setFollowedMatches((prev) =>
        prev.map((m) =>
          matchStreamId(m, targetId)
            ? { ...m, ...started, score: started.score ?? m.score }
            : m
        )
      );
    };

    const handleStreamUpdated = (updated: LiveStreamData & { streamId?: string }) => {
      const targetId = updated?.id || updated?._id || updated?.streamId;
      if (!targetId) return;
      const patch = (s: LiveStreamData) =>
        matchStreamId(s, targetId) ? { ...s, ...updated, score: updated.score ?? s.score } : s;
      setStreams((prev) => prev.map(patch));
      setFollowedMatches((prev) => prev.map(patch));
    };

    const handleStreamEnded = (ended: LiveStreamData & { streamId?: string }) => {
      const targetId = ended?.id || ended?._id || ended?.streamId;
      if (!targetId) return;
      const patchEnded = (s: LiveStreamData): LiveStreamData =>
        matchStreamId(s, targetId)
          ? {
              ...s,
              ...ended,
              status: 'ENDED',
              broadcastPublished: false,
              broadcastPhase: 'BROADCAST_ENDED',
              score:
                ended.score ??
                (s.score && s.score.matchStatus === 'Live'
                  ? { ...s.score, matchStatus: 'Completed' }
                  : s.score),
            }
          : s;
      setStreams((prev) => prev.map(patchEnded));
      setFollowedMatches((prev) => prev.map(patchEnded));
    };

    const handleStreamDeleted = (deleted: { id?: string; _id?: string; streamId?: string }) => {
      const targetId = deleted?.id || deleted?._id || deleted?.streamId;
      if (!targetId) return;
      setStreams((prev) => prev.filter((s) => !matchStreamId(s, targetId)));
      setFollowedMatches((prev) => prev.filter((s) => !matchStreamId(s, targetId)));
    };

    const updateScore = (payload: { streamId: string; score: any }) => {
      if (!payload?.streamId || !payload?.score) return;
      const patchScore = (s: LiveStreamData) =>
        matchStreamId(s, payload.streamId) ? { ...s, score: payload.score } : s;
      setStreams((prev) => prev.map(patchScore));
      setFollowedMatches((prev) => prev.map(patchScore));
    };

    let hasConnectedOnce = socket.connected;
    const handleConnect = () => {
      if (hasConnectedOnce) {
        void fetchStreams();
      }
      hasConnectedOnce = true;
    };

    const handleVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncAtRef.current > 2000
      ) {
        void fetchStreams();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('live:started', handleStreamStarted);
    socket.on('live:updated', handleStreamUpdated);
    socket.on('live:ended', handleStreamEnded);
    socket.on('live:deleted', handleStreamDeleted);
    socket.on('score:updated', updateScore);
    socket.on('score:event:created', updateScore);
    socket.on('kabaddi:state', updateScore);
    socket.on('score:undo', updateScore);
    socket.on('score:reset', updateScore);
    socket.on('match:result:declared', updateScore);
    socket.on('match:result:updated', updateScore);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
      socket.off('live:started', handleStreamStarted);
      socket.off('live:updated', handleStreamUpdated);
      socket.off('live:ended', handleStreamEnded);
      socket.off('live:deleted', handleStreamDeleted);
      socket.off('score:updated', updateScore);
      socket.off('score:event:created', updateScore);
      socket.off('kabaddi:state', updateScore);
      socket.off('score:undo', updateScore);
      socket.off('score:reset', updateScore);
      socket.off('match:result:declared', updateScore);
      socket.off('match:result:updated', updateScore);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [fetchStreams]);

  const filtered = streams.filter((s) => {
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
  });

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

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && streams.length === 0 ? (
        <OfflineState onRetry={() => void fetchStreams()} />
      ) : error && streams.length === 0 ? (
        <ErrorState message={error} onRetry={() => void fetchStreams()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={<Radio className="w-6 h-6" />}
          title="No streams match your filters"
          description="Try clearing your search query or switching to All Streams."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((stream) => (
            <StreamCard key={stream.id} stream={stream} to={`/live/${stream.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}

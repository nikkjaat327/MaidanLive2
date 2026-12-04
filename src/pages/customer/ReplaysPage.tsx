import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, PlaySquare, Search } from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import { liveStreamService } from '../../services/liveStream/liveStreamService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { useSpoilerFreeMode } from '../../utils/viewerPreferences.ts';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';

export function ReplaysPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;
  const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();

  const [replays, setReplays] = useState<LiveStreamData[]>([]);
  const [sportFilter, setSportFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReplays = useCallback(
    async (quiet = false) => {
      if (authLoading) return;
      if (!isAuthenticated) {
        setReplays([]);
        setLoading(false);
        return;
      }
      if (!quiet) setLoading(true);
      setError(null);
      try {
        const list = await liveStreamService.listReplays(false, sportFilter || undefined);
        setReplays(list);
      } catch (err) {
        setError(extractApiError(err, 'Unable to load replays.'));
      } finally {
        setLoading(false);
      }
    },
    [sportFilter, isAuthenticated, authLoading]
  );

  usePullToRefresh(() => loadReplays(true));

  useEffect(() => {
    void loadReplays(false);
  }, [loadReplays]);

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
            Verified Match Replays
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Watch full-match YouTube replays paired with preserved final scoreboards &amp; key highlights.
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
              <EyeOff className="w-4 h-4 text-orange-400" />
            ) : (
              <Eye className="w-4 h-4 text-slate-500" />
            )}
            <span>Spoiler-Free: {spoilerFree ? 'ON' : 'OFF'}</span>
          </button>

          {isAuthenticated && (
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search replays..."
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
            All Sports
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

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {authLoading || loading ? (
        <CardGridSkeleton count={6} />
      ) : !isAuthenticated ? (
        <EmptyState
          icon={<Lock className="w-6 h-6 text-[#EA580C]" />}
          title="Sign in required for Match Replays"
          description="Sign in with your MaidanLive account to watch full-match replays and jump to timestamped match highlights."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/login?next=%2Freplays"
                className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-orange-700"
              >
                Sign In to Watch
              </Link>
              <Link
                to="/register?next=%2Freplays"
                className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                Create Account
              </Link>
            </div>
          }
        />
      ) : !isOnline && replays.length === 0 ? (
        <OfflineState onRetry={() => void loadReplays(false)} />
      ) : error && replays.length === 0 ? (
        <ErrorState message={error} onRetry={() => void loadReplays(false)} />
      ) : filtered.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={<PlaySquare className="w-6 h-6" />}
          title="No replays published yet"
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
              {stream.replayDescription && (
                <p className="text-xs text-slate-600 px-1 line-clamp-2">{stream.replayDescription}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

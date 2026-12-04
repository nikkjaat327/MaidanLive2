import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, Filter } from 'lucide-react';
import { LiveStreamData, TournamentData } from '../../types/index.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { liveStreamService } from '../../services/liveStream/liveStreamService.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { resolveMatchStatus, STANDARD_MATCH_STATUSES, StandardMatchStatus } from '../../utils/matchStatus.ts';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';

type DateRangeTab = 'all' | 'today' | 'tomorrow' | 'weekend' | 'upcoming' | 'custom';

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function CalendarPage() {
  const isOnline = useOnlineStatus();
  const [streams, setStreams] = useState<LiveStreamData[]>([]);
  const [tournaments, setTournaments] = useState<TournamentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastSyncAtRef = useRef<number>(0);

  const [dateTab, setDateTab] = useState<DateRangeTab>('all');
  const [customDate, setCustomDate] = useState(() => toLocalDateKey(new Date()));
  const [sportFilter, setSportFilter] = useState('');
  const [tournamentFilter, setTournamentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StandardMatchStatus | ''>('');

  const loadCalendar = useCallback(async () => {
    try {
      setError(null);
      const [sList, tList] = await Promise.all([
        liveStreamService.listStreams({ limit: 100 }),
        entityService.listTournaments().catch(() => [] as TournamentData[]),
      ]);
      lastSyncAtRef.current = Date.now();
      setStreams(sList);
      setTournaments(tList);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load match schedule.'));
    } finally {
      setLoading(false);
    }
  }, []);

  usePullToRefresh(loadCalendar);

  useEffect(() => {
    void loadCalendar();
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();

    const matchStreamId = (s: LiveStreamData, targetId?: string) =>
      Boolean(targetId && (s.id === targetId || s._id === targetId));

    const handleStarted = (started: LiveStreamData & { streamId?: string }) => {
      const targetId = started?.id || started?._id || started?.streamId;
      if (!targetId) {
        void loadCalendar();
        return;
      }
      setStreams((prev) => {
        const exists = prev.some((s) => matchStreamId(s, targetId));
        if (!exists) {
          void loadCalendar();
          return started.broadcastPublished === false ? prev : [{ ...started, id: targetId }, ...prev];
        }
        return prev.map((s) =>
          matchStreamId(s, targetId) ? { ...s, ...started, score: started.score ?? s.score } : s
        );
      });
    };

    const handleUpdated = (updated: LiveStreamData & { streamId?: string }) => {
      const targetId = updated?.id || updated?._id || updated?.streamId;
      if (!targetId) return;
      setStreams((prev) =>
        prev.map((s) =>
          matchStreamId(s, targetId) ? { ...s, ...updated, score: updated.score ?? s.score } : s
        )
      );
    };

    const handleEnded = (ended: LiveStreamData & { streamId?: string }) => {
      const targetId = ended?.id || ended?._id || ended?.streamId;
      if (!targetId) return;
      setStreams((prev) =>
        prev.map((s) =>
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
            : s
        )
      );
    };

    const handleDeleted = (deleted: { id?: string; _id?: string; streamId?: string }) => {
      const targetId = deleted?.id || deleted?._id || deleted?.streamId;
      if (!targetId) return;
      setStreams((prev) => prev.filter((s) => !matchStreamId(s, targetId)));
    };

    const updateScore = (payload: { streamId?: string; score?: any }) => {
      if (!payload?.streamId || !payload?.score) return;
      setStreams((prev) =>
        prev.map((s) => (matchStreamId(s, payload.streamId) ? { ...s, score: payload.score } : s))
      );
    };

    let hasConnectedOnce = socket.connected;
    const handleConnect = () => {
      if (hasConnectedOnce) void loadCalendar();
      hasConnectedOnce = true;
    };

    const handleVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncAtRef.current > 2500
      ) {
        void loadCalendar();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('live:started', handleStarted);
    socket.on('live:updated', handleUpdated);
    socket.on('live:ended', handleEnded);
    socket.on('live:deleted', handleDeleted);
    socket.on('score:updated', updateScore);
    socket.on('match:result:declared', updateScore);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
      socket.off('live:started', handleStarted);
      socket.off('live:updated', handleUpdated);
      socket.off('live:ended', handleEnded);
      socket.off('live:deleted', handleDeleted);
      socket.off('score:updated', updateScore);
      socket.off('match:result:declared', updateScore);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [loadCalendar]);

  const filteredStreams = useMemo(() => {
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowKey = toLocalDateKey(tomorrow);

    // Next Saturday & Sunday (including today if weekend)
    const weekendKeys = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + i);
      const dayOfWeek = candidate.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendKeys.add(toLocalDateKey(candidate));
      }
      if (weekendKeys.size >= 2 && dayOfWeek === 0) break;
    }

    return streams
      .filter((s) => {
        if (sportFilter && s.gameName !== sportFilter) return false;
        if (tournamentFilter && String(s.tournamentId || '') !== tournamentFilter) return false;

        const stdStatus = resolveMatchStatus(s, s.score || null);
        if (statusFilter && stdStatus !== statusFilter) return false;

        const dateSrc = s.matchDate || s.startedAt || s.createdAt;
        const parsed = dateSrc ? new Date(dateSrc) : null;
        const key = parsed && !Number.isNaN(parsed.getTime()) ? toLocalDateKey(parsed) : '';

        if (dateTab === 'today') return key === todayKey || s.status === 'LIVE';
        if (dateTab === 'tomorrow') return key === tomorrowKey;
        if (dateTab === 'weekend') return Boolean(key && weekendKeys.has(key));
        if (dateTab === 'upcoming') {
          return stdStatus === 'UPCOMING' || stdStatus === 'LIVE' || Boolean(parsed && parsed >= now);
        }
        if (dateTab === 'custom') return key === customDate;
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.matchDate || a.startedAt || a.createdAt).getTime();
        const tb = new Date(b.matchDate || b.startedAt || b.createdAt).getTime();
        return tb - ta;
      });
  }, [streams, dateTab, customDate, sportFilter, tournamentFilter, statusFilter]);

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 inline-flex items-center gap-2.5">
          <CalendarIcon className="w-6 h-6 text-[#EA580C]" />
          <span>Match Calendar &amp; Schedule</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Browse live, upcoming, and scheduled matches by day, sport, or tournament.
        </p>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {/* Date Range Quick Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all' as const, label: 'All Dates' },
          { id: 'today' as const, label: 'Today' },
          { id: 'tomorrow' as const, label: 'Tomorrow' },
          { id: 'weekend' as const, label: 'This Weekend' },
          { id: 'upcoming' as const, label: 'Upcoming' },
          { id: 'custom' as const, label: 'Pick Date' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDateTab(tab.id)}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              dateTab === tab.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}

        {dateTab === 'custom' && (
          <input
            type="date"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
          />
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <Filter className="w-3.5 h-3.5" />
          <span>Filter:</span>
        </span>

        <select
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value)}
          className="min-h-[38px] px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
        >
          <option value="">All Sports</option>
          {SPORT_OPTIONS.map((sp) => (
            <option key={sp} value={sp}>
              {sp}
            </option>
          ))}
        </select>

        <select
          value={tournamentFilter}
          onChange={(e) => setTournamentFilter(e.target.value)}
          className="min-h-[38px] px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg max-w-[220px]"
        >
          <option value="">All Tournaments</option>
          {tournaments.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StandardMatchStatus | '')}
          className="min-h-[38px] px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
        >
          <option value="">All Match Statuses</option>
          {STANDARD_MATCH_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        {(sportFilter || tournamentFilter || statusFilter || dateTab !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSportFilter('');
              setTournamentFilter('');
              setStatusFilter('');
              setDateTab('all');
            }}
            className="text-xs font-semibold text-[#EA580C] hover:underline ml-auto"
          >
            Reset Filters
          </button>
        )}
      </div>

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && streams.length === 0 ? (
        <OfflineState onRetry={() => void loadCalendar()} />
      ) : error && streams.length === 0 ? (
        <ErrorState message={error} onRetry={() => void loadCalendar()} />
      ) : filteredStreams.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={<CalendarIcon className="w-6 h-6" />}
          title="No matches match your schedule filters"
          description="Try switching the date range or clearing the sport/tournament filters."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStreams.map((s) => (
            <StreamCard key={s.id} stream={s} to={`/live/${s.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}

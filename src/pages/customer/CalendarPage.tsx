import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, Calendar as CalendarIcon, Filter, RefreshCw } from 'lucide-react';
import type { LiveStreamData, TournamentData } from '../../types/index.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { getCachedViewerData, setCachedViewerData } from '../../utils/viewerCache.ts';
import { hapticLight } from '../../utils/haptics.ts';
import { resolveMatchStatus, STANDARD_MATCH_STATUSES, StandardMatchStatus } from '../../utils/matchStatus.ts';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useStreamsListQuery } from '../../hooks/queries/useMatchesQueries.ts';
import { useTournamentsListQuery } from '../../hooks/queries/useTournamentsQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

type DateRangeTab = 'all' | 'today' | 'tomorrow' | 'weekend' | 'upcoming' | 'custom';

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function CalendarPage() {
  const isOnline = useOnlineStatus();
  const { isDarkArena } = useCustomerTheme();
  const { t, language } = useLanguage();
  const isHi = language === 'hi';
  const { customerUser } = useAuth();

  const [dateTab, setDateTab] = useState<DateRangeTab>('all');
  const [customDate, setCustomDate] = useState(() => toLocalDateKey(new Date()));
  const [sportFilter, setSportFilter] = useState('');
  const [tournamentFilter, setTournamentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StandardMatchStatus | ''>('');

  const [errorDismissed, setErrorDismissed] = useState(false);
  const [remindedIds, setRemindedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('maidanlive_reminders_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!customerUser) return;
    engagementService
      .getReminders()
      .then((res) => {
        setRemindedIds(res.remindedStreamIds);
        try {
          window.localStorage.setItem('maidanlive_reminders_v1', JSON.stringify(res.remindedStreamIds));
        } catch {
          // ignore
        }
      })
      .catch(() => {});
  }, [customerUser]);

  const handleToggleReminder = useCallback(
    async (streamId: string) => {
      hapticLight();
      const has = remindedIds.includes(streamId);
      const next = has ? remindedIds.filter((x) => x !== streamId) : [streamId, ...remindedIds];
      setRemindedIds(next);
      try {
        window.localStorage.setItem('maidanlive_reminders_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      if (customerUser) {
        try {
          const res = await engagementService.toggleReminder('match', streamId);
          setRemindedIds(res.remindedStreamIds);
        } catch {
          // keep optimistic local state
        }
      }
    },
    [customerUser, remindedIds]
  );

  const cachedStreams = useMemo(
    () =>
      getCachedViewerData<LiveStreamData[]>('calendar_streams_v1', 5 * 60 * 1000) ||
      getCachedViewerData<LiveStreamData[]>('live_streams_list_v1', 5 * 60 * 1000),
    []
  );
  const cachedTournaments = useMemo(
    () => getCachedViewerData<TournamentData[]>('calendar_tournaments_v1', 10 * 60 * 1000),
    []
  );

  const streamsQuery = useStreamsListQuery({ limit: 100 });
  const tournamentsQuery = useTournamentsListQuery();

  useEffect(() => {
    if (streamsQuery.data) {
      setCachedViewerData('calendar_streams_v1', streamsQuery.data);
    }
  }, [streamsQuery.data]);

  useEffect(() => {
    if (tournamentsQuery.data) {
      setCachedViewerData('calendar_tournaments_v1', tournamentsQuery.data);
    }
  }, [tournamentsQuery.data]);

  const streams = streamsQuery.data || cachedStreams || [];
  const tournaments = tournamentsQuery.data || cachedTournaments || [];
  const loading = streamsQuery.isPending && !streams.length && !streamsQuery.data;
  const error =
    !errorDismissed && streamsQuery.isError
      ? extractApiError(streamsQuery.error, 'Unable to load match schedule.')
      : null;

  const loadCalendar = useCallback(async () => {
    setErrorDismissed(false);
    await Promise.all([streamsQuery.refetch(), tournamentsQuery.refetch()]);
  }, [streamsQuery, tournamentsQuery]);

  usePullToRefresh(loadCalendar);
  useScrollRestoration(`calendar:${dateTab}:${sportFilter}:${statusFilter}`, { ready: !loading });

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) void streamsQuery.refetch();
      hasConnectedOnce = true;
    };

    socket.on('connect', handleConnect);
    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
    };
  }, [streamsQuery]);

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

  const hasActiveFilters = Boolean(
    sportFilter || tournamentFilter || statusFilter || dateTab !== 'all'
  );

  const resetAllFilters = () => {
    hapticLight();
    setSportFilter('');
    setTournamentFilter('');
    setStatusFilter('');
    setDateTab('all');
  };

  return (
    <div className="w-full mx-auto px-3 sm:px-6 lg:px-[2em] py-3.5 sm:py-6 pb-24 space-y-4 sm:space-y-5">
      <div>
        <h1
          className={`font-display text-xl sm:text-3xl font-bold tracking-tight inline-flex items-center gap-2 ${
            isDarkArena ? 'text-white' : 'text-slate-900'
          }`}
        >
          <CalendarIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[#FF6B00] shrink-0" />
          <span>{t('calendar.title', 'Match Calendar & Schedule')}</span>
        </h1>
        <p
          className={`text-xs sm:text-sm mt-0.5 sm:mt-1 ${
            isDarkArena ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {t('calendar.subtitle', 'Browse live, upcoming, and scheduled matches by day, sport, or tournament.')}
        </p>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setErrorDismissed(true)} />

      {/* Date Range Quick Tabs (horizontal scroll on narrow phones) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
        {[
          { id: 'all' as const, label: t('calendar.allDates', 'All Dates') },
          { id: 'today' as const, label: t('calendar.today', 'Today') },
          { id: 'tomorrow' as const, label: t('calendar.tomorrow', 'Tomorrow') },
          { id: 'weekend' as const, label: t('calendar.weekend', 'This Weekend') },
          { id: 'upcoming' as const, label: t('calendar.upcoming', 'Upcoming') },
          { id: 'custom' as const, label: t('calendar.pickDate', 'Pick Date') },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={dateTab === tab.id}
            onClick={() => {
              hapticLight();
              setDateTab(tab.id);
            }}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              dateTab === tab.id
                ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                : isDarkArena
                  ? 'bg-[#121927] text-slate-200 border-white/10 hover:bg-white/10'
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
            aria-label="Choose schedule date"
            className={`min-h-[38px] px-3 py-1.5 text-xs border rounded-xl shrink-0 ${
              isDarkArena
                ? 'bg-[#121927] border-white/15 text-white [color-scheme:dark]'
                : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
        )}
      </div>

      {/* Filters Bar */}
      <div
        className={`border rounded-xl p-3 sm:p-3.5 flex flex-wrap items-center gap-2.5 sm:gap-3 ${
          isDarkArena
            ? 'bg-[#121927] border-white/10'
            : 'bg-white border-slate-200'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
            isDarkArena ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <Filter className="w-3.5 h-3.5 text-[#FF6B00]" />
          <span>Filter:</span>
        </span>

        <select
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value)}
          aria-label="Filter by sport"
          className={`min-h-[38px] px-3 py-1.5 text-xs border rounded-lg ${
            isDarkArena
              ? 'bg-[#0B111E] border-white/15 text-slate-100'
              : 'bg-slate-50 border-slate-300 text-slate-900'
          }`}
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
          aria-label="Filter by tournament"
          className={`min-h-[38px] px-3 py-1.5 text-xs border rounded-lg max-w-[200px] sm:max-w-[220px] ${
            isDarkArena
              ? 'bg-[#0B111E] border-white/15 text-slate-100'
              : 'bg-slate-50 border-slate-300 text-slate-900'
          }`}
        >
          <option value="">All Tournaments</option>
          {tournaments.map((tr) => (
            <option key={tr.id} value={tr.id}>
              {tr.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StandardMatchStatus | '')}
          aria-label="Filter by match status"
          className={`min-h-[38px] px-3 py-1.5 text-xs border rounded-lg ${
            isDarkArena
              ? 'bg-[#0B111E] border-white/15 text-slate-100'
              : 'bg-slate-50 border-slate-300 text-slate-900'
          }`}
        >
          <option value="">All Match Statuses</option>
          {STANDARD_MATCH_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        {tournamentsQuery.isError && (
          <button
            type="button"
            onClick={() => void tournamentsQuery.refetch()}
            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${
              isDarkArena
                ? 'border-amber-400/30 bg-amber-500/10 text-amber-300'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry tournaments</span>
          </button>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-[#FF6B00] hover:underline ml-auto cursor-pointer"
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
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetAllFilters}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/live"
                className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C]"
              >
                Browse Live Matches
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredStreams.map((s) => {
            const isReminded = remindedIds.includes(s.id);
            return (
              <div key={s.id} className="relative">
                <StreamCard stream={s} to={`/live/${s.id}`} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleToggleReminder(s.id);
                  }}
                  aria-label={isReminded ? (isHi ? 'रिमाइंडर हटाएँ' : 'Remove reminder') : (isHi ? 'रिमाइंडर सेट करें' : 'Remind me')}
                  title={isReminded ? (isHi ? 'रिमाइंडर चालू है' : 'Reminder set') : (isHi ? 'मुझे याद दिलाएँ' : 'Remind me')}
                  className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-md transition cursor-pointer ${
                    isReminded
                      ? 'bg-[#FF6B00] border-white/80 text-white shadow-md'
                      : 'bg-black/55 border-white/25 text-white hover:bg-black/75'
                  }`}
                >
                  {isReminded ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


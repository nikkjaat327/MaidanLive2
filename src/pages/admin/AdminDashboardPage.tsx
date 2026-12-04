import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Building2,
  ClipboardCheck,
  HeartPulse,
  PlaySquare,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { extractApiError } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { ListSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { AdminQuickStatsWidget } from '../../components/admin/AdminQuickStatsWidget.tsx';
import { AdminRecentPlayerRegistrationsTable } from '../../components/admin/AdminRecentPlayerRegistrationsTable.tsx';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useAdminDashboardQuery } from '../../hooks/queries/useAdminQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';

export function AdminDashboardPage() {
  const { adminId } = useViewerScope();
  const queryClient = useQueryClient();
  const dashboardQuery = useAdminDashboardQuery(adminId, Boolean(adminId));
  const stats = dashboardQuery.data?.stats ?? null;
  const activity = dashboardQuery.data?.recentActivity ?? [];
  const recentPlayerRegistrations =
    dashboardQuery.data?.recentPlayerRegistrations ??
    dashboardQuery.data?.stats?.recentPlayerRegistrations ??
    [];
  const loading = dashboardQuery.isLoading && !dashboardQuery.data;
  const [dismissedError, setDismissedError] = useState(false);
  const error =
    !dismissedError && dashboardQuery.isError
      ? extractApiError(dashboardQuery.error, 'Failed to load dashboard statistics.')
      : null;
  const setError = useCallback((val: string | null) => {
    if (val === null) setDismissedError(true);
  }, []);

  const loadStats = useCallback(async () => {
    if (!adminId) return;
    setDismissedError(false);
    await queryClient.invalidateQueries({
      queryKey: queryKeys.adminDashboard(adminId),
    });
  }, [adminId, queryClient]);

  usePullToRefresh(loadStats);
  useScrollRestoration('admin-dashboard', { ready: !loading });

  const cards = [
    { label: 'Total Streams', value: stats?.totalStreams ?? 0, icon: Radio, accent: 'text-slate-900' },
    { label: 'Currently Live', value: stats?.liveStreams ?? 0, icon: Radio, accent: 'text-red-600' },
    { label: 'Ended Streams', value: stats?.endedStreams ?? 0, icon: Radio, accent: 'text-slate-700' },
    { label: 'Published Replays', value: stats?.publishedReplays ?? 0, icon: PlaySquare, accent: 'text-emerald-700' },
    { label: 'Tournaments', value: stats?.tournamentsCount ?? 0, icon: Trophy, accent: 'text-slate-900' },
    { label: 'Teams', value: stats?.teamsCount ?? 0, icon: Users, accent: 'text-slate-900' },
    { label: 'Players', value: stats?.playersCount ?? 0, icon: UserCheck, accent: 'text-slate-900' },
    { label: 'Upcoming Streams', value: stats?.upcomingStreams ?? 0, icon: Radio, accent: 'text-amber-700' },
  ];

  const quickActions = [
    {
      to: '/admin/tournaments',
      label: 'Create Tournament',
      desc: 'Launch cups with saved templates',
      icon: Trophy,
      tone: 'text-[#EA580C]',
    },
    {
      to: '/admin/live-streams',
      label: 'Broadcasts & Streams',
      desc: 'Schedule YouTube or MediaMTX feeds',
      icon: Radio,
      tone: 'text-red-600',
    },
    {
      to: '/admin/scoreboard',
      label: 'Live Score Console',
      desc: 'Score matches & post commentary',
      icon: SlidersHorizontal,
      tone: 'text-emerald-600',
    },
    {
      to: '/admin/match-health',
      label: 'Match Health Monitor',
      desc: 'Verify stream & scorer sync status',
      icon: HeartPulse,
      tone: 'text-rose-600',
    },
    {
      to: '/admin/registrations',
      label: 'Registration Queue',
      desc: 'Approve captain squad submissions',
      icon: ClipboardCheck,
      tone: 'text-amber-600',
    },
    {
      to: '/admin/teams',
      label: 'Teams & Squads',
      desc: 'Manage participating club rosters',
      icon: Users,
      tone: 'text-sky-600',
    },
    {
      to: '/admin/players',
      label: 'Players & Eligibility',
      desc: 'Verify players & age eligibility',
      icon: UserCheck,
      tone: 'text-indigo-600',
    },
    {
      to: '/admin/player-registrations',
      label: 'Player ID Approvals',
      desc: 'Review athlete KYC & Verified IDs',
      icon: ShieldCheck,
      tone: 'text-orange-600',
    },
    {
      to: '/admin/academies',
      label: 'Sports Academies',
      desc: 'Approve, review or manage all academies',
      icon: Building2,
      tone: 'text-blue-600',
    },
    {
      to: '/admin/sponsors',
      label: 'Sponsors & Overlays',
      desc: 'Configure tournament & live banners',
      icon: Award,
      tone: 'text-purple-600',
    },
    {
      to: '/broadcast/overlay?section=events',
      label: 'Event Animations (Pro)',
      desc: 'JioHotstar / PKL stingers, styles & positions',
      icon: Sparkles,
      tone: 'text-cyan-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Broadcast Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live database metrics across streams, scoreboards, tournaments, and rosters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/live-streams"
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 whitespace-nowrap"
          >
            <Radio className="w-4 h-4" />
            <span>Manage Live Streams</span>
          </Link>
          <Link
            to="/admin/scoreboard"
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Live Score Control</span>
          </Link>
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {/* Quick Stats Widget: Active Tournament Registrations & Participating Teams */}
      <AdminQuickStatsWidget
        quickStats={stats?.quickStats}
        loading={loading}
        fallbackTeamsCount={stats?.teamsCount ?? 0}
        fallbackTournamentsCount={stats?.tournamentsCount ?? 0}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{card.label}</span>
                <Icon className="w-4 h-4 text-slate-400" />
              </div>
              <p className={`font-mono tabular-nums text-2xl sm:text-3xl font-bold ${card.accent}`}>
                {loading ? '—' : card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Summary Table: Last 5 Player Registration Entries */}
      <AdminRecentPlayerRegistrationsTable
        rows={recentPlayerRegistrations}
        loading={loading}
      />

      {/* Quick Actions Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Quick Operations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className="bg-white border border-slate-200 rounded-xl p-4 hover:border-[#EA580C] transition-colors flex items-start gap-3"
              >
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 shrink-0">
                  <Icon className={`w-4 h-4 ${act.tone}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{act.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{act.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Admin Audit Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Admin Activity</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {activity.length} event{activity.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="p-4">
            <ListSkeleton count={4} />
          </div>
        ) : activity.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No administrative actions recorded yet. Start a stream or create a tournament to begin.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activity.map((item) => (
              <div
                key={item._id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {item.action}{' '}
                    {item.details && (
                      <span className="font-normal text-slate-600">· {item.details}</span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.actorName} ({item.actorRole}) · {item.resourceType}
                  </p>
                </div>
                <span className="text-xs text-slate-400 font-mono tabular-nums shrink-0">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

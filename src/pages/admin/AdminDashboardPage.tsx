import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowUpRight,
  Award,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  HeartPulse,
  PlaySquare,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";

import { extractApiError } from "../../services/api/httpClient.ts";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { ListSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { AdminQuickStatsWidget } from "../../components/admin/AdminQuickStatsWidget.tsx";
import { AdminRecentPlayerRegistrationsTable } from "../../components/admin/AdminRecentPlayerRegistrationsTable.tsx";
import { usePullToRefresh } from "../../context/PullToRefreshContext.tsx";
import { queryKeys } from "../../cache/queryKeys.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import { useAdminDashboardQuery } from "../../hooks/queries/useAdminQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";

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
      ? extractApiError(
          dashboardQuery.error,
          "Failed to load dashboard statistics.",
        )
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
  useScrollRestoration("admin-dashboard", { ready: !loading });

  // Dashboard statistics
  const cards = [
    {
      label: "Total Streams",
      value: stats?.totalStreams ?? 0,
      icon: Radio,
      iconBg: "bg-slate-100",
      iconColor: "text-slate-600",
      valueColor: "text-slate-900",
    },
    {
      label: "Currently Live",
      value: stats?.liveStreams ?? 0,
      icon: Activity,
      iconBg: "bg-red-50",
      iconColor: "text-red-600",
      valueColor: "text-red-600",
      live: true,
    },
    {
      label: "Ended Streams",
      value: stats?.endedStreams ?? 0,
      icon: Radio,
      iconBg: "bg-slate-100",
      iconColor: "text-slate-500",
      valueColor: "text-slate-800",
    },
    {
      label: "Published Replays",
      value: stats?.publishedReplays ?? 0,
      icon: PlaySquare,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      valueColor: "text-emerald-700",
    },
    {
      label: "Tournaments",
      value: stats?.tournamentsCount ?? 0,
      icon: Trophy,
      iconBg: "bg-orange-50",
      iconColor: "text-orange-600",
      valueColor: "text-slate-900",
    },
    {
      label: "Teams",
      value: stats?.teamsCount ?? 0,
      icon: Users,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      valueColor: "text-slate-900",
    },
    {
      label: "Players",
      value: stats?.playersCount ?? 0,
      icon: UserCheck,
      iconBg: "bg-indigo-50",
      iconColor: "text-indigo-600",
      valueColor: "text-slate-900",
    },
    {
      label: "Upcoming Streams",
      value: stats?.upcomingStreams ?? 0,
      icon: CalendarDays,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
      valueColor: "text-slate-900",
    },
  ];

  // Existing navigation destinations are unchanged.
  const quickActions = [
    {
      to: "/admin/tournaments",
      label: "Create Tournament",
      desc: "Launch and manage tournaments",
      icon: Trophy,
      tone: "text-orange-600",
      bg: "bg-orange-50",
    },
    {
      to: "/admin/live-streams",
      label: "Broadcasts & Streams",
      desc: "Schedule and manage live feeds",
      icon: Radio,
      tone: "text-red-600",
      bg: "bg-red-50",
    },
    {
      to: "/admin/scoreboard",
      label: "Live Score Console",
      desc: "Update scores and commentary",
      icon: SlidersHorizontal,
      tone: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      to: "/admin/match-health",
      label: "Match Health Monitor",
      desc: "Monitor stream and scorer status",
      icon: HeartPulse,
      tone: "text-rose-600",
      bg: "bg-rose-50",
    },
    {
      to: "/admin/registrations",
      label: "Registration Queue",
      desc: "Review team registrations",
      icon: ClipboardCheck,
      tone: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      to: "/admin/teams",
      label: "Teams & Squads",
      desc: "Manage clubs and team rosters",
      icon: Users,
      tone: "text-sky-600",
      bg: "bg-sky-50",
    },
    {
      to: "/admin/players",
      label: "Players & Eligibility",
      desc: "Manage player profiles and eligibility",
      icon: UserCheck,
      tone: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      to: "/admin/player-registrations",
      label: "Player ID Approvals",
      desc: "Verify athlete IDs and documents",
      icon: ShieldCheck,
      tone: "text-orange-600",
      bg: "bg-orange-50",
    },
    {
      to: "/admin/academies",
      label: "Sports Academies",
      desc: "Review and manage academies",
      icon: Building2,
      tone: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      to: "/admin/sponsors",
      label: "Sponsors & Overlays",
      desc: "Manage sponsor banners and overlays",
      icon: Award,
      tone: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      to: "/broadcast/overlay?section=events",
      label: "Event Animations",
      desc: "Configure broadcast animations and styles",
      icon: Sparkles,
      tone: "text-cyan-600",
      bg: "bg-cyan-50",
      pro: true,
    },
  ];

  return (
    <div className="min-h-full space-y-6 sm:space-y-7 pb-8">
      {/* Dashboard Header */}
      <section className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-1.5 w-1.5 rounded-full bg-orange-500" />
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600">
              MaidanLive Administration
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Broadcast Overview
          </h1>

          <p className="text-sm text-slate-500 mt-1.5 max-w-2xl">
            Manage tournaments, live broadcasts, scoreboards and participating
            teams from one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/scoreboard"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Live Score Control
          </Link>

          <Link
            to="/admin/live-streams"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 shadow-sm shadow-red-200 transition-all"
          >
            <Radio className="w-4 h-4" />
            Manage Live Streams
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Error Message */}
      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError(null)}
      />

      {/* Quick Stats Widget */}
      <section>
        <AdminQuickStatsWidget
          quickStats={stats?.quickStats}
          loading={loading}
          fallbackTeamsCount={stats?.teamsCount ?? 0}
          fallbackTournamentsCount={stats?.tournamentsCount ?? 0}
        />
      </section>

      {/* Main Statistics */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Platform Statistics
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Overview of your broadcasting platform
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <Activity className="w-3.5 h-3.5" />
            Dashboard metrics
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className={`group relative overflow-hidden rounded-2xl border bg-white p-3.5 sm:p-5 transition-all duration-200 hover:shadow-md ${
                  card.live
                    ? "border-red-100 hover:border-red-200"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconBg}`}
                  >
                    <Icon className={`h-4 w-4 ${card.iconColor}`} />
                  </div>

                  {card.live && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                      LIVE
                    </span>
                  )}

                  {!card.live && (
                    <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-slate-500" />
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-xs sm:text-sm font-medium text-slate-500">
                    {card.label}
                  </p>

                  <p
                    className={`mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${card.valueColor}`}
                  >
                    {loading ? "—" : card.value.toLocaleString()}
                  </p>
                </div>

                {card.live && (
                  <div className="absolute bottom-0 left-0 h-[3px] w-full bg-red-100">
                    <div className="h-full w-1/3 bg-red-500 rounded-r-full" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Player Registrations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Recent Player Registrations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest athlete registration activity
            </p>
          </div>

          <Link
            to="/admin/player-registrations"
            className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 whitespace-nowrap"
          >
            View all
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <AdminRecentPlayerRegistrationsTable
            rows={recentPlayerRegistrations}
            loading={loading}
          />
        </div>
      </section>

      {/* Quick Operations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Quick Operations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Access your administration tools
            </p>
          </div>

          <span className="text-xs font-medium text-slate-400">
            {quickActions.length} tools
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon;

            return (
              <Link
                key={act.to}
                to={act.to}
                className="group relative flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:border-orange-200 hover:shadow-md hover:shadow-slate-200/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${act.bg} transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon className={`h-5 w-5 ${act.tone}`} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <p className="text-sm font-bold text-slate-800 group-hover:text-orange-700 transition-colors">
                      {act.label}
                    </p>

                    {act.pro && (
                      <span className="rounded-md bg-gradient-to-r from-cyan-50 to-blue-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-cyan-700">
                        Pro
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {act.desc}
                  </p>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-orange-500" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Admin Activity */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100">
              <Clock3 className="h-4 w-4 text-slate-600" />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Recent Admin Activity
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest administrative actions
              </p>
            </div>
          </div>

          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600">
            {activity.length} events
          </span>
        </div>

        {loading ? (
          <div className="p-4">
            <ListSkeleton count={4} />
          </div>
        ) : activity.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
              <Activity className="h-5 w-5 text-slate-400" />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-slate-800">
              No activity yet
            </h3>

            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              Administrative actions will appear here when you start managing
              tournaments and broadcasts.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activity.map((item) => (
              <div
                key={item._id}
                className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                    <CheckCircle2 className="h-4 w-4 text-slate-500" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">
                      {item.action}{" "}
                      {item.details && (
                        <span className="font-normal text-slate-500">
                          · {item.details}
                        </span>
                      )}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {item.actorName} ({item.actorRole})
                      <span className="mx-1.5 text-slate-300">•</span>
                      {item.resourceType}
                    </p>
                  </div>
                </div>

                <span className="pl-11 text-[11px] font-medium tabular-nums text-slate-400 sm:pl-0 sm:text-right">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}

        {activity.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-2.5">
            <p className="text-[11px] text-slate-400">
              Showing recent administrative activity
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ExternalLink,
  Lock,
  Radio,
  RefreshCw,
  Shield,
  Signal,
  SlidersHorizontal,
  Trophy,
  Video,
  Wifi,
  WifiOff,
  Users,
  MonitorPlay,
  Activity,
  CircleDot,
} from "lucide-react";

import { obsStudioService } from "../../services/obs/obsStudioService.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import type {
  BroadcasterDashboardMatchItem,
  BroadcasterDashboardPayload,
} from "../../types/obs.ts";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { TableSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { usePullToRefresh } from "../../context/PullToRefreshContext.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";

function MatchRowCard({
  item,
  completed = false,
}: {
  item: BroadcasterDashboardMatchItem;
  completed?: boolean;
}) {
  const obsConnected = item.obsConnectionStatus === "CONNECTED";

  const statusStyles =
    item.status === "LIVE"
      ? "bg-red-500/10 text-red-400 border-red-500/30"
      : item.status === "UPCOMING"
      ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
      : "bg-slate-800 text-slate-400 border-slate-700";

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30] transition-all duration-200 hover:border-slate-700 hover:shadow-xl hover:shadow-black/10">
      {/* Match top information */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            {/* Status indicators */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${statusStyles}`}
              >
                {item.status === "LIVE" && (
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                )}
                {item.status}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                  obsConnected
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                    : "bg-slate-800 text-slate-400 border-slate-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    obsConnected ? "bg-emerald-400" : "bg-slate-500"
                  }`}
                />
                OBS {item.obsConnectionStatus}
              </span>

              {item.obsStreamActive && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white">
                  <Radio className="h-3 w-3" />
                  ON AIR
                </span>
              )}

              {item.adminOverrideLocked && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-red-800/60 bg-red-950/40 px-2.5 py-1 text-[10px] font-bold text-red-300">
                  <Lock className="h-3 w-3" />
                  OVERRIDE LOCK
                </span>
              )}
            </div>

            {/* Match title */}
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {item.tournamentName || item.gameName || "Standalone Match"}
              </p>

              <h3 className="text-base sm:text-lg font-bold text-white leading-snug break-words">
                {item.matchTitle}
              </h3>
            </div>

            {/* Match metadata */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-orange-400" />
                <span>
                  <strong className="text-slate-200">
                    {item.connectedCameraCount}
                  </strong>
                  {" / "}
                  {item.totalCameraCount} cameras
                </span>
              </span>

              {item.activeObsScene && (
                <span className="inline-flex items-center gap-1.5">
                  <MonitorPlay className="h-3.5 w-3.5 text-blue-400" />
                  Scene:
                  <strong className="text-slate-200">
                    {item.activeObsScene}
                  </strong>
                </span>
              )}

              {item.activeControllerName && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-emerald-400" />
                  Controller:
                  <strong className="text-slate-200">
                    {item.activeControllerName}
                  </strong>
                </span>
              )}

              {item.matchDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5" />
                  {new Date(item.matchDate).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </div>
          </div>

          {/* Desktop action */}
          <Link
            to={`/broadcaster/control-room/${item.id}`}
            className="hidden sm:inline-flex shrink-0 items-center justify-center gap-2 min-h-10 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-orange-950/20 transition-all hover:bg-orange-500 hover:shadow-orange-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C30]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Open Control Room
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Camera connectivity */}
        <div className="mt-4 border-t border-slate-800 pt-3">
          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Camera Connectivity</span>
            <span className="text-slate-300">
              {item.connectedCameraCount} connected
            </span>
          </div>

          <div className="flex h-1.5 overflow-hidden rounded-full bg-slate-800">
            {item.totalCameraCount > 0 && (
              <div
                className="rounded-full bg-emerald-500 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    (item.connectedCameraCount / item.totalCameraCount) * 100,
                  )}%`,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile action */}
      <div className="border-t border-slate-800 bg-slate-950/30 p-3 sm:hidden">
        <Link
          to={`/broadcaster/control-room/${item.id}`}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-orange-500"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Open Broadcast Control Room
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

export function BroadcasterDashboardPage() {
  const isOnline = useOnlineStatus();

  const [data, setData] = useState<BroadcasterDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (quiet = false) => {
    try {
      if (!quiet) setLoading(true);
      else setRefreshing(true);

      setError(null);

      const res = await obsStudioService.getBroadcasterDashboard();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, "Failed to load Broadcaster Dashboard."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  const refreshBroadcasterDashboard = useCallback(async () => {
    await loadDashboard(true);
  }, [loadDashboard]);

  usePullToRefresh(refreshBroadcasterDashboard);

  const liveMatches = (data?.matches || []).filter((m) => m.status === "LIVE");

  const upcomingMatches = (data?.matches || []).filter(
    (m) => m.status === "UPCOMING",
  );

  const completedMatches = (data?.matches || [])
    .filter((m) => m.status === "ENDED")
    .slice(0, 12);

  const metrics = data
    ? [
        {
          label: "Assigned Tournaments",
          value: data.summary.assignedTournaments,
          description: data.scope.allAccess
            ? "Full organizational access"
            : `${data.summary.authorizedMatchIdsCount} authorized matches`,
          icon: Trophy,
          color: "text-orange-400",
          bg: "bg-orange-500/10",
        },
        {
          label: "Live Matches",
          value: data.summary.liveMatches,
          description: `${data.summary.upcomingMatches} upcoming · ${data.summary.completedMatches} completed`,
          icon: Radio,
          color: "text-red-400",
          bg: "bg-red-500/10",
          live: true,
        },
        {
          label: "OBS Connections",
          value: data.summary.connectedObsCount,
          description: "Verified OBS Studio sessions",
          icon: MonitorPlay,
          color: "text-emerald-400",
          bg: "bg-emerald-500/10",
        },
        {
          label: "Connected Cameras",
          value: data.summary.connectedCamerasTotal,
          description: "Across authorized matches",
          icon: Camera,
          color: "text-blue-400",
          bg: "bg-blue-500/10",
        },
      ]
    : [];

  return (
    <div className="min-h-full space-y-6 sm:space-y-7 pb-8 text-slate-100">
      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#17243B] via-[#111C30] to-[#0F172A] p-4 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/20 bg-orange-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-orange-400">
                <Activity className="h-3 w-3" />
                Broadcaster Workspace
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                  isOnline
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                    : "border-red-500/20 bg-red-500/10 text-red-400"
                }`}
              >
                {isOnline ? (
                  <Wifi className="h-3 w-3" />
                ) : (
                  <WifiOff className="h-3 w-3" />
                )}
                {isOnline ? "Internet Connected" : "Offline"}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Broadcast Command Center
            </h1>

            <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-400">
              Manage your assigned matches, monitor OBS Studio, check camera
              connections and access your live production control rooms.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing || loading}
            className="relative inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-bold text-white transition-all hover:border-slate-600 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Refreshing..." : "Refresh Dashboard"}
          </button>
        </div>
      </section>

      {/* Error */}
      {data && (
        <FeedbackBanner
          type="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {/* ================================================= */}
      {/* LOADING / ERROR */}
      {/* ================================================= */}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-[#111C30]"
              />
            ))}
          </div>
          <TableSkeleton rows={5} />
        </div>
      ) : !data ? (
        !isOnline ? (
          <OfflineState
            onRetry={() => loadDashboard(false)}
            className="!bg-[#0F172A] !border-slate-800 [&_h3]:!text-white [&_p]:!text-slate-400"
          />
        ) : (
          <ErrorState
            title="Unable to load Broadcaster Dashboard"
            message={error || "Please try again in a moment."}
            onRetry={() => loadDashboard(false)}
            className="!bg-[#0F172A] !border-red-900/50 [&_h3]:!text-white [&_p]:!text-slate-400"
          />
        )
      ) : (
        <>
          {/* ================================================= */}
          {/* PERFORMANCE OVERVIEW */}
          {/* ================================================= */}

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Production Overview
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your current broadcasting statistics
                </p>
              </div>

              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Overview
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {metrics.map((metric) => {
                const Icon = metric.icon;

                return (
                  <div
                    key={metric.label}
                    className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30] p-3.5 sm:p-5 transition-all hover:border-slate-700 hover:bg-[#152239]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.bg}`}
                      >
                        <Icon className={`h-5 w-5 ${metric.color}`} />
                      </div>

                      {metric.live && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2 py-1 text-[9px] font-bold text-red-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                          LIVE
                        </span>
                      )}
                    </div>

                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-400">
                        {metric.label}
                      </p>

                      <p
                        className={`mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${
                          metric.live ? "text-red-400" : "text-white"
                        }`}
                      >
                        {metric.value.toLocaleString()}
                      </p>

                      <p className="mt-1 text-[10px] sm:text-[11px] leading-relaxed text-slate-500">
                        {metric.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ================================================= */}
          {/* LIVE PRODUCTION STATUS */}
          {/* ================================================= */}

          <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 p-4 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
                  <Radio className="h-5 w-5 text-red-400" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-white">
                    Live Production Status
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Current OBS and match activity
                  </p>
                </div>
              </div>

              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-[10px] font-bold text-red-400">
                <CircleDot className="h-3 w-3" />
                {data.activeSessions.length} ACTIVE SESSIONS
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-800">
              <div className="p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Live Matches
                </p>
                <p className="mt-1.5 text-xl font-bold text-red-400 tabular-nums">
                  {data.summary.liveMatches}
                </p>
              </div>

              <div className="p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Upcoming
                </p>
                <p className="mt-1.5 text-xl font-bold text-amber-400 tabular-nums">
                  {data.summary.upcomingMatches}
                </p>
              </div>

              <div className="p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  OBS Connected
                </p>
                <p className="mt-1.5 text-xl font-bold text-emerald-400 tabular-nums">
                  {data.summary.connectedObsCount}
                </p>
              </div>

              <div className="p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Active Cameras
                </p>
                <p className="mt-1.5 text-xl font-bold text-blue-400 tabular-nums">
                  {data.summary.connectedCamerasTotal}
                </p>
              </div>
            </div>
          </section>

          {/* ================================================= */}
          {/* ACTIVE BROADCAST SESSIONS */}
          {/* ================================================= */}

          {data.activeSessions.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    Active Broadcast Sessions
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Broadcast sessions currently active
                  </p>
                </div>

                <span className="rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs font-bold text-red-400">
                  {data.activeSessions.length} Active
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {data.activeSessions.map((item) => (
                  <MatchRowCard key={`sess-${item.id}`} item={item} />
                ))}
              </div>
            </section>
          )}

          {/* ================================================= */}
          {/* LIVE & UPCOMING MATCHES */}
          {/* ================================================= */}

          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Video className="h-4 w-4 text-orange-400" />
                  Assigned Broadcasts
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Live and upcoming matches available to control
                </p>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-semibold">
                <span className="rounded-lg bg-red-500/10 px-2.5 py-1.5 text-red-400">
                  {liveMatches.length} Live
                </span>
                <span className="rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-amber-400">
                  {upcomingMatches.length} Upcoming
                </span>
              </div>
            </div>

            {liveMatches.length === 0 && upcomingMatches.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#111C30] p-4">
                <EmptyState
                  variant="matches"
                  title="No live or upcoming assigned matches"
                  description={
                    data.scope.allAccess
                      ? "Create a match stream in Admin → Broadcasts to start producing with OBS."
                      : "Ask a Tournament Organizer or Admin to assign you to a tournament or upcoming match."
                  }
                  className="!bg-[#0F172A] !border-slate-800 [&_h3]:!text-white [&_p]:!text-slate-400"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {[...liveMatches, ...upcomingMatches].map((item) => (
                  <MatchRowCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* ================================================= */}
          {/* TOURNAMENTS & PERMISSIONS */}
          {/* ================================================= */}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Tournament Assignments */}
            <section className="xl:col-span-7 overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30]">
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 p-4 sm:px-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10">
                    <Trophy className="h-4 w-4 text-orange-400" />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Assigned Tournaments
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Your tournament access
                    </p>
                  </div>
                </div>

                <span className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-300">
                  {data.tournaments.length}
                </span>
              </div>

              {data.tournaments.length === 0 ? (
                <div className="p-5">
                  <p className="text-xs text-slate-400">
                    No tournament assignments on record.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Tournament</th>
                        <th className="px-3 py-3">Sport</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Matches</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800/70">
                      {data.tournaments.map((t) => (
                        <tr
                          key={t.id}
                          className="transition-colors hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-3.5 font-semibold text-white">
                            {t.name}
                          </td>

                          <td className="px-3 py-3.5 text-slate-400">
                            {t.sportType}
                          </td>

                          <td className="px-3 py-3.5">
                            <span className="inline-flex rounded-md bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-300">
                              {t.status}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-white">
                            {t.matchCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-slate-800 px-4 py-3">
                <p className="text-[10px] text-slate-500">
                  Tournament access is managed by your administrator.
                </p>
              </div>
            </section>

            {/* Permissions */}
            <section className="xl:col-span-5 overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30]">
              <div className="flex items-center gap-3 border-b border-slate-800 p-4 sm:px-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10">
                  <Shield className="h-4 w-4 text-emerald-400" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-white">
                    Broadcast Permissions
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Your assigned access and privileges
                  </p>
                </div>
              </div>

              <div className="p-4">
                {data.scope.allAccess ? (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      <p className="text-sm font-bold text-emerald-300">
                        Full Broadcast Access
                      </p>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      Your administrative role grants broadcast supervision
                      access across all matches.
                    </p>
                  </div>
                ) : data.assignments.length === 0 ? (
                  <p className="text-xs leading-relaxed text-slate-400">
                    No direct BroadcastAssignment entries recorded yet.
                  </p>
                ) : (
                  <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                    {data.assignments.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/40 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wide text-white">
                            {a.scopeType} Scope
                          </span>

                          <span
                            className={`rounded-md px-2 py-1 text-[9px] font-bold ${
                              a.status === "ACTIVE"
                                ? "bg-emerald-500/10 text-emerald-400"
                                : a.status === "SUSPENDED"
                                ? "bg-amber-500/10 text-amber-400"
                                : "bg-red-500/10 text-red-400"
                            }`}
                          >
                            {a.status}
                          </span>
                        </div>

                        <div className="mt-3">
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Permissions
                          </p>

                          <div className="flex flex-wrap gap-1.5">
                            {(a.permissions || []).length > 0 ? (
                              a.permissions.map((permission) => (
                                <span
                                  key={permission}
                                  className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-medium text-slate-300"
                                >
                                  {permission}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                Standard
                              </span>
                            )}
                          </div>
                        </div>

                        {a.assignedByName && (
                          <p className="mt-3 border-t border-slate-800 pt-2 text-[10px] text-slate-500">
                            Assigned by {a.assignedByName}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* ================================================= */}
          {/* RECENTLY COMPLETED */}
          {/* ================================================= */}

          {completedMatches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Recently Completed Broadcasts
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Your recent broadcast history
                  </p>
                </div>

                <span className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-400">
                  {completedMatches.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {completedMatches.map((item) => (
                  <MatchRowCard key={`done-${item.id}`} item={item} completed />
                ))}
              </div>
            </section>
          )}

          {/* Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-slate-800 pt-4">
            <p className="text-[10px] text-slate-500">
              MaidanLive Broadcast Management
            </p>

            <div className="flex items-center gap-2 text-[10px] text-slate-500">
              <Activity className="h-3.5 w-3.5 text-emerald-500" />
              Dashboard data loaded successfully
            </div>
          </div>
        </>
      )}
    </div>
  );
}

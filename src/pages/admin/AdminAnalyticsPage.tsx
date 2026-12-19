import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowUpRight,
  Clock,
  Eye,
  Info,
  PlaySquare,
  Radio,
  RefreshCw,
  ChevronRight,
  Tv,
  Users,
} from "lucide-react";

import { ViewerAnalyticsSummary } from "../../types/index.ts";
import { platformOpsService } from "../../services/platformOps/platformOpsService.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { TableSkeleton } from "../../components/common/LoadingSkeleton.tsx";

function formatWatchDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;

  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}

function formatNumber(value: number): string {
  return (value ?? 0).toLocaleString();
}

function getStatusStyle(status: string) {
  const normalized = status?.toLowerCase() || "";

  if (normalized === "live" || normalized === "active") {
    return {
      bg: "bg-red-50",
      text: "text-red-600",
      dot: "bg-red-500",
      label: status,
    };
  }

  if (normalized === "ended" || normalized === "completed") {
    return {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      dot: "bg-emerald-500",
      label: status,
    };
  }

  if (normalized === "upcoming" || normalized === "scheduled") {
    return {
      bg: "bg-amber-50",
      text: "text-amber-700",
      dot: "bg-amber-500",
      label: status,
    };
  }

  return {
    bg: "bg-slate-100",
    text: "text-slate-600",
    dot: "bg-slate-400",
    label: status || "Unknown",
  };
}

export function AdminAnalyticsPage() {
  const [data, setData] = useState<ViewerAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);

      setError(null);

      const res = await platformOpsService.getAdminAnalytics();
      setData(res);
    } catch (err) {
      setError(
        extractApiError(err, "Failed to load platform viewer analytics."),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = data?.summary;
  const perMatch = data?.perMatch || [];

  const chartData = perMatch.slice(0, 10).map((m) => ({
    name:
      m.matchTitle.length > 18 ? `${m.matchTitle.slice(0, 16)}…` : m.matchTitle,
    liveViews: m.totalViews,
    replayViews: m.replayViews,
  }));

  const summaryCards = [
    {
      label: "Active Socket Viewers",
      value: summary?.totalActiveSocketViewers ?? 0,
      icon: Radio,
      color: "text-red-600",
      bg: "bg-red-50",
      live: true,
    },
    {
      label: "Total Platform Views",
      value: summary?.totalPlatformViews ?? 0,
      icon: Eye,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Total Replay Views",
      value: summary?.totalReplayViews ?? 0,
      icon: PlaySquare,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Tracked Watch Time",
      value: summary ? formatWatchDuration(summary.totalWatchSeconds) : "0s",
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
      duration: true,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-7 pb-8">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600">
              MaidanLive Administration
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Viewer Analytics
          </h1>

          <p className="text-sm text-slate-500 mt-1.5 max-w-2xl">
            Monitor live spectators, platform views, replay performance and
            watch-time across your matches.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAnalytics(true)}
          disabled={refreshing}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 transition-all"
        >
          <RefreshCw
            className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
          />
          {refreshing ? "Refreshing..." : "Refresh Analytics"}
        </button>
      </section>

      {/* Error */}
      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError(null)}
      />

      {/* Data Source Information */}
      {summary?.sourceNote && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
            <Info className="h-4 w-4 text-emerald-400" />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold text-white mb-1">
              Analytics Information
            </p>
            <p className="text-xs leading-relaxed text-slate-300">
              {summary.sourceNote}
            </p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <TableSkeleton rows={4} />
      ) : !summary ? (
        <EmptyState
          icon={<Activity className="w-6 h-6" />}
          title="No analytics data available"
          description="Session analytics populate automatically when viewers open match pages."
        />
      ) : (
        <>
          {/* KPI Cards */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Platform Performance
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Overall viewer engagement metrics
                </p>
              </div>

              <span className="text-[11px] font-medium text-slate-400">
                All matches
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {summaryCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.label}
                    className={`group relative overflow-hidden rounded-2xl border bg-white p-3.5 sm:p-5 transition-all hover:shadow-md ${
                      card.live
                        ? "border-red-100 hover:border-red-200"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.bg}`}
                      >
                        <Icon className={`h-4 w-4 ${card.color}`} />
                      </div>

                      {card.live ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                          LIVE
                        </span>
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500" />
                      )}
                    </div>

                    <div className="mt-4">
                      <p className="text-xs sm:text-sm font-medium text-slate-500 leading-snug">
                        {card.label}
                      </p>

                      <p
                        className={`mt-1 font-display font-extrabold tracking-tight tabular-nums text-2xl sm:text-3xl ${
                          card.live ? "text-red-600" : "text-slate-900"
                        }`}
                      >
                        {card.duration
                          ? card.value
                          : formatNumber(card.value as number)}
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

          {/* Views Chart */}
          {chartData.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                    <Activity className="h-5 w-5 text-emerald-600" />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Views & Replays by Match
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Top {chartData.length} matches by recorded views
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                    Total Views
                  </span>

                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
                    Replay Views
                  </span>
                </div>
              </div>

              <div className="p-3 sm:p-5">
                <div className="w-full h-[280px] sm:h-[320px] min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{
                        top: 12,
                        right: 12,
                        left: -12,
                        bottom: 5,
                      }}
                      barGap={4}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e2e8f0"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        tick={{
                          fontSize: 10,
                          fill: "#64748b",
                        }}
                        axisLine={{ stroke: "#e2e8f0" }}
                        tickLine={false}
                        interval={0}
                      />

                      <YAxis
                        allowDecimals={false}
                        tick={{
                          fontSize: 11,
                          fill: "#64748b",
                        }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <Tooltip
                        cursor={{ fill: "#f8fafc" }}
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                          fontSize: "12px",
                        }}
                      />

                      <Bar
                        dataKey="liveViews"
                        name="Total Views"
                        fill="#059669"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={34}
                      />

                      <Bar
                        dataKey="replayViews"
                        name="Replay Views"
                        fill="#2563eb"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={34}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          )}

          {/* Match Analytics */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Match-wise Analytics
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Detailed viewer performance for each stream
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                {perMatch.length} matches
              </span>
            </div>

            {perMatch.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <EmptyState
                  icon={<Activity className="w-6 h-6" />}
                  title="No per-match sessions recorded yet"
                  description="Views and watch-time metrics will appear here as spectators open live streams or replays."
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide font-bold text-slate-500">
                        <th className="py-3.5 px-4">Match</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Live Now</th>
                        <th className="py-3.5 px-4">Platform Views</th>
                        <th className="py-3.5 px-4">Unique Sessions</th>
                        <th className="py-3.5 px-4">Replay Views</th>
                        <th className="py-3.5 px-4">Watch Time</th>
                        <th className="py-3.5 px-4">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 text-sm">
                      {perMatch.map((m) => {
                        const status = getStatusStyle(m.status);

                        return (
                          <tr
                            key={m.streamId}
                            className="group transition-colors hover:bg-slate-50/80"
                          >
                            <td className="py-4 px-4">
                              <div className="min-w-[170px]">
                                <p className="font-bold text-slate-800">
                                  {m.matchTitle}
                                </p>

                                {m.gameName && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    {m.gameName}
                                  </p>
                                )}
                              </div>
                            </td>

                            <td className="py-4 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${status.bg} ${status.text}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    status.dot
                                  } ${
                                    status.label.toLowerCase() === "live"
                                      ? "animate-pulse"
                                      : ""
                                  }`}
                                />
                                {status.label}
                              </span>
                            </td>

                            <td className="py-4 px-4">
                              <span className="inline-flex items-center gap-1.5 font-mono font-bold tabular-nums text-red-600">
                                <Radio className="h-3.5 w-3.5" />
                                {formatNumber(m.liveSocketViewers)}
                              </span>
                            </td>

                            <td className="py-4 px-4 font-mono font-bold tabular-nums text-slate-900">
                              {formatNumber(m.totalViews)}
                            </td>

                            <td className="py-4 px-4 font-mono tabular-nums text-slate-600">
                              {formatNumber(m.uniqueSessions)}
                            </td>

                            <td className="py-4 px-4 font-mono font-semibold tabular-nums text-blue-700">
                              {formatNumber(m.replayViews)}
                            </td>

                            <td className="py-4 px-4 font-mono tabular-nums text-xs text-slate-600">
                              {formatWatchDuration(m.totalWatchSeconds)}
                            </td>

                            <td className="py-4 px-4">
                              <Link
                                to={`/admin/scoreboard/${m.streamId}`}
                                title="Open match scoreboard"
                                aria-label={`Open scoreboard for ${m.matchTitle}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                              >
                                <ChevronRight className="h-4 w-4" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3">
                  <p className="text-[11px] text-slate-500">
                    Showing all {perMatch.length} recorded matches
                  </p>

                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                    <Tv className="h-3.5 w-3.5" />
                    MaidanLive Analytics
                  </span>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

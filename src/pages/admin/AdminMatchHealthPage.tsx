import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ExternalLink,
  HeartPulse,
  Radio,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  Clock3,
  MonitorPlay,
  Signal,
} from "lucide-react";

import { MatchHealthItem } from "../../types/index.ts";
import { platformOpsService } from "../../services/platformOps/platformOpsService.ts";
import { liveStreamService } from "../../services/liveStream/liveStreamService.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { resolveMatchStatus } from "../../utils/matchStatus.ts";
import { MatchStatusBadge } from "../../components/common/MatchStatusBadge.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { TableSkeleton } from "../../components/common/LoadingSkeleton.tsx";

export function AdminMatchHealthPage() {
  const [matches, setMatches] = useState<MatchHealthItem[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [liveCount, setLiveCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "DEGRADED">(
    "ALL",
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);

      const res = await platformOpsService.getMatchHealthOverview();

      setMatches(res.matches || []);
      setGeneratedAt(res.generatedAt || null);
      setLiveCount(res.liveCount || 0);
    } catch (err) {
      setError(
        extractApiError(err, "Failed to load match health diagnostics."),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  async function handleVerify(item: MatchHealthItem) {
    try {
      setVerifyingId(item.id);
      setError(null);
      setSuccess(null);

      const res = await liveStreamService.verifyStreamHealth(
        item.id,
        item.activeStreamingProvider,
      );

      setSuccess(
        `${item.matchTitle}: ${res.provider.toUpperCase()} is ${
          res.ok ? "healthy" : "offline"
        } (${res.message})`,
      );

      await loadHealth();
    } catch (err) {
      setError(extractApiError(err, "Unable to verify stream health."));
    } finally {
      setVerifyingId(null);
    }
  }

  const healthyCount = matches.filter(
    (m) => m.healthGrade === "Healthy",
  ).length;

  const degradedOrOfflineCount = matches.filter(
    (m) => m.healthGrade === "Degraded" || m.healthGrade === "Offline",
  ).length;

  const visibleMatches = matches.filter((m) => {
    if (statusFilter === "LIVE") return m.status === "LIVE";

    if (statusFilter === "DEGRADED") {
      return m.healthGrade === "Degraded" || m.healthGrade === "Offline";
    }

    return true;
  });

  const gradeStyles = (grade: MatchHealthItem["healthGrade"]) => {
    switch (grade) {
      case "Healthy":
        return {
          bg: "bg-emerald-50",
          text: "text-emerald-700",
          border: "border-emerald-200",
          dot: "bg-emerald-500",
          icon: CheckCircle2,
        };

      case "Degraded":
        return {
          bg: "bg-amber-50",
          text: "text-amber-700",
          border: "border-amber-200",
          dot: "bg-amber-500",
          icon: AlertTriangle,
        };

      case "Offline":
        return {
          bg: "bg-red-50",
          text: "text-red-700",
          border: "border-red-200",
          dot: "bg-red-500",
          icon: AlertTriangle,
        };

      default:
        return {
          bg: "bg-slate-100",
          text: "text-slate-600",
          border: "border-slate-200",
          dot: "bg-slate-400",
          icon: Activity,
        };
    }
  };

  const summaryCards = [
    {
      label: "Tracked Matches",
      value: matches.length,
      icon: MonitorPlay,
      color: "text-slate-700",
      bg: "bg-slate-100",
    },
    {
      label: "Live Broadcasts",
      value: liveCount,
      icon: Radio,
      color: "text-red-600",
      bg: "bg-red-50",
      live: true,
    },
    {
      label: "Healthy Feeds",
      value: healthyCount,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Needs Attention",
      value: degradedOrOfflineCount,
      icon: AlertTriangle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  const filters = [
    { id: "ALL" as const, label: "All Matches", count: matches.length },
    { id: "LIVE" as const, label: "Live Only", count: liveCount },
    {
      id: "DEGRADED" as const,
      label: "Needs Attention",
      count: degradedOrOfflineCount,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-7 pb-8">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600">
              MaidanLive Administration
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
            <HeartPulse className="w-7 h-7 text-orange-600" />
            Match Health Monitor
          </h1>

          <p className="text-sm text-slate-500 mt-1.5 max-w-2xl">
            Monitor live broadcast connections, stream health, scorer
            assignments and match activity.
          </p>
        </div>

        <button
          type="button"
          onClick={loadHealth}
          disabled={refreshing}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 transition-all"
        >
          <RefreshCw
            className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
          />
          {refreshing ? "Refreshing..." : "Refresh Diagnostics"}
        </button>
      </section>

      {/* Feedback */}
      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError(null)}
      />

      {success && (
        <FeedbackBanner
          type="success"
          message={success}
          onDismiss={() => setSuccess(null)}
        />
      )}

      {/* Summary */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Broadcast Overview
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Current stream health across all tracked matches
            </p>
          </div>

          {generatedAt && (
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400">
              <Clock3 className="w-3.5 h-3.5" />
              Checked {new Date(generatedAt).toLocaleTimeString()}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className={`relative overflow-hidden rounded-2xl border bg-white p-3.5 sm:p-5 transition-all hover:shadow-md ${
                  card.live ? "border-red-100" : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.bg}`}
                  >
                    <Icon className={`h-4 w-4 ${card.color}`} />
                  </div>

                  {card.live && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                      LIVE
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-xs sm:text-sm font-medium text-slate-500">
                    {card.label}
                  </p>

                  <p
                    className={`mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${
                      card.live ? "text-red-600" : "text-slate-900"
                    }`}
                  >
                    {loading ? "—" : card.value.toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {generatedAt && (
          <div className="flex sm:hidden items-center gap-1.5 text-[11px] text-slate-400">
            <Clock3 className="w-3.5 h-3.5" />
            Last checked: {new Date(generatedAt).toLocaleString()}
          </div>
        )}
      </section>

      {/* Health Information */}
      {!loading && matches.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white">
              <Wifi className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-800">
                Healthy Connections
              </p>
              <p className="text-xs text-emerald-700 mt-0.5">
                {healthyCount} feeds currently marked healthy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/60 p-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white">
              <Signal className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-800">
                Attention Required
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                {degradedOrOfflineCount} feeds need inspection
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Match Diagnostics
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect individual broadcast and scorer status
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {filters.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 min-h-[38px] px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                  statusFilter === tab.id
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {tab.label}

                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    statusFilter === tab.id
                      ? "bg-white/15 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : visibleMatches.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <EmptyState
              icon={<Activity className="w-6 h-6" />}
              title="No matches in this filter"
              description="Create or start a live broadcast to inspect stream health and scorer sync telemetry."
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden xl:block overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider font-bold text-slate-500">
                      <th className="py-4 px-4">Match</th>
                      <th className="py-4 px-3">Status</th>
                      <th className="py-4 px-3">Provider & Health</th>
                      <th className="py-4 px-3">Scorers</th>
                      <th className="py-4 px-3 text-right">Viewers</th>
                      <th className="py-4 px-4 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {visibleMatches.map((m) => {
                      const grade = gradeStyles(m.healthGrade);
                      const GradeIcon = grade.icon;

                      return (
                        <tr
                          key={m.id}
                          className="group transition-colors hover:bg-slate-50/80"
                        >
                          <td className="py-4 px-4">
                            <p className="text-sm font-bold text-slate-900">
                              {m.matchTitle}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {m.sport}
                              {m.tournamentName ? ` · ${m.tournamentName}` : ""}
                            </p>
                          </td>

                          <td className="py-4 px-3">
                            <MatchStatusBadge
                              status={resolveMatchStatus(
                                { status: m.status },
                                { matchStatus: m.matchStatus },
                              )}
                              compact
                            />
                          </td>

                          <td className="py-4 px-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-slate-700">
                                <Radio className="w-3.5 h-3.5 text-orange-600" />
                                {m.activeStreamingProvider}
                              </span>

                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold ${grade.bg} ${grade.text} ${grade.border}`}
                              >
                                <GradeIcon className="h-3 w-3" />
                                {m.healthGrade}
                              </span>
                            </div>

                            {m.streamHealth?.detail && (
                              <p className="mt-1.5 max-w-[230px] truncate text-[11px] text-slate-500">
                                {m.streamHealth.detail}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-3">
                            <p className="text-xs text-slate-700">
                              Primary:{" "}
                              {m.authorizedScorer?.name || "Any Scorer"}
                            </p>

                            {m.backupScorer && (
                              <p className="mt-1 text-xs text-slate-400">
                                Backup: {m.backupScorer.name}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-3 text-right">
                            <span className="inline-flex items-center gap-1.5 font-mono font-bold tabular-nums text-slate-800">
                              <Users className="h-3.5 w-3.5 text-slate-400" />
                              {m.activeSocketViewers}
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={verifyingId === m.id}
                                onClick={() => handleVerify(m)}
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 disabled:opacity-50 transition-all"
                              >
                                <ShieldCheck
                                  className={`h-3.5 w-3.5 text-emerald-600 ${
                                    verifyingId === m.id ? "animate-pulse" : ""
                                  }`}
                                />
                                {verifyingId === m.id
                                  ? "Checking..."
                                  : "Verify"}
                              </button>

                              <Link
                                to={`/admin/scoreboard/${m.id}`}
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-all"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                Score
                              </Link>

                              <Link
                                to={`/live/${m.id}`}
                                title="Open public Match Center"
                                aria-label={`Open ${m.matchTitle} Match Center`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:hidden gap-3">
              {visibleMatches.map((m) => {
                const grade = gradeStyles(m.healthGrade);
                const GradeIcon = grade.icon;

                return (
                  <article
                    key={m.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:shadow-md"
                  >
                    <div className="p-4 space-y-4">
                      {/* Match Heading */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 leading-snug">
                            {m.matchTitle}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {m.sport}
                            {m.tournamentName ? ` · ${m.tournamentName}` : ""}
                          </p>
                        </div>

                        <MatchStatusBadge
                          status={resolveMatchStatus(
                            { status: m.status },
                            { matchStatus: m.matchStatus },
                          )}
                          compact
                        />
                      </div>

                      {/* Health */}
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Stream Provider
                          </p>

                          <p className="mt-1 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-800">
                            <Radio className="h-3.5 w-3.5 text-orange-600" />
                            {m.activeStreamingProvider}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold ${grade.bg} ${grade.text} ${grade.border}`}
                        >
                          <GradeIcon className="h-3.5 w-3.5" />
                          {m.healthGrade}
                        </span>
                      </div>

                      {m.streamHealth?.detail && (
                        <p className="text-xs leading-relaxed text-slate-500">
                          {m.streamHealth.detail}
                        </p>
                      )}

                      {/* Viewers & Scorers */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Live Viewers
                          </p>

                          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold font-mono tabular-nums text-slate-900">
                            <Users className="h-4 w-4 text-slate-400" />
                            {m.activeSocketViewers}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Primary Scorer
                          </p>

                          <p className="mt-1 truncate text-xs font-semibold text-slate-800">
                            {m.authorizedScorer?.name || "Any Scorer"}
                          </p>

                          {m.backupScorer && (
                            <p className="mt-1 truncate text-[10px] text-slate-400">
                              Backup: {m.backupScorer.name}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/60 p-3">
                      <button
                        type="button"
                        disabled={verifyingId === m.id}
                        onClick={() => handleVerify(m)}
                        className="inline-flex flex-1 min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:bg-emerald-50 disabled:opacity-50"
                      >
                        <ShieldCheck
                          className={`h-3.5 w-3.5 text-emerald-600 ${
                            verifyingId === m.id ? "animate-pulse" : ""
                          }`}
                        />
                        {verifyingId === m.id ? "Checking..." : "Verify"}
                      </button>

                      <Link
                        to={`/admin/scoreboard/${m.id}`}
                        className="inline-flex flex-1 min-h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Score
                      </Link>

                      <Link
                        to={`/live/${m.id}`}
                        title="Open public Match Center"
                        aria-label={`Open ${m.matchTitle} Match Center`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

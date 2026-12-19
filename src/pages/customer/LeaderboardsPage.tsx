import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Medal, Trophy, Users } from "lucide-react";
import { extractApiError } from "../../services/api/httpClient.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { TableSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { TeamAvatar } from "../../components/common/TeamAvatar.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useTournamentsListQuery } from "../../hooks/queries/useTournamentsQueries.ts";
import { useLeaderboardsQuery } from "../../hooks/queries/useEngagementQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";

export function LeaderboardsPage() {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();
  const [sportType, setSportType] = useState<string>("Cricket");
  const [tournamentId, setTournamentId] = useState<string>("");
  const [errorDismissed, setErrorDismissed] = useState(false);

  const tournamentsQuery = useTournamentsListQuery();
  const tournaments = tournamentsQuery.data || [];

  const leaderboardsQuery = useLeaderboardsQuery({
    sportType,
    ...(tournamentId ? { tournamentId } : {}),
  });

  const entries = leaderboardsQuery.data?.entries || [];
  const insufficientData = Boolean(leaderboardsQuery.data?.insufficientData);
  const infoMessage = leaderboardsQuery.data?.message;
  const loading = leaderboardsQuery.isPending && !leaderboardsQuery.data;
  const error =
    !errorDismissed && leaderboardsQuery.isError
      ? extractApiError(leaderboardsQuery.error, "Failed to load leaderboards.")
      : null;

  useScrollRestoration(`leaderboards:${sportType}:${tournamentId}`, {
    ready: !loading,
  });

  const loadLeaderboards = () => {
    setErrorDismissed(false);
    void leaderboardsQuery.refetch();
  };

  const sortedEntries = useMemo(
    () =>
      [...entries].sort((a, b) => {
        if (sportType === "Cricket") return (b.runs || 0) - (a.runs || 0);
        if (sportType === "Kabaddi")
          return (b.totalKabaddiPoints || 0) - (a.totalKabaddiPoints || 0);
        if (sportType === "Football") return (b.goals || 0) - (a.goals || 0);
        if (sportType === "Volleyball")
          return (b.attackPoints || 0) - (a.attackPoints || 0);
        return (b.mvpAwards || 0) - (a.mvpAwards || 0);
      }),
    [entries, sportType],
  );

  // Helper to get primary & secondary stats for mobile cards
  const getMobileStats = (entry: any) => {
    if (sportType === "Cricket") {
      return {
        primary: { label: "Runs", value: entry.runs ?? 0 },
        secondary: [
          { label: "Wickets", value: entry.wickets ?? 0 },
          { label: "Matches", value: entry.matches ?? 0 },
        ],
      };
    }
    if (sportType === "Kabaddi") {
      return {
        primary: { label: "Total Pts", value: entry.totalKabaddiPoints ?? 0 },
        secondary: [
          { label: "Raid", value: entry.raidPoints ?? 0 },
          { label: "Tackle", value: entry.tacklePoints ?? 0 },
          { label: "Matches", value: entry.matches ?? 0 },
        ],
      };
    }
    if (sportType === "Football") {
      return {
        primary: { label: "Goals", value: entry.goals ?? 0 },
        secondary: [
          { label: "Assists", value: entry.assists ?? 0 },
          { label: "Matches", value: entry.matches ?? 0 },
        ],
      };
    }
    if (sportType === "Volleyball") {
      return {
        primary: { label: "Attack Pts", value: entry.attackPoints ?? 0 },
        secondary: [
          { label: "Blocks", value: entry.blockPoints ?? 0 },
          { label: "Aces", value: entry.serveAces ?? 0 },
          { label: "Matches", value: entry.matches ?? 0 },
        ],
      };
    }
    return {
      primary: { label: "MVP", value: entry.mvpAwards ?? 0 },
      secondary: [{ label: "Matches", value: entry.matches ?? 0 }],
    };
  };

  const getRankBadgeStyle = (rank: number) => {
    if (rank === 1)
      return "bg-amber-100 text-amber-800 border-amber-300 ring-2 ring-amber-400/20";
    if (rank === 2) return "bg-slate-200 text-slate-800 border-slate-300";
    if (rank === 3) return "bg-orange-100 text-orange-800 border-orange-200";
    return "bg-slate-50 text-slate-600 border-slate-200";
  };

  return (
    <div className="relative w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-4 sm:space-y-6 pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-amber-500/10 via-transparent to-transparent"
      />

      {/* Header */}
      <header className="space-y-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-600">
            <Trophy className="w-3.5 h-3.5" />
            {t("leaderboards.badge")}
          </span>
          <h1 className="font-display text-[1.45rem] sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            {t("leaderboards.title")}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl leading-relaxed">
            {t("leaderboards.subtitle")}
          </p>
        </div>
      </header>

      {/* Filters Panel */}
      <section
        aria-label="Leaderboard filters"
        className="bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-3.5 shadow-sm"
      >
        <div className="grid grid-cols-2 gap-2">
          <select
            value={sportType}
            onChange={(e) => setSportType(e.target.value)}
            aria-label="Filter leaderboard by sport"
            className="w-full min-w-0 min-h-[42px] px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
          >
            {SPORT_OPTIONS.filter((s) => s !== "Other").map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            value={tournamentId}
            onChange={(e) => setTournamentId(e.target.value)}
            aria-label="Filter leaderboard by tournament"
            className="w-full min-w-0 min-h-[42px] px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition truncate"
          >
            <option value="">{t("common.allTournaments")}</option>
            {tournaments.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setErrorDismissed(true)}
      />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : !isOnline && sortedEntries.length === 0 ? (
        <OfflineState onRetry={loadLeaderboards} />
      ) : error && sortedEntries.length === 0 ? (
        <ErrorState message={error} onRetry={loadLeaderboards} />
      ) : insufficientData || sortedEntries.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={<Award className="w-6 h-6" />}
          title="No verified stats available yet"
          description={
            infoMessage ||
            "Leaderboards stay hidden until verified player match statistics are recorded for this sport or tournament."
          }
        />
      ) : (
        <>
          {/* Mobile Card View (hidden on md+) */}
          <div className="md:hidden space-y-3">
            {sortedEntries.map((entry, idx) => {
              const rank = idx + 1;
              const stats = getMobileStats(entry);
              return (
                <div
                  key={entry.playerId}
                  className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-sm flex flex-col gap-3 transition-all hover:border-amber-300"
                >
                  {/* Top Row: Rank + Player Info + MVP Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center text-xs font-extrabold font-mono shrink-0 ${getRankBadgeStyle(
                          rank,
                        )}`}
                      >
                        #{rank}
                      </span>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Link
                          to={`/players/${entry.playerId}`}
                          className="shrink-0"
                        >
                          <TeamAvatar
                            name={entry.playerName}
                            logoUrl={entry.avatarUrl}
                            size="sm"
                            variant="player"
                            fallbackMode="initials"
                          />
                        </Link>
                        <div className="min-w-0">
                          <Link
                            to={`/players/${entry.playerId}`}
                            className="block font-bold text-sm text-slate-900 truncate hover:text-emerald-700 transition-colors"
                          >
                            {entry.playerName}
                          </Link>
                          <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                            <Users className="w-3 h-3 shrink-0" />
                            {entry.teamId ? (
                              <Link
                                to={`/teams/${entry.teamId}`}
                                className="hover:underline truncate"
                              >
                                {entry.teamName || "—"}
                              </Link>
                            ) : (
                              entry.teamName || "—"
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    {(entry.mvpAwards ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold shrink-0">
                        <Medal className="w-3 h-3" />
                        {entry.mvpAwards ?? 0} MVP
                      </span>
                    )}
                  </div>

                  {/* Bottom Row: Primary Stat + Secondary Stat Pills */}
                  <div className="grid grid-cols-4 gap-2 pt-2.5 border-t border-slate-100">
                    <div className="bg-slate-900 text-white rounded-xl p-2 flex flex-col items-center justify-center text-center">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300">
                        {stats.primary.label}
                      </span>
                      <span className="text-base font-extrabold font-mono tabular-nums leading-tight mt-0.5">
                        {stats.primary.value}
                      </span>
                    </div>
                    {stats.secondary.map((st, i) => (
                      <div
                        key={i}
                        className="bg-slate-50 border border-slate-100 rounded-xl p-2 flex flex-col items-center justify-center text-center"
                      >
                        <span className="text-[9px] font-semibold text-slate-500 uppercase">
                          {st.label}
                        </span>
                        <span className="text-sm font-bold font-mono text-slate-800 tabular-nums mt-0.5">
                          {st.value}
                        </span>
                      </div>
                    ))}
                    {/* Fill empty grid slots if secondary stats < 3 */}
                    {Array.from({
                      length: Math.max(0, 3 - stats.secondary.length),
                    }).map((_, i) => (
                      <div
                        key={`empty-${i}`}
                        className="bg-slate-50/50 border border-dashed border-slate-200 rounded-xl p-2 flex flex-col items-center justify-center text-center"
                      >
                        <span className="text-[9px] text-slate-300">—</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (hidden on mobile) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-white uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Rank</th>
                    <th className="px-4 py-3.5">Player</th>
                    <th className="px-4 py-3.5">Team</th>
                    <th className="px-3 py-3.5 text-right">Matches</th>
                    {sportType === "Cricket" && (
                      <>
                        <th className="px-3 py-3.5 text-right">Runs</th>
                        <th className="px-3 py-3.5 text-right">Wickets</th>
                      </>
                    )}
                    {sportType === "Kabaddi" && (
                      <>
                        <th className="px-3 py-3.5 text-right">Raid Pts</th>
                        <th className="px-3 py-3.5 text-right">Tackle Pts</th>
                        <th className="px-3 py-3.5 text-right">Total Pts</th>
                      </>
                    )}
                    {sportType === "Football" && (
                      <>
                        <th className="px-3 py-3.5 text-right">Goals</th>
                        <th className="px-3 py-3.5 text-right">Assists</th>
                      </>
                    )}
                    {sportType === "Volleyball" && (
                      <>
                        <th className="px-3 py-3.5 text-right">Attack Pts</th>
                        <th className="px-3 py-3.5 text-right">Blocks</th>
                        <th className="px-3 py-3.5 text-right">Aces</th>
                      </>
                    )}
                    <th className="px-4 py-3.5 text-right">MVP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {sortedEntries.map((entry, idx) => {
                    const rank = idx + 1;
                    return (
                      <tr
                        key={entry.playerId}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border text-xs font-extrabold ${getRankBadgeStyle(
                              rank,
                            )}`}
                          >
                            {rank}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-sans">
                          <Link
                            to={`/players/${entry.playerId}`}
                            className="inline-flex items-center gap-2.5 font-bold text-slate-900 hover:text-emerald-700 transition-colors"
                          >
                            <TeamAvatar
                              name={entry.playerName}
                              logoUrl={entry.avatarUrl}
                              size="sm"
                              variant="player"
                              fallbackMode="initials"
                            />
                            <span>{entry.playerName}</span>
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 font-sans text-slate-600">
                          {entry.teamId ? (
                            <Link
                              to={`/teams/${entry.teamId}`}
                              className="hover:text-[#FF6B00] hover:underline"
                            >
                              {entry.teamName || "—"}
                            </Link>
                          ) : (
                            entry.teamName || "—"
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-right text-slate-600">
                          {entry.matches}
                        </td>
                        {sportType === "Cricket" && (
                          <>
                            <td className="px-3 py-3.5 text-right font-extrabold text-slate-900">
                              {entry.runs ?? 0}
                            </td>
                            <td className="px-3 py-3.5 text-right text-slate-600">
                              {entry.wickets ?? 0}
                            </td>
                          </>
                        )}
                        {sportType === "Kabaddi" && (
                          <>
                            <td className="px-3 py-3.5 text-right text-slate-600">
                              {entry.raidPoints ?? 0}
                            </td>
                            <td className="px-3 py-3.5 text-right text-slate-600">
                              {entry.tacklePoints ?? 0}
                            </td>
                            <td className="px-3 py-3.5 text-right font-extrabold text-slate-900">
                              {entry.totalKabaddiPoints ?? 0}
                            </td>
                          </>
                        )}
                        {sportType === "Football" && (
                          <>
                            <td className="px-3 py-3.5 text-right font-extrabold text-slate-900">
                              {entry.goals ?? 0}
                            </td>
                            <td className="px-3 py-3.5 text-right text-slate-600">
                              {entry.assists ?? 0}
                            </td>
                          </>
                        )}
                        {sportType === "Volleyball" && (
                          <>
                            <td className="px-3 py-3.5 text-right font-extrabold text-slate-900">
                              {entry.attackPoints ?? 0}
                            </td>
                            <td className="px-3 py-3.5 text-right text-slate-600">
                              {entry.blockPoints ?? 0}
                            </td>
                            <td className="px-3 py-3.5 text-right text-slate-600">
                              {entry.serveAces ?? 0}
                            </td>
                          </>
                        )}
                        <td className="px-4 py-3.5 text-right font-extrabold text-amber-700">
                          {entry.mvpAwards ?? 0}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

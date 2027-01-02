import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  Shield,
  Star,
  Target,
  Trophy,
  User,
  Users,
  Zap,
} from "lucide-react";
import leaderboardsTrophyHero from "../../assets/images/leaderboards_trophy_hero_1797838694792.jpg";
import { LeaderboardEntry } from "../../types/index.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { TableSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { AppImage } from "../../components/common/AppImage.tsx";
import { renderCardSportGlyph } from "../../components/home/homeHelpers.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";
import { useTournamentsListQuery } from "../../hooks/queries/useTournamentsQueries.ts";
import { useTeamsListQuery } from "../../hooks/queries/useTeamsQueries.ts";
import { useLeaderboardsQuery } from "../../hooks/queries/useEngagementQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { PredictionLeaderboardPanel } from "../../components/leaderboards/PredictionLeaderboardPanel.tsx";

type BoardMode = "players" | "teams" | "predictions";

type MetricKey =
  | "runs"
  | "wickets"
  | "totalKabaddiPoints"
  | "raidPoints"
  | "tacklePoints"
  | "goals"
  | "assists"
  | "attackPoints"
  | "blockPoints"
  | "serveAces"
  | "mvpAwards"
  | "matches";

interface MetricConfig {
  key: MetricKey;
  label: string;
  labelHi: string;
  unit: string;
  unitHi: string;
  icon: typeof BarChart3;
}

const METRICS_BY_SPORT: Record<string, MetricConfig[]> = {
  Cricket: [
    {
      key: "runs",
      label: "Most Runs",
      labelHi: "सर्वाधिक रन",
      unit: "Runs",
      unitHi: "रन",
      icon: BarChart3,
    },
    {
      key: "wickets",
      label: "Most Wickets",
      labelHi: "सर्वाधिक विकेट",
      unit: "Wickets",
      unitHi: "विकेट",
      icon: Target,
    },
    {
      key: "mvpAwards",
      label: "MVP",
      labelHi: "MVP",
      unit: "MVP",
      unitHi: "MVP",
      icon: Star,
    },
    {
      key: "matches",
      label: "Matches",
      labelHi: "मैच",
      unit: "Matches",
      unitHi: "मैच",
      icon: Calendar,
    },
  ],
  Kabaddi: [
    {
      key: "totalKabaddiPoints",
      label: "Total Pts",
      labelHi: "कुल अंक",
      unit: "Pts",
      unitHi: "अंक",
      icon: BarChart3,
    },
    {
      key: "raidPoints",
      label: "Raid Pts",
      labelHi: "रेड अंक",
      unit: "Raid",
      unitHi: "रेड",
      icon: Zap,
    },
    {
      key: "tacklePoints",
      label: "Tackle Pts",
      labelHi: "टैकल अंक",
      unit: "Tackle",
      unitHi: "टैकल",
      icon: Shield,
    },
    {
      key: "mvpAwards",
      label: "MVP",
      labelHi: "MVP",
      unit: "MVP",
      unitHi: "MVP",
      icon: Star,
    },
  ],
  Football: [
    {
      key: "goals",
      label: "Most Goals",
      labelHi: "सर्वाधिक गोल",
      unit: "Goals",
      unitHi: "गोल",
      icon: BarChart3,
    },
    {
      key: "assists",
      label: "Assists",
      labelHi: "असिस्ट",
      unit: "Assists",
      unitHi: "असिस्ट",
      icon: Users,
    },
    {
      key: "mvpAwards",
      label: "MVP",
      labelHi: "MVP",
      unit: "MVP",
      unitHi: "MVP",
      icon: Star,
    },
    {
      key: "matches",
      label: "Matches",
      labelHi: "मैच",
      unit: "Matches",
      unitHi: "मैच",
      icon: Calendar,
    },
  ],
  Volleyball: [
    {
      key: "attackPoints",
      label: "Attack Pts",
      labelHi: "अटैक अंक",
      unit: "Pts",
      unitHi: "अंक",
      icon: BarChart3,
    },
    {
      key: "blockPoints",
      label: "Blocks",
      labelHi: "ब्लॉक्स",
      unit: "Blocks",
      unitHi: "ब्लॉक",
      icon: Shield,
    },
    {
      key: "serveAces",
      label: "Aces",
      labelHi: "एस",
      unit: "Aces",
      unitHi: "एस",
      icon: Zap,
    },
    {
      key: "mvpAwards",
      label: "MVP",
      labelHi: "MVP",
      unit: "MVP",
      unitHi: "MVP",
      icon: Star,
    },
  ],
};

function CrownBadge({ rank }: { rank: 1 | 2 | 3 }) {
  const fill =
    rank === 1 ? "#F5B82E" : rank === 2 ? "#B5C0CE" : "#C97D45";
  const stroke =
    rank === 1 ? "#D99214" : rank === 2 ? "#8D9BAE" : "#A25C2A";
  const textColor =
    rank === 1 ? "#FFFFFF" : rank === 2 ? "#FFFFFF" : "#FFFFFF";

  return (
    <div
      className="relative w-10 h-9 flex items-center justify-center shrink-0"
      aria-label={`Rank ${rank}`}
    >
      <svg
        viewBox="0 0 40 34"
        className="w-10 h-9 drop-shadow-xs"
        aria-hidden="true"
      >
        <path
          d="M5 27L2 10L12 17L20 6L28 17L38 10L35 27Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <rect
          x="5"
          y="27"
          width="30"
          height="4.5"
          rx="2"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <circle cx="2" cy="8.5" r="2.2" fill={fill} stroke={stroke} strokeWidth="1" />
        <circle cx="20" cy="4.2" r="2.4" fill={fill} stroke={stroke} strokeWidth="1" />
        <circle cx="38" cy="8.5" r="2.2" fill={fill} stroke={stroke} strokeWidth="1" />
      </svg>
      <span
        className="absolute top-[11px] font-display text-xs font-extrabold leading-none"
        style={{ color: textColor }}
      >
        {rank}
      </span>
    </div>
  );
}

function LaurelWreath({ rank }: { rank: 1 | 2 | 3 }) {
  const color =
    rank === 1 ? "#E0A519" : rank === 2 ? "#94A3B8" : "#B86E38";
  return (
    <svg
      viewBox="0 0 44 36"
      className="w-9 h-8 sm:w-10 sm:h-9 shrink-0"
      aria-hidden="true"
    >
      <g fill={color} opacity="0.92">
        {/* Left branch */}
        <ellipse cx="9" cy="11" rx="4.2" ry="2" transform="rotate(-40 9 11)" />
        <ellipse cx="7" cy="17.5" rx="4.2" ry="2" transform="rotate(-12 7 17.5)" />
        <ellipse cx="9" cy="24" rx="4.2" ry="2" transform="rotate(24 9 24)" />
        <ellipse cx="14.5" cy="29" rx="4.2" ry="2" transform="rotate(42 14.5 29)" />
        {/* Right branch */}
        <ellipse cx="35" cy="11" rx="4.2" ry="2" transform="rotate(40 35 11)" />
        <ellipse cx="37" cy="17.5" rx="4.2" ry="2" transform="rotate(12 37 17.5)" />
        <ellipse cx="35" cy="24" rx="4.2" ry="2" transform="rotate(-24 35 24)" />
        <ellipse cx="29.5" cy="29" rx="4.2" ry="2" transform="rotate(-42 29.5 29)" />
      </g>
      <path
        d="M15 30c3.5 3 10.5 3 14 0"
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface TeamRankRow {
  key: string;
  teamId?: string | null;
  teamName: string;
  logoUrl: string;
  city: string;
  playersCount: number;
  matches: number;
  runs: number;
  wickets: number;
  totalKabaddiPoints: number;
  raidPoints: number;
  tacklePoints: number;
  goals: number;
  assists: number;
  attackPoints: number;
  blockPoints: number;
  serveAces: number;
  mvpAwards: number;
}

function getMetricValue(
  row: LeaderboardEntry | TeamRankRow,
  key: MetricKey,
): number {
  return Number(row[key] ?? 0);
}

export function LeaderboardsPage() {
  const isOnline = useOnlineStatus();
  const { language } = useLanguage();
  const isHi = language === "hi";
  const { isDarkArena } = useCustomerTheme();

  const [boardMode, setBoardMode] = useState<BoardMode>("players");
  const [sportType, setSportType] = useState<string>("Cricket");
  const [tournamentId, setTournamentId] = useState<string>("");
  const [activeMetric, setActiveMetric] = useState<MetricKey>("runs");
  const [showAll, setShowAll] = useState(false);
  const [errorDismissed, setErrorDismissed] = useState(false);

  const tournamentsQuery = useTournamentsListQuery();
  const teamsQuery = useTeamsListQuery();
  const tournaments = tournamentsQuery.data || [];
  const allTeams = teamsQuery.data || [];

  const leaderboardsQuery = useLeaderboardsQuery({
    sportType,
    ...(tournamentId ? { tournamentId } : {}),
  });

  const metricOptions = useMemo(
    () => METRICS_BY_SPORT[sportType] || METRICS_BY_SPORT.Cricket,
    [sportType],
  );

  // Reset active metric & expand toggle whenever sport changes
  useEffect(() => {
    const first = (METRICS_BY_SPORT[sportType] || METRICS_BY_SPORT.Cricket)[0];
    setActiveMetric(first.key);
    setShowAll(false);
  }, [sportType]);

  const activeMetricConfig = useMemo(
    () =>
      metricOptions.find((m) => m.key === activeMetric) || metricOptions[0],
    [metricOptions, activeMetric],
  );

  const entries = leaderboardsQuery.data?.entries || [];
  const insufficientData = Boolean(leaderboardsQuery.data?.insufficientData);
  const infoMessage = leaderboardsQuery.data?.message;
  const loading = leaderboardsQuery.isPending && !leaderboardsQuery.data;
  const error =
    !errorDismissed && leaderboardsQuery.isError
      ? extractApiError(
          leaderboardsQuery.error,
          isHi
            ? "लीडरबोर्ड लोड नहीं हो सका।"
            : "Failed to load leaderboards.",
        )
      : null;

  useScrollRestoration(
    `leaderboards:${boardMode}:${sportType}:${tournamentId}:${activeMetric}`,
    { ready: !loading },
  );

  const loadLeaderboards = () => {
    setErrorDismissed(false);
    void leaderboardsQuery.refetch();
  };

  const teamMetaMap = useMemo(() => {
    const map = new Map<string, { logoUrl: string; city: string }>();
    for (const tm of allTeams) {
      map.set(tm.id, { logoUrl: tm.logoUrl || "", city: tm.city || "" });
    }
    return map;
  }, [allTeams]);

  const sortedPlayers = useMemo(
    () =>
      [...entries].sort((a, b) => {
        const diff =
          getMetricValue(b, activeMetricConfig.key) -
          getMetricValue(a, activeMetricConfig.key);
        if (diff !== 0) return diff;
        return (b.mvpAwards || 0) - (a.mvpAwards || 0);
      }),
    [entries, activeMetricConfig.key],
  );

  const sortedTeams = useMemo(() => {
    const map = new Map<string, TeamRankRow>();
    for (const entry of entries) {
      const tKey = entry.teamId || entry.teamName?.trim() || "unassigned";
      const meta = entry.teamId ? teamMetaMap.get(entry.teamId) : undefined;
      const existing = map.get(tKey);
      if (!existing) {
        map.set(tKey, {
          key: tKey,
          teamId: entry.teamId || null,
          teamName: entry.teamName || (isHi ? "अन्य टीम" : "Independent Squad"),
          logoUrl: meta?.logoUrl || "",
          city: meta?.city || "",
          playersCount: 1,
          matches: entry.matches || 0,
          runs: entry.runs || 0,
          wickets: entry.wickets || 0,
          totalKabaddiPoints: entry.totalKabaddiPoints || 0,
          raidPoints: entry.raidPoints || 0,
          tacklePoints: entry.tacklePoints || 0,
          goals: entry.goals || 0,
          assists: entry.assists || 0,
          attackPoints: entry.attackPoints || 0,
          blockPoints: entry.blockPoints || 0,
          serveAces: entry.serveAces || 0,
          mvpAwards: entry.mvpAwards || 0,
        });
      } else {
        existing.playersCount += 1;
        existing.matches = Math.max(existing.matches, entry.matches || 0);
        existing.runs += entry.runs || 0;
        existing.wickets += entry.wickets || 0;
        existing.totalKabaddiPoints += entry.totalKabaddiPoints || 0;
        existing.raidPoints += entry.raidPoints || 0;
        existing.tacklePoints += entry.tacklePoints || 0;
        existing.goals += entry.goals || 0;
        existing.assists += entry.assists || 0;
        existing.attackPoints += entry.attackPoints || 0;
        existing.blockPoints += entry.blockPoints || 0;
        existing.serveAces += entry.serveAces || 0;
        existing.mvpAwards += entry.mvpAwards || 0;
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const diff =
        getMetricValue(b, activeMetricConfig.key) -
        getMetricValue(a, activeMetricConfig.key);
      if (diff !== 0) return diff;
      return b.mvpAwards - a.mvpAwards;
    });
  }, [entries, teamMetaMap, activeMetricConfig.key, isHi]);

  const totalListLength =
    boardMode === "players" ? sortedPlayers.length : sortedTeams.length;
  const visiblePlayers = showAll ? sortedPlayers : sortedPlayers.slice(0, 5);
  const visibleTeams = showAll ? sortedTeams : sortedTeams.slice(0, 5);

  const getPodiumSurface = (rank: number) => {
    if (rank === 1) {
      return isDarkArena
        ? "bg-[#F5B82E]/12 border-[#F5B82E]/35"
        : "bg-[#FEF7DF] border-[#F5DFA0]";
    }
    if (rank === 2) {
      return isDarkArena
        ? "bg-slate-400/12 border-slate-400/30"
        : "bg-[#F2F5F9] border-[#DDE4EE]";
    }
    if (rank === 3) {
      return isDarkArena
        ? "bg-[#C97D45]/14 border-[#C97D45]/35"
        : "bg-[#FBF0E6] border-[#F0D4BC]";
    }
    return isDarkArena
      ? "bg-[#111827] border-white/10"
      : "bg-white border-slate-200/80";
  };

  const ActiveHeadingIcon = activeMetricConfig.icon;
  const metricLabel = isHi
    ? activeMetricConfig.labelHi
    : activeMetricConfig.label;
  const metricUnit = isHi
    ? activeMetricConfig.unitHi
    : activeMetricConfig.unit;

  return (
    <div className="relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-4 sm:space-y-5">
      {/* HERO BANNER */}
      <section className="relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] min-h-[175px] sm:min-h-[210px] flex items-center shadow-lg">
        <img
          src={leaderboardsTrophyHero}
          alt={
            isHi
              ? "MaidanLive लीडरबोर्ड ट्रॉफी"
              : "MaidanLive championship leaderboard trophy"
          }
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right sm:object-[80%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(11,16,32,0.97) 0%, rgba(11,16,32,0.90) 40%, rgba(11,16,32,0.48) 64%, rgba(11,16,32,0.08) 100%)",
          }}
        />
        <div className="relative z-10 w-full p-5 sm:p-7 max-w-md space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em]">
            <Trophy className="w-4 h-4 text-[#F5B82E]" />
            <span>
              <span className="text-[#F5B82E]">MAIDAN</span>
              <span className="text-[#FF6B00]">LIVE</span>
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold italic tracking-tight text-white leading-[1.05]">
            {isHi ? "लीडरबोर्ड" : "Leaderboards"}
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-[240px] sm:max-w-xs">
            {isHi
              ? "सत्यापित मैच आंकड़ों के आधार पर आधिकारिक खिलाड़ी और टीम रैंकिंग।"
              : "Official player and team rankings based on verified match statistics and events."}
          </p>
        </div>
      </section>

      {/* SEGMENTED SWITCHER: Player Leaderboard | Team Leaderboard */}
      <div
        className={`rounded-full border p-1 grid grid-cols-3 gap-1 shadow-xs ${
          isDarkArena
            ? "bg-[#111827] border-white/10"
            : "bg-white border-slate-200/90"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setBoardMode("players");
            setShowAll(false);
          }}
          className={`min-h-[42px] px-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-[0.99] ${
            boardMode === "players"
              ? "bg-[#FF6B00] text-white shadow-md shadow-orange-600/25"
              : isDarkArena
              ? "text-slate-300 hover:text-white"
              : "text-slate-700 hover:text-slate-900"
          }`}
        >
          <User className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {isHi ? "खिलाड़ी रैंकिंग" : "Player Leaderboard"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setBoardMode("teams");
            setShowAll(false);
          }}
          className={`min-h-[42px] px-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-[0.99] ${
            boardMode === "teams"
              ? "bg-[#FF6B00] text-white shadow-md shadow-orange-600/25"
              : isDarkArena
              ? "text-slate-300 hover:text-white"
              : "text-slate-700 hover:text-slate-900"
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {isHi ? "टीम रैंकिंग" : "Team Leaderboard"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setBoardMode("predictions");
            setShowAll(false);
          }}
          className={`min-h-[42px] px-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-[0.99] ${
            boardMode === "predictions"
              ? "bg-[#FF6B00] text-white shadow-md shadow-orange-600/25"
              : isDarkArena
              ? "text-slate-300 hover:text-white"
              : "text-slate-700 hover:text-slate-900"
          }`}
        >
          <Zap className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {isHi ? "अनुमान" : "Predictions"}
          </span>
        </button>
      </div>

      {boardMode === "predictions" ? (
        <PredictionLeaderboardPanel />
      ) : (
        <>
      {/* 2-COLUMN ROUNDED FILTER DROPDOWNS */}
      <div className="grid grid-cols-2 gap-2.5">
        <div
          className={`relative rounded-full border px-3 flex items-center gap-2 min-h-[44px] ${
            isDarkArena
              ? "bg-[#111827] border-white/10 text-white"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <span className="shrink-0">{renderCardSportGlyph(sportType)}</span>
          <select
            value={sportType}
            onChange={(e) => setSportType(e.target.value)}
            aria-label={isHi ? "खेल चुनें" : "Filter leaderboard by sport"}
            className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-bold focus:outline-none cursor-pointer pr-1"
          >
            {SPORT_OPTIONS.filter((s) => s !== "Other").map((sp) => (
              <option
                key={sp}
                value={sp}
                className="text-slate-900 bg-white"
              >
                {sp}
              </option>
            ))}
          </select>
        </div>

        <div
          className={`relative rounded-full border px-3 flex items-center gap-2 min-h-[44px] ${
            isDarkArena
              ? "bg-[#111827] border-white/10 text-white"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <Trophy
            className={`w-4 h-4 shrink-0 ${
              isDarkArena ? "text-slate-400" : "text-slate-500"
            }`}
          />
          <select
            value={tournamentId}
            onChange={(e) => setTournamentId(e.target.value)}
            aria-label={
              isHi ? "टूर्नामेंट चुनें" : "Filter leaderboard by tournament"
            }
            className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-bold focus:outline-none cursor-pointer truncate pr-1"
          >
            <option value="" className="text-slate-900 bg-white">
              {isHi ? "सभी टूर्नामेंट" : "All Tournaments"}
            </option>
            {tournaments.map((tr) => (
              <option
                key={tr.id}
                value={tr.id}
                className="text-slate-900 bg-white"
              >
                {tr.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* STAT CATEGORY ICON TILES */}
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {metricOptions.map((metric) => {
          const active = activeMetricConfig.key === metric.key;
          const Icon = metric.icon;
          return (
            <button
              key={metric.key}
              type="button"
              onClick={() => setActiveMetric(metric.key)}
              className={`min-h-[60px] sm:min-h-[66px] px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 ${
                active
                  ? isDarkArena
                    ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]"
                    : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs"
                  : isDarkArena
                  ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              <span className="text-[10.5px] sm:text-xs font-bold leading-none truncate max-w-full">
                {isHi ? metric.labelHi : metric.label}
              </span>
            </button>
          );
        })}
      </div>

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setErrorDismissed(true)}
      />

      {/* LEADERBOARD LIST */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : !isOnline && totalListLength === 0 ? (
        <OfflineState onRetry={loadLeaderboards} />
      ) : error && totalListLength === 0 ? (
        <ErrorState message={error} onRetry={loadLeaderboards} />
      ) : insufficientData || totalListLength === 0 ? (
        <EmptyState
          variant="matches"
          icon={<Award className="w-6 h-6" />}
          title={
            isHi
              ? "अभी कोई सत्यापित आंकड़े उपलब्ध नहीं"
              : "No verified stats available yet"
          }
          description={
            infoMessage ||
            (isHi
              ? "इस खेल या टूर्नामेंट के सत्यापित मैच आंकड़े दर्ज होने पर रैंकिंग यहाँ दिखेगी।"
              : "Leaderboards stay hidden until verified player match statistics are recorded for this sport or tournament.")
          }
        />
      ) : (
        <section className="space-y-3">
          {/* Heading + View All -> */}
          <div className="flex items-center justify-between gap-2">
            <h2
              className={`font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 min-w-0 ${
                isDarkArena ? "text-white" : "text-slate-900"
              }`}
            >
              <ActiveHeadingIcon className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <span className="truncate">
                {boardMode === "players"
                  ? isHi
                    ? `शीर्ष खिलाड़ी – ${metricLabel}`
                    : `Top Players – ${metricLabel}`
                  : isHi
                  ? `शीर्ष टीमें – ${metricLabel}`
                  : `Top Teams – ${metricLabel}`}
              </span>
            </h2>

            {totalListLength > 5 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="text-xs sm:text-sm font-bold text-[#FF6B00] hover:text-[#EA580C] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>
                  {showAll
                    ? isHi
                      ? "शीर्ष 5"
                      : "Top 5"
                    : isHi
                    ? "सभी देखें"
                    : "View All"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Ranked Rows */}
          <div className="space-y-2">
            {boardMode === "players"
              ? visiblePlayers.map((entry, idx) => {
                  const rank = idx + 1;
                  const isPodium = rank <= 3;
                  const value = getMetricValue(entry, activeMetricConfig.key);

                  return (
                    <Link
                      key={entry.playerId}
                      to={`/players/${entry.playerId}`}
                      className={`group rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-3 sm:gap-3.5 transition-all duration-150 hover:-translate-y-0.5 ${
                        isPodium
                          ? `border ${getPodiumSurface(rank)}`
                          : isDarkArena
                          ? "bg-[#111827] border border-white/10 hover:border-[#FF6B00]/45"
                          : "bg-white border border-slate-100 hover:border-[#FF6B00]/40 hover:shadow-xs"
                      }`}
                    >
                      {/* Rank Crown or Number Square */}
                      {isPodium ? (
                        <CrownBadge rank={rank as 1 | 2 | 3} />
                      ) : (
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono tabular-nums text-xs sm:text-sm font-extrabold shrink-0 ${
                            isDarkArena
                              ? "bg-white/10 text-slate-200"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {rank}
                        </span>
                      )}

                      {/* Circular Avatar */}
                      <div
                        className={`rounded-full overflow-hidden shrink-0 border-2 ${
                          isPodium
                            ? "w-11 h-11 sm:w-12 sm:h-12 border-white shadow-xs"
                            : isDarkArena
                            ? "w-10 h-10 border-white/10"
                            : "w-10 h-10 border-slate-100"
                        }`}
                      >
                        <AppImage
                          src={entry.avatarUrl}
                          name={entry.playerName}
                          alt={entry.playerName}
                          variant="avatar"
                          maxWidth={96}
                          showSkeleton={false}
                          className="w-full h-full object-cover"
                          fallbackClassName="bg-[#111827] text-white font-display font-bold text-xs"
                        />
                      </div>

                      {/* Name + Team */}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-display text-sm sm:text-[15px] font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${
                            isDarkArena ? "text-white" : "text-slate-900"
                          }`}
                        >
                          {entry.playerName}
                        </p>
                        <p
                          className={`text-xs truncate ${
                            isDarkArena ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          {entry.teamName || sportType}
                        </p>
                      </div>

                      {/* Stat Figure */}
                      {isPodium ? (
                        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                          <div className="text-right">
                            <p
                              className={`font-mono tabular-nums text-lg sm:text-xl font-extrabold leading-none ${
                                isDarkArena ? "text-white" : "text-slate-900"
                              }`}
                            >
                              {value}
                            </p>
                            <p
                              className={`text-[10.5px] font-semibold mt-0.5 ${
                                isDarkArena ? "text-slate-400" : "text-slate-500"
                              }`}
                            >
                              {metricUnit}
                            </p>
                          </div>
                          <LaurelWreath rank={rank as 1 | 2 | 3} />
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1.5 shrink-0 pr-1">
                          <span
                            className={`font-mono tabular-nums text-sm sm:text-base font-extrabold ${
                              isDarkArena ? "text-white" : "text-slate-900"
                            }`}
                          >
                            {value}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              isDarkArena ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            {metricUnit}
                          </span>
                        </div>
                      )}
                    </Link>
                  );
                })
              : visibleTeams.map((team, idx) => {
                  const rank = idx + 1;
                  const isPodium = rank <= 3;
                  const value = getMetricValue(team, activeMetricConfig.key);
                  const subtitle = [
                    team.city,
                    isHi
                      ? `${team.playersCount} खिलाड़ी`
                      : `${team.playersCount} player${team.playersCount === 1 ? "" : "s"}`,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  const cardBody = (
                    <>
                      {isPodium ? (
                        <CrownBadge rank={rank as 1 | 2 | 3} />
                      ) : (
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono tabular-nums text-xs sm:text-sm font-extrabold shrink-0 ${
                            isDarkArena
                              ? "bg-white/10 text-slate-200"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {rank}
                        </span>
                      )}

                      <div
                        className={`rounded-full overflow-hidden shrink-0 border-2 bg-[#0B1020] ${
                          isPodium
                            ? "w-11 h-11 sm:w-12 sm:h-12 border-white shadow-xs"
                            : isDarkArena
                            ? "w-10 h-10 border-white/10"
                            : "w-10 h-10 border-slate-100"
                        }`}
                      >
                        <AppImage
                          src={team.logoUrl}
                          name={team.teamName}
                          alt={team.teamName}
                          variant="team"
                          maxWidth={96}
                          showSkeleton={false}
                          className="w-full h-full object-cover"
                          fallbackClassName="bg-[#111827] text-white font-display font-bold text-xs"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-display text-sm sm:text-[15px] font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${
                            isDarkArena ? "text-white" : "text-slate-900"
                          }`}
                        >
                          {team.teamName}
                        </p>
                        <p
                          className={`text-xs truncate ${
                            isDarkArena ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          {subtitle}
                        </p>
                      </div>

                      {isPodium ? (
                        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                          <div className="text-right">
                            <p
                              className={`font-mono tabular-nums text-lg sm:text-xl font-extrabold leading-none ${
                                isDarkArena ? "text-white" : "text-slate-900"
                              }`}
                            >
                              {value}
                            </p>
                            <p
                              className={`text-[10.5px] font-semibold mt-0.5 ${
                                isDarkArena ? "text-slate-400" : "text-slate-500"
                              }`}
                            >
                              {metricUnit}
                            </p>
                          </div>
                          <LaurelWreath rank={rank as 1 | 2 | 3} />
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1.5 shrink-0 pr-1">
                          <span
                            className={`font-mono tabular-nums text-sm sm:text-base font-extrabold ${
                              isDarkArena ? "text-white" : "text-slate-900"
                            }`}
                          >
                            {value}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              isDarkArena ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            {metricUnit}
                          </span>
                        </div>
                      )}
                    </>
                  );

                  const rowClasses = `group rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-3 sm:gap-3.5 transition-all duration-150 ${
                    isPodium
                      ? `border ${getPodiumSurface(rank)}`
                      : isDarkArena
                      ? "bg-[#111827] border border-white/10"
                      : "bg-white border border-slate-100"
                  } ${
                    team.teamId
                      ? "hover:-translate-y-0.5 hover:border-[#FF6B00]/45"
                      : ""
                  }`;

                  return team.teamId ? (
                    <Link
                      key={team.key}
                      to={`/teams/${team.teamId}`}
                      className={rowClasses}
                    >
                      {cardBody}
                    </Link>
                  ) : (
                    <div key={team.key} className={rowClasses}>
                      {cardBody}
                    </div>
                  );
                })}
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
}

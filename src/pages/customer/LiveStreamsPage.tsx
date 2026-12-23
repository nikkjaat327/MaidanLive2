import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  Check,
  Clock,
  Eye,
  History,
  Lock,
  MapPin,
  MoreHorizontal,
  Play,
  Radio,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import {
  LIVE_HERO_JPG_URL,
  LIVE_HERO_WEBP_URL,
} from "../../utils/authHeroPreload.ts";
import { LiveStreamData } from "../../types/index.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import {
  getSocketClient,
  retainFeedRoom,
} from "../../services/socket/socketClient.ts";
import { usePullToRefresh } from "../../context/PullToRefreshContext.tsx";
import { CardGridSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { ImagePlaceholder } from "../../components/common/ImagePlaceholder.tsx";
import { TeamAvatar } from "../../components/common/TeamAvatar.tsx";
import {
  formatCompactCount,
  getHeroScoreParts,
} from "../../components/home/homeHelpers.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";
import {
  getCachedViewerData,
  setCachedViewerData,
} from "../../utils/viewerCache.ts";
import { resolveStreamThumbnailUrl } from "../../utils/youtube.ts";
import { useStreamsListQuery } from "../../hooks/queries/useMatchesQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import {
  isNearMeActivePref,
  useNearMePreference,
  useNearMeRanked,
} from "../../utils/locationPref.ts";
import {
  useMatchReminders,
  usePreferredSport,
} from "../../utils/viewerPreferences.ts";

function getShortTeamCode(name?: string | null, fallback = "TM"): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return fallback;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && cleaned.length > 6) {
    return words
      .slice(0, 3)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("");
  }
  return cleaned.slice(0, 4).toUpperCase();
}

const QUICK_SPORTS = ["Cricket", "Kabaddi", "Football", "Volleyball"];

function getDateParts(
  iso?: string | null,
  isHi = false,
): {
  day: string;
  month: string;
  tag: string;
  isToday: boolean;
  countdown: string;
  time: string;
} {
  if (!iso) {
    return {
      day: "--",
      month: isHi ? "तय नहीं" : "TBA",
      tag: isHi ? "जल्द" : "Soon",
      isToday: false,
      countdown: "",
      time: isHi ? "समय जल्द" : "TBA",
    };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return {
      day: "--",
      month: isHi ? "तय नहीं" : "TBA",
      tag: isHi ? "जल्द" : "Soon",
      isToday: false,
      countdown: "",
      time: isHi ? "समय जल्द" : "TBA",
    };
  }
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow = d.toDateString() === tomorrow.toDateString();
  const tag = isToday
    ? isHi
      ? "आज"
      : "Today"
    : isTomorrow
    ? isHi
      ? "कल"
      : "Tomorrow"
    : d.toLocaleDateString(isHi ? "hi-IN" : undefined, { weekday: "short" });

  let countdown = "";
  const diffMs = d.getTime() - now.getTime();
  if (diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000) {
    const totalMins = Math.round(diffMs / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (totalMins <= 5) {
      countdown = isHi ? "अभी शुरू" : "Starting";
    } else if (hrs === 0) {
      countdown = isHi ? `${mins} मि में` : `In ${mins}m`;
    } else if (mins === 0) {
      countdown = isHi ? `${hrs} घं में` : `In ${hrs}h`;
    } else {
      countdown = isHi ? `${hrs}घं ${mins}मि में` : `In ${hrs}h ${mins}m`;
    }
  }

  return {
    day: String(d.getDate()),
    month: d.toLocaleDateString(isHi ? "hi-IN" : undefined, { month: "short" }),
    tag,
    isToday,
    countdown,
    time: d.toLocaleTimeString(isHi ? "hi-IN" : undefined, {
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

export function LiveStreamsPage() {
  const isOnline = useOnlineStatus();
  const { t, language } = useLanguage();
  const isHi = language === "hi";
  const { isDarkArena } = useCustomerTheme();
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;

  const cachedStreams = useMemo(
    () => getCachedViewerData<LiveStreamData[]>("live_streams_list_v1"),
    [],
  );
  const { preferredSport, setPreferredSport } = usePreferredSport();
  const { isReminded, toggleReminder } = useMatchReminders();
  const sportFilter = preferredSport || "ALL";
  const setSportFilter = (next: string) => setPreferredSport(next);
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const initialViewParam = searchParams.get("view");
  const resolvedInitialView: "ALL" | "LIVE" | "UPCOMING" =
    initialViewParam === "live"
      ? "LIVE"
      : initialViewParam === "upcoming"
        ? "UPCOMING"
        : "ALL";
  const [heroView, setHeroView] = useState<"ALL" | "LIVE" | "UPCOMING">(resolvedInitialView);
  const [expandLiveGrid, setExpandLiveGrid] = useState(false);
  const [showAllUpcoming, setShowAllUpcoming] = useState(initialViewParam === "upcoming");
  const [copiedStreamId, setCopiedStreamId] = useState<string | null>(null);

  useEffect(() => {
    const viewParam = searchParams.get("view");
    if (viewParam === "live") {
      setHeroView("LIVE");
    } else if (viewParam === "upcoming") {
      setHeroView("UPCOMING");
      setShowAllUpcoming(true);
    }
  }, [searchParams]);
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  const [errorDismissed, setErrorDismissed] = useState(false);

  const streamsQuery = useStreamsListQuery();
  const streams = streamsQuery.data || cachedStreams || [];
  const loading = streamsQuery.isPending && streams.length === 0;
  const error =
    !errorDismissed && streamsQuery.isError && streams.length === 0
      ? extractApiError(
          streamsQuery.error,
          isHi ? "लाइव स्ट्रीम लोड नहीं हो सकी।" : "Failed to load live streams.",
        )
      : null;

  useEffect(() => {
    if (streamsQuery.data) {
      setCachedViewerData("live_streams_list_v1", streamsQuery.data);
    }
  }, [streamsQuery.data]);

  const fetchStreams = useCallback(async () => {
    setErrorDismissed(false);
    await streamsQuery.refetch();
  }, [streamsQuery]);

  usePullToRefresh(fetchStreams);
  useScrollRestoration(`live_streams:${sportFilter}:${heroView}`, {
    ready: !loading,
  });

  useEffect(() => {
    if (!filterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFilterOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filterOpen]);

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) {
        void streamsQuery.refetch();
      }
      hasConnectedOnce = true;
    };

    socket.on("connect", handleConnect);
    return () => {
      releaseFeed();
      socket.off("connect", handleConnect);
    };
  }, [streamsQuery]);

  const matchesSearchAndSport = useCallback(
    (s: LiveStreamData) => {
      if (sportFilter !== "ALL" && s.gameName !== sportFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          s.matchTitle,
          s.teamAName,
          s.teamBName,
          s.tournamentName,
          s.location,
          s.gameName,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [sportFilter, search],
  );

  const getStreamGeoTarget = useCallback((s: LiveStreamData) => {
    const venueObj =
      typeof s.venueId === "object" && s.venueId ? s.venueId : null;
    return {
      lat: venueObj?.latitude ?? null,
      lng: venueObj?.longitude ?? null,
      locationText:
        s.location || (venueObj ? `${venueObj.name} ${venueObj.city}` : ""),
    };
  }, []);

  const liveBase = useMemo(
    () => streams.filter((s) => s.status === "LIVE" && matchesSearchAndSport(s)),
    [streams, matchesSearchAndSport],
  );
  const upcomingBase = useMemo(
    () =>
      streams
        .filter((s) => s.status === "UPCOMING" && matchesSearchAndSport(s))
        .sort((a, b) => {
          const aTime = a.matchDate ? new Date(a.matchDate).getTime() : Number.MAX_SAFE_INTEGER;
          const bTime = b.matchDate ? new Date(b.matchDate).getTime() : Number.MAX_SAFE_INTEGER;
          return aTime - bTime;
        }),
    [streams, matchesSearchAndSport],
  );

  const liveEntries = useNearMeRanked(liveBase, nearMePref, getStreamGeoTarget).ranked;
  const upcomingEntries = useNearMeRanked(
    upcomingBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked;

  const upcomingTodayEntries = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayOnly = upcomingEntries.filter(({ item }) => {
      if (!item.matchDate) return false;
      const d = new Date(item.matchDate);
      return !Number.isNaN(d.getTime()) && d.toDateString() === todayStr;
    });
    return todayOnly;
  }, [upcomingEntries]);

  const visibleUpcomingEntries = showAllUpcoming
    ? upcomingEntries
    : upcomingTodayEntries.length > 0
    ? upcomingTodayEntries
    : upcomingEntries.slice(0, 5);

  const upcomingHeadingLabel =
    !showAllUpcoming && upcomingTodayEntries.length > 0
      ? `${t("home.upcomingToday", "Upcoming Today")} (${upcomingTodayEntries.length})`
      : `${t("live.upcoming", "Upcoming")} (${upcomingEntries.length})`;

  const showLiveSection = heroView === "ALL" || heroView === "LIVE";
  const showUpcomingSection = heroView === "ALL" || heroView === "UPCOMING";

  const scrollToSection = (id: string) => {
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleQuickShareStream = async (
    e: React.MouseEvent,
    stream: LiveStreamData,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/live/${stream.id}`;
    const title =
      stream.matchTitle ||
      `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title,
          text: `${title} · MaidanLive`,
          url,
        });
        return;
      }
    } catch {
      // Dismissed or unsupported — fall back to clipboard copy
    }
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopiedStreamId(stream.id);
        window.setTimeout(() => {
          setCopiedStreamId((prev) => (prev === stream.id ? null : prev));
        }, 2000);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-5">
      {/* Dark Broadcast Hero Banner */}
      <section className="relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] text-white shadow-lg shadow-slate-950/15 min-h-[180px] sm:min-h-[216px] flex items-center">
        <picture>
          <source srcSet={LIVE_HERO_WEBP_URL} type="image/webp" />
          <img
            src={LIVE_HERO_JPG_URL}
            alt="Broadcast camera operator filming a stadium match under floodlights"
            decoding="async"
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover object-right sm:object-[80%_center]"
          />
        </picture>
        {/* Smooth scrim blends the dark left side seamlessly with the cameraman image */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #0B1020 0%, #0B1020 42%, rgba(11,16,32,0.78) 62%, rgba(11,16,32,0.18) 100%)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1020]/75 via-transparent to-[#0B1020]/25" />

        <div className="relative w-full px-4 py-4 sm:px-6 sm:py-5 flex flex-col justify-between gap-3.5">
          <div className="max-w-[74%] sm:max-w-md space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#EF4444]">
              <Radio className="w-3.5 h-3.5 animate-pulse shrink-0" />
              <span>{t("live.liveCoverage", "Live Coverage")}</span>
            </span>

            <h1 className="font-display text-[1.5rem] sm:text-3xl lg:text-[2.2rem] font-extrabold tracking-tight leading-[1.06]">
              <span className="text-white block">
                {isHi ? "लाइव और आगामी" : "Live & Scheduled"}
              </span>
              <span className="text-[#FF6B00] block">
                {isHi ? "प्रसारण" : "Broadcasts"}
              </span>
            </h1>

            <p className="text-[11px] sm:text-sm text-slate-200/90 leading-snug max-w-[260px] sm:max-w-sm">
              {t(
                "live.subtitle",
                "Tap any stream to watch the live feed with instant score updates.",
              )}
            </p>
          </div>

          {/* 3 Functional Action Pills — single-row scrollable with smart auto-scroll */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x pb-0.5">
            <button
              type="button"
              onClick={(e) => {
                setHeroView((prev) => (prev === "LIVE" ? "ALL" : "LIVE"));
                scrollTabIntoSmartView(e.currentTarget);
                scrollToSection("live-now-section");
              }}
              aria-pressed={heroView === "LIVE"}
              className={`min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-[.97] ${
                heroView === "LIVE"
                  ? "bg-red-600/35 border-red-400 text-white"
                  : "bg-[#0F172A]/85 border-white/15 text-white hover:bg-white/15"
              }`}
            >
              <span className="w-4 h-3 rounded-[4px] bg-[#EF4444] inline-flex items-center justify-center shrink-0">
                <Play className="w-2.5 h-2.5 fill-white text-white ml-[1px]" />
              </span>
              <span>{isHi ? "लाइव मैच" : "Live Matches"}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                setHeroView((prev) => (prev === "UPCOMING" ? "ALL" : "UPCOMING"));
                setShowAllUpcoming(true);
                scrollTabIntoSmartView(e.currentTarget);
                scrollToSection("upcoming-section");
              }}
              aria-pressed={heroView === "UPCOMING"}
              className={`min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-[.97] ${
                heroView === "UPCOMING"
                  ? "bg-[#FF6B00]/35 border-[#FF6B00] text-white"
                  : "bg-[#0F172A]/85 border-white/15 text-white hover:bg-white/15"
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{isHi ? "शेड्यूल" : "Scheduled"}</span>
            </button>

            <Link
              to="/replays"
              className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#0F172A]/85 border border-white/15 px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap shrink-0 hover:bg-white/15 transition-all active:scale-[.97]"
            >
              <History className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
              <span>{isHi ? "रीप्ले" : "Replays"}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Search Bar + Icon-Only Filter Button */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isHi
                  ? "टीम, मैच, टूर्नामेंट या स्थान खोजें..."
                  : "Search teams, match, tournament or location..."
              }
              className={`w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm border rounded-full shadow-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                isDarkArena
                  ? "bg-[#121927] border-white/15 text-white placeholder:text-slate-400"
                  : "bg-white border-slate-200/90 text-slate-900 placeholder:text-slate-400"
              }`}
            />
          </div>

          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={filterOpen}
            aria-label={
              sportFilter !== "ALL"
                ? `${t("updates.filter", "Filter")}: ${sportFilter}`
                : t("updates.filter", "Filter")
            }
            title={
              sportFilter !== "ALL"
                ? `${t("updates.filter", "Filter")}: ${sportFilter}`
                : t("updates.filter", "Filter")
            }
            className={`min-h-[42px] min-w-[42px] h-[42px] w-[42px] rounded-2xl border inline-flex items-center justify-center shrink-0 shadow-xs cursor-pointer transition-all active:scale-[.97] ${
              sportFilter !== "ALL"
                ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                : isDarkArena
                ? "bg-[#121927] border-white/15 text-slate-100 hover:bg-white/10"
                : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* 1-tap horizontal Sport Quick-Filter Strip */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x pb-0.5">
          <button
            type="button"
            aria-pressed={sportFilter === "ALL"}
            onClick={(e) => {
              setSportFilter("ALL");
              scrollTabIntoSmartView(e.currentTarget);
            }}
            className={`min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 ${
              sportFilter === "ALL"
                ? "bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs"
                : isDarkArena
                ? "bg-[#121927] border-white/12 text-slate-300 hover:border-white/25"
                : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
            }`}
          >
            {isHi ? "सभी खेल" : "All Sports"}
          </button>

          {QUICK_SPORTS.map((sp) => {
            const active = sportFilter === sp;
            return (
              <button
                key={sp}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  setSportFilter(active ? "ALL" : sp);
                  scrollTabIntoSmartView(e.currentTarget);
                }}
                className={`min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 ${
                  active
                    ? "bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs"
                    : isDarkArena
                    ? "bg-[#121927] border-white/12 text-slate-300 hover:border-white/25"
                    : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                }`}
              >
                {sp}
              </button>
            );
          })}

          <button
            type="button"
            onClick={(e) => {
              scrollTabIntoSmartView(e.currentTarget);
              setFilterOpen(true);
            }}
            className={`min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer transition-all active:scale-95 ${
              sportFilter !== "ALL" && !QUICK_SPORTS.includes(sportFilter)
                ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                : isDarkArena
                ? "bg-[#121927] border-white/12 text-slate-300 hover:border-white/25"
                : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
            }`}
          >
            <MoreHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>
              {sportFilter !== "ALL" && !QUICK_SPORTS.includes(sportFilter)
                ? sportFilter
                : isHi
                ? "अधिक"
                : "More"}
            </span>
          </button>
        </div>

        {(isNearMeActive || heroView !== "ALL") && (
          <div className="flex flex-wrap items-center gap-2">
            {heroView !== "ALL" && (
              <button
                type="button"
                onClick={() => setHeroView("ALL")}
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                  isDarkArena
                    ? "bg-white/10 text-slate-200 border border-white/15"
                    : "bg-slate-100 text-slate-700 border border-slate-200"
                }`}
              >
                <span>
                  {heroView === "LIVE"
                    ? isHi
                      ? "लाइव मैच"
                      : "Live Matches"
                    : isHi
                    ? "शेड्यूल"
                    : "Scheduled"}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}
            {isNearMeActive && (
              <span
                className={`text-[11px] font-semibold rounded-full px-2.5 py-1 whitespace-nowrap border ${
                  isDarkArena
                    ? "text-[#FF8A33] bg-[#FF6B00]/15 border-[#FF6B00]/30"
                    : "text-[#C2410C] bg-orange-50 border-orange-200/80"
                }`}
              >
                {isHi ? "पास से दूर" : "Near to far"}
                {nearMePref.radiusKm ? ` · ${nearMePref.radiusKm} km` : ""}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Dark Sign-In Gate Card (guests only) */}
      {!authLoading && !isAuthenticated && (
        <div className="relative overflow-hidden rounded-2xl bg-[#0E1320] text-white px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border border-white/10 shadow-md shadow-slate-950/15">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FF6B00]/10 via-transparent to-[#FF6B00]/10"
          />
          <div className="relative flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/30 text-[#FF8A33] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </span>
            <p className="text-xs sm:text-sm text-slate-100 leading-snug">
              {isHi
                ? "लाइव स्ट्रीम, मैच हाइलाइट्स और पूरे रीप्ले देखने के लिए साइन इन करें।"
                : "Sign in to watch live streams, match highlights, and full replays."}
            </p>
          </div>
          <div className="relative flex items-center gap-2 shrink-0">
            <Link
              to="/login?next=%2Flive"
              className="min-h-[36px] inline-flex items-center justify-center px-4 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold shadow-sm transition-all active:scale-[.97]"
            >
              {t("nav.signIn", "Sign In")}
            </Link>
            <Link
              to="/register?next=%2Flive"
              className="min-h-[36px] inline-flex items-center justify-center px-4 py-1.5 rounded-xl bg-white/10 border border-white/25 text-white text-xs font-bold hover:bg-white/20 transition-all active:scale-[.97]"
            >
              {t("auth.createAccount", "Create Account")}
            </Link>
          </div>
        </div>
      )}

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setErrorDismissed(true)}
      />
      {streamsQuery.isError && streams.length > 0 && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
            isDarkArena
              ? "bg-red-500/10 border-red-400/30 text-red-200"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span className="min-w-0 truncate">
            {isHi
              ? "ताज़ा मैच डेटा लोड नहीं हुआ — पुराना डेटा दिख रहा है।"
              : "Could not refresh live matches — showing cached feed."}
          </span>
          <button
            type="button"
            onClick={() => void fetchStreams()}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition active:scale-95 ${
              isDarkArena
                ? "bg-red-500/20 text-red-100 hover:bg-red-500/30"
                : "bg-white border border-red-200 text-red-700 hover:bg-red-100"
            }`}
          >
            <RefreshCw className="w-3 h-3" />
            <span>{isHi ? "पुनः प्रयास" : "Retry"}</span>
          </button>
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && streams.length === 0 ? (
        <OfflineState onRetry={() => void fetchStreams()} />
      ) : error && streams.length === 0 ? (
        <ErrorState message={error} onRetry={() => void fetchStreams()} />
      ) : (
        <>
          {/* Live Now Section */}
          {showLiveSection && (
            <section id="live-now-section" className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2
                  className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
                    isDarkArena ? "text-white" : "text-slate-900"
                  }`}
                >
                  <Radio className="w-[18px] h-[18px] text-[#EF4444] shrink-0" />
                  <span>
                    {t("live.liveNow", "Live Now")}{" "}
                    <span className="tabular-nums">({liveEntries.length})</span>
                  </span>
                </h2>

                {liveEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpandLiveGrid((prev) => !prev)}
                    className="inline-flex items-center gap-1 min-h-[34px] text-xs sm:text-sm font-bold text-[#FF6B00] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {expandLiveGrid
                        ? isHi
                          ? "कम दिखाएं"
                          : "Show Less"
                        : t("home.seeAll", "See All")}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {liveEntries.length === 0 ? (
                <EmptyState
                  variant="matches"
                  icon={<Radio className="w-6 h-6" />}
                  title={t("home.noLiveTitle", "No live matches right now")}
                  description={
                    sportFilter !== "ALL" || search.trim()
                      ? t(
                          "home.noLiveSportDesc",
                          "No live matches match your filter right now. Clear it to view all live broadcasts.",
                        )
                      : t(
                          "home.noLiveDesc",
                          "Check upcoming scheduled matches below or watch recent replays.",
                        )
                  }
                  action={
                    sportFilter !== "ALL" || search.trim() ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSportFilter("ALL");
                          setSearch("");
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
                      >
                        {t("common.allSports", "All Sports")}
                      </button>
                    ) : (
                      <Link
                        to="/replays"
                        className={`min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold ${
                          isDarkArena
                            ? "bg-white/10 hover:bg-white/15 text-white"
                            : "bg-slate-900 hover:bg-slate-800 text-white"
                        }`}
                      >
                        {t("home.browseReplays", "Browse Replays")}
                      </Link>
                    )
                  }
                />
              ) : (
                <div
                  className={
                    expandLiveGrid
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
                      : "flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x md:grid md:grid-cols-3 md:overflow-visible"
                  }
                >
                  {liveEntries.map(({ item: stream }, idx) => {
                    const thumbUrl = resolveStreamThumbnailUrl(stream, false);
                    const scoreParts = getHeroScoreParts(stream, {
                      yetToBatLabel: t("home.yetToBat", "Yet to bat"),
                    });
                    const showViewers =
                      typeof stream.activeViewers === "number" &&
                      stream.viewerCountVisibility === "public";
                    const cardTitle =
                      stream.tournamentName ||
                      stream.matchTitle ||
                      `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`;
                    const subMeta = [stream.gameName, stream.location]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <Link
                        key={stream.id}
                        to={`/live/${stream.id}`}
                        className={`relative rounded-2xl overflow-hidden bg-[#111827] aspect-[16/11] group block shadow-sm snap-start ${
                          expandLiveGrid
                            ? "w-full"
                            : "w-[74vw] min-w-[260px] max-w-[320px] md:w-auto md:min-w-0 md:max-w-none shrink-0"
                        } ${
                          idx === 0
                            ? "ring-2 ring-[#FF6B00]/80"
                            : isDarkArena
                            ? "border border-white/10"
                            : "border border-slate-200/60"
                        }`}
                      >
                        <ImagePlaceholder
                          src={thumbUrl}
                          alt={cardTitle}
                          variant="video"
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/35 to-[#070B14]/25" />

                        {/* Top Bar: LIVE badge + Viewer count + Quick Share */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EF4444] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                            <Play className="w-2.5 h-2.5 fill-white" />
                            <span>{t("broadcast.live", "LIVE")}</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            {showViewers && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-xs text-white font-mono text-[10px] font-bold tabular-nums">
                                <Eye className="w-3 h-3 text-slate-200" />
                                <span>{formatCompactCount(stream.activeViewers)}</span>
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label={
                                copiedStreamId === stream.id
                                  ? isHi
                                    ? "लिंक कॉपी हुआ"
                                    : "Link copied"
                                  : isHi
                                  ? "मैच शेयर करें"
                                  : "Share match"
                              }
                              onClick={(e) => void handleQuickShareStream(e, stream)}
                              className={`w-7 h-7 rounded-full backdrop-blur-xs flex items-center justify-center transition active:scale-95 ${
                                copiedStreamId === stream.id
                                  ? "bg-emerald-600 text-white"
                                  : "bg-black/65 text-white hover:bg-black/85"
                              }`}
                            >
                              {copiedStreamId === stream.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Share2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Bottom Scoreboard Bar + Title */}
                        <div className="absolute bottom-2.5 left-2.5 right-2.5 space-y-2">
                          <div className="bg-[#0B111D]/88 backdrop-blur-md border border-white/15 rounded-xl px-2 py-1.5 flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <TeamAvatar
                                name={stream.teamAName || "Team A"}
                                logoUrl={stream.teamALogo}
                                size="xs"
                              />
                              <span className="text-[11px] font-extrabold text-white truncate">
                                {getShortTeamCode(stream.teamAName, "TMA")}
                              </span>
                              <span className="font-mono tabular-nums text-[11px] font-extrabold text-white leading-none shrink-0">
                                {scoreParts.teamAText}
                              </span>
                            </div>

                            <span className="text-[9.5px] font-bold uppercase text-slate-400 shrink-0">
                              vs
                            </span>

                            <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                              <span className="font-mono tabular-nums text-[11px] font-extrabold text-white leading-none shrink-0">
                                {scoreParts.teamBText}
                              </span>
                              <span className="text-[11px] font-extrabold text-white truncate">
                                {getShortTeamCode(stream.teamBName, "TMB")}
                              </span>
                              <TeamAvatar
                                name={stream.teamBName || "Team B"}
                                logoUrl={stream.teamBLogo}
                                size="xs"
                              />
                            </div>
                          </div>

                          <div className="space-y-0.5 min-w-0">
                            <p className="font-display text-xs sm:text-[13px] font-extrabold text-white truncate leading-tight">
                              {cardTitle}
                            </p>
                            {subMeta && (
                              <p className="inline-flex items-center gap-1 text-[10.5px] text-slate-300 truncate max-w-full">
                                <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                                <span className="truncate">{subMeta}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Upcoming Today / Scheduled Section */}
          {showUpcomingSection && (
            <section id="upcoming-section" className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2
                  className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
                    isDarkArena ? "text-white" : "text-slate-900"
                  }`}
                >
                  <Calendar className="w-[18px] h-[18px] text-[#EF4444] shrink-0" />
                  <span>{upcomingHeadingLabel}</span>
                </h2>

                {upcomingEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllUpcoming((prev) => !prev)}
                    className="inline-flex items-center gap-1 min-h-[34px] text-xs sm:text-sm font-bold text-[#FF6B00] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {showAllUpcoming
                        ? isHi
                          ? "सिर्फ़ आज"
                          : "Today Only"
                        : t("home.seeAll", "See All")}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {visibleUpcomingEntries.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="w-6 h-6" />}
                  title={t("home.noUpcomingTitle", "No upcoming streams scheduled")}
                  description={t(
                    "home.noUpcomingDesc",
                    "Upcoming fixtures scheduled by organizers will appear here before kickoff or toss.",
                  )}
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3">
                  {visibleUpcomingEntries.map(({ item: stream }) => {
                    const dp = getDateParts(stream.matchDate, isHi);
                    const reminded = isReminded(stream.id);
                    const cardTitle =
                      stream.tournamentName ||
                      stream.matchTitle ||
                      `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`;
                    const subMeta = [stream.gameName, stream.location]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <Link
                        key={stream.id}
                        to={`/live/${stream.id}`}
                        className={`rounded-2xl border p-2.5 sm:p-3 flex items-stretch gap-2.5 sm:gap-3 shadow-xs transition-all hover:shadow-md ${
                          isDarkArena
                            ? "bg-[#121927] border-white/10 hover:border-[#FF6B00]/40"
                            : "bg-white border-slate-200/90 hover:border-orange-300"
                        }`}
                      >
                        {/* Left Date Column */}
                        <div
                          className={`w-[58px] shrink-0 rounded-xl border flex flex-col items-center justify-center py-2 px-1 gap-0.5 ${
                            isDarkArena
                              ? "bg-[#0B111D] border-white/10"
                              : "bg-slate-50 border-slate-100"
                          }`}
                        >
                          <span
                            className={`font-display text-lg font-extrabold leading-none tabular-nums ${
                              isDarkArena ? "text-white" : "text-slate-900"
                            }`}
                          >
                            {dp.day}
                          </span>
                          <span
                            className={`text-[10.5px] font-semibold leading-none ${
                              isDarkArena ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            {dp.month}
                          </span>
                          <span
                            className={`mt-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold leading-none ${
                              dp.isToday
                                ? "bg-[#FF6B00] text-white"
                                : isDarkArena
                                ? "bg-white/10 text-slate-300"
                                : "bg-slate-200/80 text-slate-600"
                            }`}
                          >
                            {dp.tag}
                          </span>
                        </div>

                        {/* Right Match Info */}
                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3
                                className={`font-display text-sm sm:text-[15px] font-extrabold truncate leading-tight ${
                                  isDarkArena ? "text-white" : "text-slate-900"
                                }`}
                              >
                                {cardTitle}
                              </h3>
                              {subMeta && (
                                <p
                                  className={`inline-flex items-center gap-1 text-[11px] truncate max-w-full mt-0.5 ${
                                    isDarkArena ? "text-slate-400" : "text-slate-500"
                                  }`}
                                >
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{subMeta}</span>
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 tabular-nums ${
                                  isDarkArena
                                    ? "bg-red-500/15 text-red-300"
                                    : "bg-red-50 text-red-600"
                                }`}
                              >
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>{dp.time}</span>
                              </span>
                              {dp.countdown && (
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold whitespace-nowrap tabular-nums ${
                                    isDarkArena
                                      ? "bg-[#FF6B00]/20 text-[#FF9B52]"
                                      : "bg-orange-50 text-[#EA580C]"
                                  }`}
                                >
                                  {dp.countdown}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamAvatar
                                  name={stream.teamAName || "Team A"}
                                  logoUrl={stream.teamALogo}
                                  size="xs"
                                />
                                <span
                                  className={`text-[11px] sm:text-xs font-bold truncate max-w-[78px] sm:max-w-[110px] ${
                                    isDarkArena ? "text-slate-100" : "text-slate-900"
                                  }`}
                                >
                                  {stream.teamAName || "Team A"}
                                </span>
                              </div>

                              <span
                                className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase shrink-0 ${
                                  isDarkArena
                                    ? "bg-white/10 text-slate-300"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                VS
                              </span>

                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamAvatar
                                  name={stream.teamBName || "Team B"}
                                  logoUrl={stream.teamBLogo}
                                  size="xs"
                                />
                                <span
                                  className={`text-[11px] sm:text-xs font-bold truncate max-w-[78px] sm:max-w-[110px] ${
                                    isDarkArena ? "text-slate-100" : "text-slate-900"
                                  }`}
                                >
                                  {stream.teamBName || "Team B"}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                aria-label={
                                  copiedStreamId === stream.id
                                    ? isHi
                                      ? "लिंक कॉपी हुआ"
                                      : "Link copied"
                                    : isHi
                                    ? "मैच शेयर करें"
                                    : "Share match"
                                }
                                title={
                                  copiedStreamId === stream.id
                                    ? isHi
                                      ? "कॉपी हो गया!"
                                      : "Copied!"
                                    : isHi
                                    ? "शेयर करें"
                                    : "Share"
                                }
                                onClick={(e) => void handleQuickShareStream(e, stream)}
                                className={`min-h-[32px] w-[32px] rounded-xl border inline-flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-[.96] ${
                                  copiedStreamId === stream.id
                                    ? isDarkArena
                                      ? "bg-emerald-500/20 border-emerald-400/35 text-emerald-300"
                                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                                    : isDarkArena
                                    ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                {copiedStreamId === stream.id ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Share2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                aria-pressed={reminded}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  void toggleReminder(stream);
                                }}
                                className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-all active:scale-[.96] whitespace-nowrap ${
                                  reminded
                                    ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                                    : isDarkArena
                                    ? "bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF8A33] hover:bg-[#FF6B00]/25"
                                    : "bg-orange-50 border-orange-200/80 text-[#EA580C] hover:bg-orange-100"
                                }`}
                              >
                                {reminded ? (
                                  <BellRing className="w-3 h-3 shrink-0" />
                                ) : (
                                  <Bell className="w-3 h-3 shrink-0" />
                                )}
                                <span>
                                  {reminded
                                    ? t("home.reminded", "Reminded")
                                    : t("home.remindMe", "Remind Me")}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Sports Filter Sheet Modal */}
      {filterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("updates.sport", "Sport")}
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilterOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col max-h-[85vh] overflow-hidden ${
              isDarkArena
                ? "bg-[#121927] border-white/10 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div
              className={`shrink-0 flex items-center justify-between gap-2 px-5 py-4 border-b ${
                isDarkArena ? "border-white/10" : "border-slate-100"
              }`}
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#FF6B00]" />
                <h3 className="font-display font-bold text-base">
                  {t("updates.sport", "Sport")} · {t("updates.filter", "Filter")}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label={isHi ? "फ़िल्टर मोडल बंद करें" : "Close filter modal"}
                className={`min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center cursor-pointer ${
                  isDarkArena
                    ? "text-slate-300 hover:bg-white/10"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={sportFilter === "ALL"}
                  onClick={() => {
                    setSportFilter("ALL");
                    setFilterOpen(false);
                  }}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    sportFilter === "ALL"
                      ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                      : isDarkArena
                      ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {t("common.allSports", "All Sports")}
                </button>

                {SPORT_OPTIONS.map((sp) => {
                  const active = sportFilter === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSportFilter(sp);
                        setFilterOpen(false);
                      }}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                        active
                          ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                          : isDarkArena
                          ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {sp}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className={`shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t flex items-center justify-end gap-2 ${
                isDarkArena ? "border-white/10 bg-[#0E1522]" : "border-slate-100 bg-slate-50/70"
              }`}
            >
              {sportFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => {
                    setSportFilter("ALL");
                    setFilterOpen(false);
                  }}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    isDarkArena
                      ? "bg-white/10 text-slate-100 hover:bg-white/15"
                      : "bg-slate-200/80 text-slate-800 hover:bg-slate-300/80"
                  }`}
                >
                  {t("updates.reset", "Reset")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] text-white hover:bg-[#EA580C] cursor-pointer"
              >
                {t("common.done", "Done")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

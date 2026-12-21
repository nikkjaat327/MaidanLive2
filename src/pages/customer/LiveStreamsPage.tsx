import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Lock, Radio, Search, SlidersHorizontal, X } from "lucide-react";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { LiveStreamData } from "../../types/index.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import {
  getSocketClient,
  retainFeedRoom,
} from "../../services/socket/socketClient.ts";
import { usePullToRefresh } from "../../context/PullToRefreshContext.tsx";
import { StreamCard } from "../../components/streaming/StreamCard.tsx";
import { CardGridSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { MatchStatusBadge } from "../../components/common/MatchStatusBadge.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";
import {
  getCachedViewerData,
  setCachedViewerData,
} from "../../utils/viewerCache.ts";
import { useStreamsListQuery } from "../../hooks/queries/useMatchesQueries.ts";
import { useFollowingFeedQuery } from "../../hooks/queries/useEngagementQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import {
  isNearMeActivePref,
  useNearMePreference,
  useNearMeRanked,
} from "../../utils/locationPref.ts";
import {
  usePreferredSport,
  useSpoilerFreeMode,
} from "../../utils/viewerPreferences.ts";

export function LiveStreamsPage() {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;

  const cachedStreams = useMemo(
    () => getCachedViewerData<LiveStreamData[]>("live_streams_list_v1"),
    [],
  );
  const { preferredSport, setPreferredSport } = usePreferredSport();
  const { spoilerFree } = useSpoilerFreeMode();
  const sportFilter = preferredSport || "ALL";
  const setSportFilter = (next: string) => setPreferredSport(next);
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  const [errorDismissed, setErrorDismissed] = useState(false);

  const streamsQuery = useStreamsListQuery();
  const followingQuery = useFollowingFeedQuery(Boolean(customerUser));

  const streams = streamsQuery.data || cachedStreams || [];
  const followedMatches = useMemo(() => {
    if (!customerUser || !followingQuery.data) return [];
    return followingQuery.data.liveMatches || [];
  }, [customerUser, followingQuery.data]);

  const loading = streamsQuery.isPending && streams.length === 0;
  const error =
    !errorDismissed && streamsQuery.isError && streams.length === 0
      ? extractApiError(streamsQuery.error, "Failed to load live streams.")
      : null;

  useEffect(() => {
    if (streamsQuery.data) {
      setCachedViewerData("live_streams_list_v1", streamsQuery.data);
    }
  }, [streamsQuery.data]);

  const fetchStreams = useCallback(async () => {
    setErrorDismissed(false);
    await Promise.all([
      streamsQuery.refetch(),
      customerUser ? followingQuery.refetch() : Promise.resolve(),
    ]);
  }, [streamsQuery, followingQuery, customerUser]);

  usePullToRefresh(fetchStreams);
  useScrollRestoration(`live_streams:LIVE:${sportFilter}`, {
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

  const filteredBase = useMemo(
    () =>
      streams.filter((s) => {
        if (s.status !== "LIVE") return false;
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
      }),
    [streams, sportFilter, search],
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

  const filteredEntries = useNearMeRanked(
    filteredBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked;

  return (
    <div className="relative w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-7 pb-24">
      {/* Decorative top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-[#FF6B00]/10 via-transparent to-transparent"
      />

      {/* Header */}
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF6B00]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] animate-pulse" />
              {t("live.liveCoverage", "Live Coverage")}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-tight text-slate-900 mt-1">
              {t("live.title", "Live & Scheduled Broadcasts")}
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-xl">
              {t("live.subtitle")}
            </p>
          </div>

          <div className="flex flex-col gap-2 w-full sm:w-auto sm:min-w-[360px] shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("live.searchPlaceholder")}
                  className={`w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm border rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                    isDarkArena
                      ? "bg-[#121927] border-white/15 text-white placeholder:text-slate-400"
                      : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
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
                className={`min-h-[44px] min-w-[44px] h-[44px] w-[44px] rounded-2xl border inline-flex items-center justify-center shrink-0 shadow-sm cursor-pointer transition-all active:scale-[.97] ${
                  sportFilter !== "ALL"
                    ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                    : isDarkArena
                    ? "bg-[#121927] border-white/15 text-slate-100 hover:bg-white/10"
                    : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {isNearMeActive && (
              <span className="self-start text-[11px] font-medium text-[#EA580C] bg-orange-50 border border-orange-200/70 rounded-md px-2 py-0.5 whitespace-nowrap">
                Near to far
                {nearMePref.radiusKm ? ` · ${nearMePref.radiusKm} km` : ""}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Followed Teams Quick Ticker */}
      {followedMatches.length > 0 && (
        <section aria-label="Followed teams" className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#FF6B00]" />
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t("live.followedTeams")}
            </p>
          </div>
          <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
            {followedMatches.map((fm) => {
              const fmId = fm.id || fm._id;
              const liveObj = streams.find((s) => (s.id || s._id) === fmId);
              const activeScore = liveObj?.score || fm.score;
              return (
                <Link
                  key={`live-fol-${fm.id}`}
                  to={`/live/${fm.id}`}
                  className="min-w-[240px] max-w-[280px] shrink-0 bg-white border border-slate-200 hover:border-[#FF6B00]/50 hover:-translate-y-0.5 hover:shadow-lg rounded-2xl px-3.5 py-3 flex flex-col gap-1.5 transition-all duration-200"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-bold text-[#FF6B00]">
                      <Heart className="w-3 h-3" />
                      <span>{fm.gameName || "Followed"}</span>
                    </span>
                    <MatchStatusBadge
                      stream={liveObj || fm}
                      score={activeScore}
                      compact
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {fm.matchTitle ||
                      `${fm.teamAName || "Team A"} vs ${
                        fm.teamBName || "Team B"
                      }`}
                  </p>
                  {activeScore && !(spoilerFree && (liveObj?.status || fm.status) === "ENDED") && (
                    <p className="font-mono tabular-nums text-[11px] font-semibold text-slate-600">
                      {activeScore.teamAScore} - {activeScore.teamBScore}
                    </p>
                  )}
                  {spoilerFree && (liveObj?.status || fm.status) === "ENDED" && (
                    <p className="text-[11px] font-semibold text-[#EA580C]">
                      {t("match.spoilerHidden", "Score hidden (Spoiler-Free)")}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Auth gate */}
      {!authLoading && !isAuthenticated && (
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-800 shadow-lg shadow-slate-950/20">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/25 text-[#FF8A33] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </span>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Sign in is required to play live streams, match highlights, and
              full replays.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login?next=%2Flive"
              className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-lg shadow-orange-600/20 transition-all active:scale-[.97] hover:opacity-95"
            >
              Sign In
            </Link>
            <Link
              to="/register?next=%2Flive"
              className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold hover:bg-white/20 transition-all active:scale-[.97]"
            >
              Create Account
            </Link>
          </div>
        </div>
      )}

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setErrorDismissed(true)}
      />

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && streams.length === 0 ? (
        <OfflineState onRetry={() => void fetchStreams()} />
      ) : error && streams.length === 0 ? (
        <ErrorState message={error} onRetry={() => void fetchStreams()} />
      ) : filteredEntries.length === 0 ? (
        <EmptyState
          variant="matches"
          icon={<Radio className="w-6 h-6" />}
          title={t("home.noLiveTitle", "No live matches right now")}
          description={
            sportFilter !== "ALL" || search.trim()
              ? t(
                  "home.noLiveSportDesc",
                  "No live matches for this filter right now. Clear the filter to see all live action.",
                )
              : t(
                  "home.noLiveDesc",
                  "Catch recent highlights or check back when the next match goes live.",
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
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
              >
                {t("common.allSports", "All Sports")}
              </button>
            ) : (
              <Link
                to="/replays"
                className={`min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold ${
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredEntries.map(({ item: stream, distanceKm }) => (
            <StreamCard
              key={stream.id}
              stream={stream}
              to={`/live/${stream.id}`}
              distanceKm={distanceKm}
            />
          ))}
        </div>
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
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto ${
              isDarkArena
                ? "bg-[#121927] border-white/10 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 pb-3 border-b ${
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
                aria-label="Close filter modal"
                className={`min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center cursor-pointer ${
                  isDarkArena
                    ? "text-slate-300 hover:bg-white/10"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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

            {sportFilter !== "ALL" && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSportFilter("ALL");
                    setFilterOpen(false);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    isDarkArena
                      ? "bg-white/10 text-slate-100 hover:bg-white/15"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {t("updates.reset", "Reset")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

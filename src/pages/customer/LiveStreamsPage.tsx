import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Heart, Lock, Radio, Search } from "lucide-react";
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
import { NearMeControl } from "../../components/common/NearMeControl.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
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
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;

  const cachedStreams = useMemo(
    () => getCachedViewerData<LiveStreamData[]>("live_streams_list_v1"),
    [],
  );
  const { preferredSport, setPreferredSport } = usePreferredSport();
  const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "LIVE" | "UPCOMING" | "ENDED"
  >("ALL");
  const sportFilter = preferredSport || "ALL";
  const setSportFilter = (next: string) => setPreferredSport(next);
  const [search, setSearch] = useState("");
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  const [errorDismissed, setErrorDismissed] = useState(false);

  const streamsQuery = useStreamsListQuery();
  const followingQuery = useFollowingFeedQuery(Boolean(customerUser));

  const streams = streamsQuery.data || cachedStreams || [];
  const followedMatches = useMemo(() => {
    if (!customerUser || !followingQuery.data) return [];
    return [
      ...(followingQuery.data.liveMatches || []),
      ...(followingQuery.data.upcomingMatches || []).slice(0, 4),
    ];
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
  useScrollRestoration(`live_streams:${statusFilter}:${sportFilter}`, {
    ready: !loading,
  });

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
        if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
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
    [streams, statusFilter, sportFilter, search],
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

          <div className="relative w-full sm:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("live.searchPlaceholder")}
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
            />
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

      {/* Filters */}
      <section
        aria-label="Filters"
        className="space-y-3 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-sm"
      >
        <div className="flex flex-col gap-3">
          {/* Status segmented control + Near Me */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 max-w-full">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full no-scrollbar">
                {(["ALL", "LIVE", "UPCOMING", "ENDED"] as const).map((st) => {
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(st)}
                      className={`min-h-[40px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 active:scale-[.97] ${
                        active
                          ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
                          : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
                      }`}
                    >
                      {st === "ALL"
                        ? t("live.allStreams")
                        : st === "LIVE"
                        ? t("live.liveNow")
                        : st === "UPCOMING"
                        ? t("live.upcoming")
                        : t("live.ended")}
                    </button>
                  );
                })}
              </div>

              {/* <NearMeControl
                compact
                defaultCityHint={customerUser?.city || ""}
              /> */}

              {isNearMeActive && (
                <span className="text-[11px] font-medium text-[#EA580C] bg-orange-50 border border-orange-200/70 rounded-md px-2 py-1 whitespace-nowrap">
                  Near to far
                  {nearMePref.radiusKm ? ` · ${nearMePref.radiusKm} km` : ""}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-pressed={statusFilter === "LIVE"}
                onClick={() => setStatusFilter((prev) => (prev === "LIVE" ? "ALL" : "LIVE"))}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                  statusFilter === "LIVE"
                    ? "bg-red-600 border-red-600 text-white shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === "LIVE" ? "bg-white animate-pulse" : "bg-red-500"}`} />
                <span>{t("live.liveOnly", "Live Only")}</span>
              </button>

              <button
                type="button"
                aria-pressed={spoilerFree}
                onClick={toggleSpoilerFree}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                  spoilerFree
                    ? "bg-[#EA580C] border-[#EA580C] text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {spoilerFree ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{t("replays.spoilerFree", "Spoiler-Free")}: {spoilerFree ? "ON" : "OFF"}</span>
              </button>
            </div>
          </div>

          {/* Sport filter chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              aria-pressed={sportFilter === "ALL"}
              onClick={() => setSportFilter("ALL")}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-all active:scale-[.97] ${
                sportFilter === "ALL"
                  ? "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-950/20"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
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
                  onClick={() => setSportFilter(sp)}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-all active:scale-[.97] ${
                    active
                      ? "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-950/20"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {sp}
                </button>
              );
            })}
          </div>
        </div>
      </section>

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
          title="No streams match your filters"
          description="Try clearing your search query, Near Me radius, or switching to All Streams."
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
    </div>
  );
}

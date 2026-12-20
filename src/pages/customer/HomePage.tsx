import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  ChevronRight,
  Eye,
  EyeOff,
  Film,
  Heart,
  History,
  Lock,
  MapPin,
  Play,
  PlaySquare,
  Radio,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { HERO_BANNER_IMAGE } from "../../constants/sports.ts";
import { LiveStreamData } from "../../types/index.ts";
import { platformOpsService } from "../../services/platformOps/platformOpsService.ts";
import { academyService } from "../../services/academies/academyService.ts";
import {
  reelService,
  type ReelItem,
} from "../../services/community/reelService.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import {
  getSocketClient,
  retainFeedRoom,
} from "../../services/socket/socketClient.ts";
import { CACHE_POLICIES, queryKeys } from "../../cache/queryKeys.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";
import { usePullToRefresh } from "../../context/PullToRefreshContext.tsx";
import {
  usePreferredSport,
  useSpoilerFreeMode,
} from "../../utils/viewerPreferences.ts";
import { formatCricketOvers } from "../../utils/cricketScoring.ts";
import {
  getNextYouTubeThumbnailFallback,
  resolveStreamThumbnailUrl,
} from "../../utils/youtube.ts";
import { StreamCard } from "../../components/streaming/StreamCard.tsx";
import { CardGridSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { ImagePlaceholder } from "../../components/common/ImagePlaceholder.tsx";
import { AppImage } from "../../components/common/AppImage.tsx";
import { VideoThumbnail } from "../../components/common/VideoThumbnail.tsx";
import { TeamAvatar } from "../../components/common/TeamAvatar.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { PWAInstallButton } from "../../components/common/PWAInstallButton.tsx";
import {
  RecentMatchEntry,
  recentlyWatchedStore,
} from "../../utils/recentlyWatched.ts";
import { MatchStatusBadge } from "../../components/common/MatchStatusBadge.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { useEnvAssets } from "../../hooks/useEnvAssets.ts";
import {
  getCachedViewerData,
  setCachedViewerData,
} from "../../utils/viewerCache.ts";
import {
  useReplaysListQuery,
  useStreamsListQuery,
} from "../../hooks/queries/useMatchesQueries.ts";
import { useTournamentsListQuery } from "../../hooks/queries/useTournamentsQueries.ts";
import {
  useFollowingFeedQuery,
  useSponsorsQuery,
} from "../../hooks/queries/useEngagementQueries.ts";
import { useMyPlayerSummaryQuery } from "../../hooks/queries/usePlayersQueries.ts";
import { useMyTeamsQuery } from "../../hooks/queries/useTeamsQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { formatDistanceKm } from "../../utils/geoDistance.ts";
import {
  matchesPreferredCity,
  useNearMePreference,
  useNearMeRanked,
} from "../../utils/locationPref.ts";

function formatCompactCount(n: number | null | undefined): string {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num) || num <= 0) return "0";
  if (num >= 1_000_000)
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(num);
}

function formatTournamentDateRange(
  startIso?: string | null,
  endIso?: string | null,
): string {
  if (!startIso && !endIso) return "Schedule TBA";
  const start = startIso ? new Date(startIso) : null;
  const end = endIso ? new Date(endIso) : null;
  if (start && Number.isNaN(start.getTime())) return "Schedule TBA";
  if (start && end && !Number.isNaN(end.getTime())) {
    const sameMonth =
      start.getMonth() === end.getMonth() &&
      start.getFullYear() === end.getFullYear();
    if (sameMonth) {
      return `${start.getDate()} - ${end.getDate()} ${end.toLocaleDateString(
        undefined,
        {
          month: "short",
          year: "numeric",
        },
      )}`;
    }
    return `${start.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
    })} - ${end.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`;
  }
  return start
    ? start.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Schedule TBA";
}

function SportGlyph({
  sport,
  className = "w-6 h-6",
}: {
  sport: "Cricket" | "Kabaddi" | "Volleyball" | "Football";
  className?: string;
}) {
  if (sport === "Cricket") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M15.8 3.6l4.6 4.6-8.7 8.7-4.6-4.6 8.7-8.7z"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M7.8 16.2l-3.9 3.9"
          stroke="#F59E0B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle
          cx="17.5"
          cy="17.5"
          r="2.7"
          fill="#EF4444"
          stroke="#B91C1C"
          strokeWidth="1.1"
        />
      </svg>
    );
  }
  if (sport === "Kabaddi") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="8.5" cy="6" r="2.3" fill="#EF4444" />
        <circle cx="15.5" cy="6.5" r="2.1" fill="#F97316" />
        <path
          d="M5 18l2.6-6.2 3.4 2.1L14.5 11l4.5 6.8"
          fill="none"
          stroke="#EF4444"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (sport === "Volleyball") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="8.5"
          fill="#F97316"
          stroke="#EA580C"
          strokeWidth="1.4"
        />
        <path
          d="M4.2 10.5c3.8-.5 7.5 1 9.8 4.4M10 3.8c-.3 3.7 1.3 7.4 4.8 9.7M19.5 13.5c-3.4.5-7-1-9.3-4.3"
          fill="none"
          stroke="#FFF7ED"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="#22C55E"
        stroke="#16A34A"
        strokeWidth="1.4"
      />
      <polygon
        points="12,7.5 15.6,10.2 14.2,14.5 9.8,14.5 8.4,10.2"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function renderCardSportGlyph(sportName?: string | null) {
  if (
    sportName === "Cricket" ||
    sportName === "Kabaddi" ||
    sportName === "Volleyball" ||
    sportName === "Football"
  ) {
    return <SportGlyph sport={sportName} className="w-3.5 h-3.5 shrink-0" />;
  }
  return <Radio className="w-3 h-3 text-[#FF6B00] shrink-0" />;
}

export function HomePage() {
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isOnline = useOnlineStatus();
  const { backdrops, sportShortcutIcons } = useEnvAssets();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [backdrops.heroBanner]);

  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;

  const initialStreams = useMemo(
    () => getCachedViewerData<LiveStreamData[]>("home_streams_v1"),
    [],
  );
  const initialTournaments = useMemo(
    () => getCachedViewerData<any[]>("home_tournaments_v1") || [],
    [],
  );
  const initialSponsors = useMemo(
    () => getCachedViewerData<any[]>("home_sponsors_v1") || [],
    [],
  );

  const { preferredSport, setPreferredSport } = usePreferredSport();
  const selectedSport = preferredSport || "ALL";
  const setSelectedSport = (next: string) => setPreferredSport(next || "ALL");
  const [forYouTab, setForYouTab] = useState<"reels" | "highlights" | "skills">(
    "reels",
  );
  const [heroIndex, setHeroIndex] = useState(0);
  const heroScrollRef = useRef<HTMLDivElement | null>(null);
  const nearMePref = useNearMePreference();
  const [recentMatches, setRecentMatches] = useState<RecentMatchEntry[]>(() =>
    recentlyWatchedStore.getMatches(),
  );
  const [errorDismissed, setErrorDismissed] = useState(false);
  const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();
  const trackedSponsorsRef = useRef<Set<string>>(new Set());

  const streamsQuery = useStreamsListQuery();
  const replaysQuery = useReplaysListQuery(false, "", isAuthenticated);
  const tournamentsQuery = useTournamentsListQuery();
  const sponsorsQuery = useSponsorsQuery({ placement: "home_feed" });
  const followingQuery = useFollowingFeedQuery(Boolean(customerUser));
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const academySummaryQuery = useQuery({
    queryKey: queryKeys.myAcademySummary(customerScope),
    queryFn: () => academyService.getMySummary(),
    enabled: isCustomer && Boolean(customerUser),
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
  const reelsQuery = useQuery({
    queryKey: queryKeys.reelsFeed(customerScope, {
      feedMode: "for-you",
      sportType: selectedSport,
      limit: 12,
    }),
    queryFn: () =>
      reelService.listReels(
        {
          limit: 12,
          sportType: selectedSport !== "ALL" ? selectedSport : undefined,
          feedMode: "for-you",
        },
        Boolean(customerUser),
      ),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
    gcTime: CACHE_POLICIES.communityFeed.gcTime,
  });

  const streams = streamsQuery.data || initialStreams || [];
  const replays = isAuthenticated ? replaysQuery.data || [] : [];
  const tournaments = tournamentsQuery.data || initialTournaments;
  const homeSponsors = sponsorsQuery.data || initialSponsors;
  const reelsList: ReelItem[] = reelsQuery.data?.reels || [];

  const followedMatches = useMemo(() => {
    if (!customerUser || !followingQuery.data) return [];
    return [
      ...(followingQuery.data.liveMatches || []),
      ...(followingQuery.data.upcomingMatches || []).slice(0, 6),
    ];
  }, [customerUser, followingQuery.data]);

  const loading = streamsQuery.isPending && streams.length === 0;
  const error =
    !errorDismissed && streamsQuery.isError && streams.length === 0
      ? extractApiError(
          streamsQuery.error,
          "Unable to load broadcasts from server.",
        )
      : null;

  useEffect(() => {
    if (streamsQuery.data) {
      setCachedViewerData("home_streams_v1", streamsQuery.data);
    }
  }, [streamsQuery.data]);

  useEffect(() => {
    if (tournamentsQuery.data) {
      setCachedViewerData("home_tournaments_v1", tournamentsQuery.data);
    }
  }, [tournamentsQuery.data]);

  useEffect(() => {
    if (sponsorsQuery.data) {
      setCachedViewerData("home_sponsors_v1", sponsorsQuery.data);
      sponsorsQuery.data.forEach((sp) => {
        if (!trackedSponsorsRef.current.has(sp.id)) {
          trackedSponsorsRef.current.add(sp.id);
          void platformOpsService.trackSponsorImpression(sp.id);
        }
      });
    }
  }, [sponsorsQuery.data]);

  const refetchRef = useRef({
    streams: streamsQuery.refetch,
    replays: replaysQuery.refetch,
    tournaments: tournamentsQuery.refetch,
    sponsors: sponsorsQuery.refetch,
    following: followingQuery.refetch,
    reels: reelsQuery.refetch,
  });
  refetchRef.current = {
    streams: streamsQuery.refetch,
    replays: replaysQuery.refetch,
    tournaments: tournamentsQuery.refetch,
    sponsors: sponsorsQuery.refetch,
    following: followingQuery.refetch,
    reels: reelsQuery.refetch,
  };

  const loadData = useCallback(async () => {
    setErrorDismissed(false);
    await Promise.all([
      refetchRef.current.streams(),
      isAuthenticated ? refetchRef.current.replays() : Promise.resolve(),
      refetchRef.current.tournaments(),
      refetchRef.current.sponsors(),
      refetchRef.current.reels(),
      customerUser ? refetchRef.current.following() : Promise.resolve(),
    ]);
  }, [isAuthenticated, customerUser]);

  usePullToRefresh(loadData);
  useScrollRestoration("home_page", { ready: !loading });

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) {
        void refetchRef.current.streams();
      }
      hasConnectedOnce = true;
    };

    socket.on("connect", handleConnect);
    return () => {
      releaseFeed();
      socket.off("connect", handleConnect);
    };
  }, []);

  const filterItem = useCallback(
    (item: LiveStreamData) => {
      return (
        selectedSport === "ALL" ||
        item.gameName === selectedSport ||
        item.score?.sportType === selectedSport
      );
    },
    [selectedSport],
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

  const getTournamentGeoTarget = useCallback(
    (tour: any) => ({
      lat: tour.latitude ?? null,
      lng: tour.longitude ?? null,
      googleMapsUrl: tour.googleMapsUrl ?? null,
      locationText: tour.location ?? "",
    }),
    [],
  );

  const liveNowBase = useMemo(
    () => streams.filter((s) => s.status === "LIVE" && filterItem(s)),
    [streams, filterItem],
  );
  const upcomingBase = useMemo(
    () => streams.filter((s) => s.status === "UPCOMING" && filterItem(s)),
    [streams, filterItem],
  );
  const completedBase = useMemo(
    () => streams.filter((s) => s.status === "ENDED" && filterItem(s)),
    [streams, filterItem],
  );
  const replaysBase = useMemo(
    () => replays.filter(filterItem),
    [replays, filterItem],
  );
  const todaysBase = useMemo(() => {
    const todayStr = new Date().toDateString();
    return streams.filter((s) => {
      if (!filterItem(s)) return false;
      const d = s.matchDate || s.startedAt;
      return d ? new Date(d).toDateString() === todayStr : s.status === "LIVE";
    });
  }, [streams, filterItem]);

  const upcomingTournamentsBase = useMemo(
    () =>
      tournaments.filter(
        (tour) =>
          tour.status !== "COMPLETED" &&
          (selectedSport === "ALL" || tour.sportType === selectedSport),
      ),
    [tournaments, selectedSport],
  );

  const heroLiveNowBase = useMemo(
    () => streams.filter((s) => s.status === "LIVE"),
    [streams],
  );
  const heroCompletedBase = useMemo(
    () => streams.filter((s) => s.status === "ENDED"),
    [streams],
  );

  const heroLiveNow = useNearMeRanked(
    heroLiveNowBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked;
  const heroCompleted = useNearMeRanked(
    heroCompletedBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked;
  const heroReplays = useNearMeRanked(
    replays,
    nearMePref,
    getStreamGeoTarget,
  ).ranked;

  const liveNow = useNearMeRanked(
    liveNowBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked;
  const upcoming = useNearMeRanked(
    upcomingBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked;
  const completed = useNearMeRanked(
    completedBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked.slice(0, 6);
  const filteredReplays = useNearMeRanked(
    replaysBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked.slice(0, 6);
  const todaysMatches = useNearMeRanked(
    todaysBase,
    nearMePref,
    getStreamGeoTarget,
  ).ranked.slice(0, 4);
  const upcomingTournaments = useNearMeRanked(
    upcomingTournamentsBase,
    nearMePref,
    getTournamentGeoTarget,
  ).ranked.slice(0, 6);

  const highlightStreams = useMemo(() => {
    const merged = new Map<string, LiveStreamData>();
    for (const r of filteredReplays) {
      merged.set(r.item.id, r.item);
    }
    for (const c of completed) {
      if (!merged.has(c.item.id) && resolveStreamThumbnailUrl(c.item, true)) {
        merged.set(c.item.id, c.item);
      }
    }
    return Array.from(merged.values()).slice(0, 10);
  }, [filteredReplays, completed]);

  const fallbackHighlightCards = useMemo(() => {
    if (highlightStreams.length > 0) return highlightStreams;
    return completed.map((c) => c.item).slice(0, 10);
  }, [highlightStreams, completed]);

  const heroMatchSlides = useMemo(() => {
    if (heroLiveNow.length > 0)
      return heroLiveNow.slice(0, 4).map((r) => r.item);

    const merged = new Map<string, LiveStreamData>();
    for (const r of heroReplays) {
      merged.set(r.item.id, r.item);
    }
    for (const c of heroCompleted) {
      if (!merged.has(c.item.id) && resolveStreamThumbnailUrl(c.item, true)) {
        merged.set(c.item.id, c.item);
      }
    }
    const candidates =
      merged.size > 0
        ? Array.from(merged.values())
        : heroCompleted.map((c) => c.item);

    return [...candidates]
      .sort((a, b) => {
        const aTime =
          new Date(
            a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0,
          ).getTime() || 0;
        const bTime =
          new Date(
            b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0,
          ).getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, 4);
  }, [heroLiveNow, heroReplays, heroCompleted]);

  const totalHeroSlides = 1 + heroMatchSlides.length;
  const [heroInteractionPaused, setHeroInteractionPaused] = useState(false);

  useEffect(() => {
    if (heroIndex >= totalHeroSlides) {
      setHeroIndex(0);
    }
  }, [heroIndex, totalHeroSlides]);

  useEffect(() => {
    if (loading || totalHeroSlides <= 1 || heroInteractionPaused) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => {
        const next = (prev + 1) % totalHeroSlides;
        const container = heroScrollRef.current;
        if (container) {
          container.scrollTo({
            left: next * (container.clientWidth || 0),
            behavior: "smooth",
          });
        }
        return next;
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [loading, totalHeroSlides, heroInteractionPaused]);

  const streamByIdMap = new Map(streams.map((s) => [s.id || s._id, s]));
  const visibleFollowedTicker = followedMatches
    .map((m) => {
      const latest = streamByIdMap.get(m.id || m._id);
      return latest ? { ...m, ...latest, score: latest.score || m.score } : m;
    })
    .filter(filterItem)
    .slice(0, 8);

  const anyLiveMatchActive =
    !loading && streams.some((s) => s.status === "LIVE");
  const playerSummary = playerSummaryQuery.data;
  const academySummary = academySummaryQuery.data;
  const myTeams = myTeamsQuery.data?.teams || [];

  const skillReels = useMemo(() => {
    return [...reelsList]
      .sort((a, b) => {
        const aTagged = a.skillTag ? 1 : 0;
        const bTagged = b.skillTag ? 1 : 0;
        if (bTagged !== aTagged) return bTagged - aTagged;
        return (
          (b.likesCount || 0) +
          (b.viewsCount || 0) -
          ((a.likesCount || 0) + (a.viewsCount || 0))
        );
      })
      .slice(0, 10);
  }, [reelsList]);

  // Top Home route strip: For You, Live Now, Tournaments, Teams, Players, Academy, Leaderboard
  const topQuickNavLinks = useMemo(
    () => [
      { to: "/tournaments", label: t("nav.tournaments", "Tournaments") },
      { to: "/teams", label: t("nav.teams", "Teams") },
      { to: "/players", label: t("nav.players", "Players") },
      { to: "/academies", label: t("nav.academies", "Academy") },
      { to: "/leaderboards", label: t("nav.leaderboards", "Leaderboard") },
    ],
    [t],
  );

  function renderHeroScoreParts(stream: LiveStreamData) {
    const score = stream.score;
    const isCricket =
      score?.sportType === "Cricket" || stream.gameName === "Cricket";
    const cd = isCricket ? score?.sportSpecificDetails : null;
    if (!score) {
      return {
        teamAText: stream.status === "UPCOMING" ? "Ready" : "--",
        teamASub: "",
        teamBText: stream.status === "UPCOMING" ? "Upcoming" : "--",
        teamBSub: "",
      };
    }
    if (isCricket && cd) {
      const aRuns = cd.teamARuns ?? score.teamAScore ?? 0;
      const aWkts = cd.teamAWickets ?? 0;
      const aBalls = cd.teamABalls ?? 0;
      const bRuns = cd.teamBRuns ?? score.teamBScore ?? 0;
      const bWkts = cd.teamBWickets ?? 0;
      const bBalls = cd.teamBBalls ?? 0;
      const bYetToBat =
        stream.status === "LIVE" &&
        bRuns === 0 &&
        bWkts === 0 &&
        bBalls === 0 &&
        cd.battingTeam === "A";
      return {
        teamAText: `${aRuns}/${aWkts}`,
        teamASub: aBalls > 0 ? `(${formatCricketOvers(aBalls)} Ov)` : "",
        teamBText: bYetToBat ? "Yet to bat" : `${bRuns}/${bWkts}`,
        teamBSub: bBalls > 0 ? `(${formatCricketOvers(bBalls)} Ov)` : "",
      };
    }
    return {
      teamAText: String(score.teamAScore ?? 0),
      teamASub: "",
      teamBText: String(score.teamBScore ?? 0),
      teamBSub: "",
    };
  }

  return (
    <div className="relative isolate space-y-5 md:space-y-7 pb-24 md:pb-8">
      {/* Top Tabs: For You, Live Now, Tournaments, Teams, Players, Academy, Leaderboard */}
      <div className="w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2.5 md:pt-4">
        <nav
          aria-label="Home quick navigation"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5 snap-x scroll-px-3"
        >
          <button
            type="button"
            onClick={() => {
              setSelectedSport("ALL");
              document
                .getElementById("for-you-section")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white border border-[#FF6B00] text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 shadow-md shadow-orange-600/15 cursor-pointer transition-all active:scale-[.97] snap-start"
          >
            For You
          </button>

          <Link
            to="/live"
            className={`relative min-h-[38px] px-3.5 py-1.5 rounded-full border text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all active:scale-[.97] snap-start shadow-sm ${
              isDarkArena
                ? "bg-[#111726] border-white/15 hover:border-white/30 text-slate-100"
                : "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
            }`}
          >
            <span>Live Now</span>
            {anyLiveMatchActive && (
              <span
                className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse"
                aria-label="Live matches active"
              />
            )}
          </Link>

          {topQuickNavLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full border text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center transition-all active:scale-[.97] snap-start shadow-sm ${
                isDarkArena
                  ? "bg-[#111726] border-white/15 hover:border-white/30 text-slate-100"
                  : "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Featured Hero Carousel: Welcome Card first -> auto-scrolls after 4s to Live Match or Latest Completed Highlight */}
      <div className="w-full mx-auto px-3 sm:px-5 lg:px-8">
        {loading ? (
          <div className="h-[230px] sm:h-[280px] rounded-[1.5rem] bg-[#121927] animate-pulse border border-white/10" />
        ) : (
          <section
            aria-label="Featured Broadcasts"
            className="space-y-3"
            onMouseEnter={() => setHeroInteractionPaused(true)}
            onMouseLeave={() => setHeroInteractionPaused(false)}
            onTouchStart={() => setHeroInteractionPaused(true)}
            onTouchEnd={() => setHeroInteractionPaused(false)}
          >
            <div
              ref={heroScrollRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const width = el.clientWidth || 1;
                const nextIdx = Math.round(el.scrollLeft / width);
                if (
                  nextIdx !== heroIndex &&
                  nextIdx >= 0 &&
                  nextIdx < totalHeroSlides
                ) {
                  setHeroIndex(nextIdx);
                }
              }}
              className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth rounded-2xl shadow-lg shadow-slate-950/10 ring-1 ring-black/5"
            >
              {/* Slide 0: Grassroots Welcome Banner (Always shown first) */}
              <div className="w-full shrink-0 snap-center relative min-h-[210px] sm:min-h-[260px] lg:min-h-[290px] bg-[#0B101B] text-white rounded-2xl overflow-hidden border border-white/10 flex items-center">
                <img
                  src={
                    !heroImgFailed ? backdrops.heroBanner : HERO_BANNER_IMAGE
                  }
                  alt="Community sports ground under evening floodlights"
                  referrerPolicy="no-referrer"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => {
                    if (
                      !heroImgFailed &&
                      backdrops.heroBanner !== HERO_BANNER_IMAGE
                    ) {
                      setHeroImgFailed(true);
                    }
                  }}
                  className="absolute inset-0 w-full h-full object-cover opacity-50"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080C16] via-[#080C16]/70 to-[#080C16]/35" />

                <div className="relative px-4 py-5 sm:px-7 sm:py-7 w-full">
                  <div className="max-w-2xl space-y-2.5">
                    <p className="text-[11px] sm:text-xs font-bold text-[#FF6B00] tracking-wide uppercase">
                      {t("hero.badge")}
                    </p>
                    <h1 className="font-display text-[1.55rem] sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.08] text-balance drop-shadow-sm">
                      {t("hero.title")}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                      {t("hero.subtitle")}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      <Link
                        to="/live"
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        <span>{t("hero.watchLive")}</span>
                      </Link>
                      <Link
                        to="/tournaments"
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-white/10 border border-white/20 rounded-xl hover:bg-white/20 transition-colors"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>{t("hero.browseTournaments")}</span>
                      </Link>
                      <PWAInstallButton />
                    </div>
                  </div>
                </div>
              </div>

              {/* Slides 1+: Live Match Cards (if available) OR Latest Completed Match Highlight Cards */}
              {heroMatchSlides.map((stream) => {
                const isHighlight = stream.status !== "LIVE";
                const thumbUrl =
                  resolveStreamThumbnailUrl(stream, isHighlight) ||
                  (!heroImgFailed ? backdrops.heroBanner : HERO_BANNER_IMAGE);
                const displayTitle =
                  stream.matchTitle ||
                  `${stream.teamAName || "Team A"} vs ${
                    stream.teamBName || "Team B"
                  }`;
                const scoreParts = renderHeroScoreParts(stream);
                const showViewers =
                  !isHighlight &&
                  typeof stream.activeViewers === "number" &&
                  stream.viewerCountVisibility === "public";
                const highlightViews =
                  stream.replayViewsCount ?? stream.totalViewsCount ?? 0;
                const targetUrl =
                  isHighlight &&
                  (stream.replayVideoId || stream.replayPublished)
                    ? `/live/${stream.id}?mode=replay`
                    : `/live/${stream.id}`;

                return (
                  <Link
                    key={stream.id}
                    to={targetUrl}
                    className="w-full shrink-0 snap-center relative min-h-[210px] sm:min-h-[260px] lg:min-h-[290px] bg-[#0B101B] text-white rounded-2xl overflow-hidden border border-white/10 flex flex-col justify-between p-3.5 sm:p-5 group"
                  >
                    <img
                      src={thumbUrl}
                      alt={displayTitle}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const nextYt = getNextYouTubeThumbnailFallback(
                          e.currentTarget.src,
                        );
                        if (nextYt) {
                          e.currentTarget.src = nextYt;
                          return;
                        }
                        if (e.currentTarget.src !== HERO_BANNER_IMAGE) {
                          e.currentTarget.src = HERO_BANNER_IMAGE;
                        }
                      }}
                      className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#080C16]/90 via-[#080C16]/45 to-[#080C16]/25" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080C16] via-transparent to-[#080C16]/30" />

                    {/* Top Row: LIVE or HIGHLIGHT + Viewer Count */}
                    <div className="relative flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isHighlight ? (
                          <span className="px-2.5 py-0.5 rounded-md bg-[#FF6B00] text-white text-[11px] font-bold uppercase tracking-wider">
                            HIGHLIGHT
                          </span>
                        ) : (
                          <MatchStatusBadge
                            stream={stream}
                            score={stream.score}
                            dark
                            compact
                          />
                        )}
                        {showViewers && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-black/70 border border-white/10 text-white font-mono text-[11px] font-semibold tabular-nums">
                            <Eye className="w-3 h-3 text-slate-200" />
                            <span>
                              {formatCompactCount(stream.activeViewers)}
                            </span>
                          </span>
                        )}
                        {isHighlight && highlightViews > 0 && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-black/70 border border-white/10 text-white font-mono text-[11px] font-semibold tabular-nums">
                            <Eye className="w-3 h-3 text-slate-200" />
                            <span>{formatCompactCount(highlightViews)}</span>
                          </span>
                        )}
                      </div>
                      {stream.gameName && (
                        <span className="text-[11px] font-semibold text-slate-200/90 bg-black/55 border border-white/10 px-2 py-0.5 rounded-md">
                          {stream.gameName}
                        </span>
                      )}
                    </div>

                    {/* Middle Row: Tournament + Match Title + Watch Play Button */}
                    <div className="relative flex items-center justify-between gap-3 my-2.5 sm:my-4">
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-display text-lg sm:text-xl font-bold text-white truncate leading-snug">
                          {stream.tournamentName ||
                            stream.gameName ||
                            "MaidanLive Broadcast"}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-200 truncate">
                          {displayTitle}
                        </p>
                      </div>
                      <span
                        aria-label={
                          isHighlight ? "Watch highlight" : "Watch live match"
                        }
                        className="w-12 h-12 rounded-full bg-black/45 border-[1.5px] border-white/85 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors shadow-lg"
                      >
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </span>
                    </div>

                    {/* Bottom Translucent Scoreboard Strip */}
                    <div className="relative bg-[#0B111D]/85 backdrop-blur-md border border-white/10 rounded-xl px-3 py-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamAvatar
                          name={stream.teamAName || "Team A"}
                          logoUrl={stream.teamALogo}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] sm:text-xs font-semibold text-slate-200 truncate">
                            {stream.teamAName || "Team A"}
                          </p>
                          <p className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-white truncate">
                            {scoreParts.teamAText}
                            {scoreParts.teamASub && (
                              <span className="ml-1.5 font-sans font-normal text-[11px] text-slate-400">
                                {scoreParts.teamASub}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div
                        className="h-8 w-px bg-white/15 shrink-0"
                        aria-hidden="true"
                      />

                      <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
                        <div className="min-w-0">
                          <p className="text-[11px] sm:text-xs font-semibold text-slate-200 truncate">
                            {stream.teamBName || "Team B"}
                          </p>
                          <p className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-white truncate">
                            {scoreParts.teamBText}
                            {scoreParts.teamBSub && (
                              <span className="ml-1.5 font-sans font-normal text-[11px] text-slate-400">
                                {scoreParts.teamBSub}
                              </span>
                            )}
                          </p>
                        </div>
                        <TeamAvatar
                          name={stream.teamBName || "Team B"}
                          logoUrl={stream.teamBLogo}
                          size="sm"
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {totalHeroSlides > 1 && (
              <div
                className="flex items-center justify-center gap-1.5"
                role="tablist"
                aria-label="Featured slides"
              >
                {Array.from({ length: totalHeroSlides }).map((_, idx) => (
                  <button
                    key={`hero-dot-${idx}`}
                    type="button"
                    aria-label={
                      idx === 0 ? "Welcome banner" : `Featured match ${idx}`
                    }
                    aria-selected={heroIndex === idx}
                    onClick={() => {
                      setHeroIndex(idx);
                      heroScrollRef.current?.scrollTo({
                        left: idx * (heroScrollRef.current.clientWidth || 0),
                        behavior: "smooth",
                      });
                    }}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      heroIndex === idx
                        ? "w-4 bg-[#FF6B00]"
                        : isDarkArena
                        ? "w-1.5 bg-slate-600/80 hover:bg-slate-400"
                        : "w-1.5 bg-slate-300 hover:bg-slate-400"
                    }`}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Sports Shortcuts: only the four sport icons are interactive */}
      <div className="w-full mx-auto px-3 sm:px-5 lg:px-8">
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {(["Cricket", "Kabaddi", "Volleyball", "Football"] as const).map(
            (sp) => {
              const active = selectedSport === sp;
              return (
                <div
                  key={sp}
                  className="min-w-0 flex flex-col items-center gap-1.5"
                >
                  <button
                    type="button"
                    aria-label={`Filter by ${sp}`}
                    aria-pressed={active}
                    onClick={() => setSelectedSport(active ? "ALL" : sp)}
                    className={`group relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl border overflow-hidden p-0 flex items-center justify-center transition-all hover:scale-[1.04] active:scale-[0.97] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 ${
                      active
                        ? isDarkArena
                          ? "bg-[#FF6B00]/15 border-[#FF6B00] ring-1 ring-[#FF6B00]/50"
                          : "bg-orange-50 border-[#EA580C] ring-2 ring-[#EA580C]/40"
                        : isDarkArena
                        ? "bg-[#121927] border-white/15 hover:border-white/30"
                        : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                    }`}
                  >
                    <img
                      src={sportShortcutIcons[sp]}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
                    />
                  </button>
                  <span
                    className={`text-[10px] sm:text-xs font-semibold truncate max-w-full pointer-events-none ${
                      active
                        ? "text-[#FF6B00] font-bold"
                        : isDarkArena
                        ? "text-slate-200"
                        : "text-slate-700"
                    }`}
                  >
                    {sp}
                  </span>
                </div>
              );
            },
          )}
        </div>
      </div>

      <div className="w-full mx-auto px-3 sm:px-5 lg:px-8 space-y-5 md:space-y-7">
        <FeedbackBanner
          type="error"
          message={error}
          onDismiss={() => setErrorDismissed(true)}
        />

        {/* Live Now Horizontal Strip (Falls back to Match Highlights cards when 0 live matches are active) */}
        <section aria-labelledby="live-now-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="live-now-heading"
              className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
                isDarkArena ? "text-white" : "text-slate-900"
              }`}
            >
              {liveNow.length === 0 &&
              (fallbackHighlightCards.length > 0 || selectedSport !== "ALL") ? (
                <>
                  <Film className="w-[18px] h-[18px] text-[#FF6B00] shrink-0" />
                  <span>Match Highlights</span>
                </>
              ) : (
                <>
                  <Radio className="w-[18px] h-[18px] text-[#EF4444] shrink-0" />
                  <span>Live Now</span>
                </>
              )}
            </h2>
            <Link
              to={
                liveNow.length === 0 && fallbackHighlightCards.length > 0
                  ? "/replays"
                  : "/live"
              }
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="flex gap-3 overflow-x-auto no-scrollbar">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="w-[56vw] min-w-[196px] max-w-[244px] md:w-full md:max-w-none shrink-0 aspect-[16/11] rounded-2xl bg-[#121927] animate-pulse"
                />
              ))}
            </div>
          ) : !isOnline && streams.length === 0 ? (
            <OfflineState onRetry={() => void loadData()} />
          ) : error && streams.length === 0 ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : liveNow.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-3 md:overflow-visible">
              {liveNow.map(({ item: stream }) => {
                const thumbUrl = resolveStreamThumbnailUrl(stream, false);
                const cardTitle =
                  stream.tournamentName ||
                  stream.matchTitle ||
                  `${stream.teamAName || "Team A"} vs ${
                    stream.teamBName || "Team B"
                  }`;
                const scoreParts = renderHeroScoreParts(stream);
                const showViewers =
                  typeof stream.activeViewers === "number" &&
                  stream.viewerCountVisibility === "public";

                return (
                  <Link
                    key={stream.id}
                    to={`/live/${stream.id}`}
                    className="w-[58vw] min-w-[205px] max-w-[248px] md:w-auto md:max-w-none shrink-0 rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative aspect-[16/11] shadow-lg shadow-slate-950/10 group block"
                  >
                    <ImagePlaceholder
                      src={thumbUrl}
                      alt={cardTitle}
                      variant="video"
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080C16]/95 via-[#080C16]/45 to-[#080C16]/20" />

                    {/* Top badges: LIVE + Viewer Count */}
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-[#EF4444] text-white text-[10px] font-bold uppercase tracking-wider shrink-0">
                          LIVE
                        </span>
                        {showViewers && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-semibold tabular-nums">
                            <Eye className="w-2.5 h-2.5 text-slate-200" />
                            <span>
                              {formatCompactCount(stream.activeViewers)}
                            </span>
                          </span>
                        )}
                      </div>
                      <span className="w-7 h-7 rounded-full bg-black/55 border border-white/80 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors">
                        <Play className="w-3 h-3 fill-white ml-0.5" />
                      </span>
                    </div>

                    {/* Bottom Title + Sport + Compact Live Scoreboard */}
                    <div className="absolute bottom-2 left-2 right-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <p className="text-xs font-bold text-white truncate leading-tight">
                          {cardTitle}
                        </p>
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-300 shrink-0">
                          {renderCardSportGlyph(stream.gameName)}
                        </span>
                      </div>

                      <div className="bg-[#0B111D]/88 backdrop-blur-xs border border-white/10 rounded-lg px-2 py-1 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-300 truncate leading-tight">
                            {stream.teamAName || "Team A"}
                          </p>
                          <p className="font-mono tabular-nums text-[11px] font-extrabold text-white truncate leading-tight">
                            {scoreParts.teamAText}
                            {scoreParts.teamASub && (
                              <span className="ml-1 font-sans font-normal text-[9px] text-slate-400">
                                {scoreParts.teamASub}
                              </span>
                            )}
                          </p>
                        </div>
                        <span
                          className="h-5 w-px bg-white/15 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 text-right">
                          <p className="text-[10px] text-slate-300 truncate leading-tight">
                            {stream.teamBName || "Team B"}
                          </p>
                          <p className="font-mono tabular-nums text-[11px] font-extrabold text-white truncate leading-tight">
                            {scoreParts.teamBText}
                            {scoreParts.teamBSub && (
                              <span className="ml-1 font-sans font-normal text-[9px] text-slate-400">
                                {scoreParts.teamBSub}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : fallbackHighlightCards.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-3 md:overflow-visible">
              {fallbackHighlightCards.map((stream) => {
                const thumbUrl = resolveStreamThumbnailUrl(stream, true);
                const cardTitle =
                  stream.matchTitle ||
                  stream.tournamentName ||
                  `${stream.teamAName || "Team A"} vs ${
                    stream.teamBName || "Team B"
                  }`;
                const scoreParts = stream.score
                  ? renderHeroScoreParts(stream)
                  : null;
                const views =
                  stream.replayViewsCount ?? stream.totalViewsCount ?? 0;
                const targetUrl =
                  stream.replayVideoId || stream.replayPublished
                    ? `/live/${stream.id}?mode=replay`
                    : `/live/${stream.id}`;

                return (
                  <Link
                    key={`live-fallback-${stream.id}`}
                    to={targetUrl}
                    className="w-[54vw] min-w-[190px] max-w-[236px] md:w-auto md:max-w-none shrink-0 rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative aspect-[16/10] shadow-lg shadow-slate-950/10 group block"
                  >
                    <ImagePlaceholder
                      src={thumbUrl}
                      alt={cardTitle}
                      variant="video"
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080C16]/95 via-[#080C16]/40 to-[#080C16]/20" />

                    {/* Top badges: HIGHLIGHT + Views */}
                    <div className="absolute top-2 left-2 right-2 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#FF6B00] text-white text-[10px] font-bold uppercase tracking-wider">
                        HIGHLIGHT
                      </span>
                      {views > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-semibold tabular-nums">
                          <Eye className="w-2.5 h-2.5 text-slate-200" />
                          <span>{formatCompactCount(views)}</span>
                        </span>
                      )}
                    </div>

                    {/* Bottom Title + Score/Sport + Play Button */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate leading-tight">
                          {cardTitle}
                        </p>
                        <p className="text-[11px] text-slate-200 truncate mt-0.5 inline-flex items-center gap-1 max-w-full font-mono tabular-nums">
                          {renderCardSportGlyph(stream.gameName)}
                          <span className="truncate">
                            {scoreParts
                              ? `${stream.teamAName || "A"} ${
                                  scoreParts.teamAText
                                } - ${scoreParts.teamBText} ${
                                  stream.teamBName || "B"
                                }`
                              : stream.gameName || "Match Highlight"}
                          </span>
                        </p>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-black/55 border border-white/80 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors">
                        <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div
              className={`rounded-[1.25rem] p-5 sm:p-6 border flex flex-wrap items-center justify-between gap-3 shadow-sm ${
                isDarkArena
                  ? "bg-[#121927] border-white/10 text-slate-100"
                  : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className="space-y-0.5">
                <p className="text-sm font-bold">Not available</p>
                <p
                  className={`text-xs ${
                    isDarkArena ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {selectedSport !== "ALL"
                    ? `No ${selectedSport} live matches or highlights available right now.`
                    : "No live matches or match highlights available right now."}
                </p>
              </div>
              {selectedSport !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => setSelectedSport("ALL")}
                  className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  All Sports
                </button>
              ) : (
                <Link
                  to="/replays"
                  className={`min-h-[42px] inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded-xl shrink-0 ${
                    isDarkArena
                      ? "text-slate-100 bg-white/10 hover:bg-white/15"
                      : "text-slate-700 bg-slate-100 hover:bg-slate-200"
                  }`}
                >
                  Browse Replays
                </Link>
              )}
            </div>
          )}
        </section>

        {/* Upcoming Tournaments Section */}
        {!loading && upcomingTournaments.length > 0 && (
          <section
            aria-labelledby="upcoming-tournaments-heading"
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="upcoming-tournaments-heading"
                className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
                  isDarkArena ? "text-white" : "text-slate-900"
                }`}
              >
                <Trophy className="w-[18px] h-[18px] text-amber-400 shrink-0" />
                <span>Upcoming Tournaments</span>
              </h2>
              <Link
                to="/tournaments"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
              >
                <span>See All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {upcomingTournaments
                .slice(0, 3)
                .map(({ item: tour, distanceKm }) => {
                  const badgeText =
                    distanceKm !== null
                      ? `${formatDistanceKm(distanceKm)}`
                      : nearMePref.city &&
                        matchesPreferredCity(tour.location, nearMePref.city)
                      ? "Near You"
                      : "";
                  const coverSrc =
                    (tour.galleryImages &&
                      tour.galleryImages.length > 0 &&
                      tour.galleryImages[0]) ||
                    tour.logoUrl;
                  const regOpen = Boolean(
                    tour.registrationOpen && tour.status !== "COMPLETED",
                  );

                  return (
                    <div
                      key={tour.id}
                      className={`rounded-2xl p-3 flex items-center gap-3 transition-all duration-200 border shadow-sm hover:-translate-y-0.5 hover:shadow-lg ${
                        isDarkArena
                          ? "bg-[#121927] border-white/10 hover:border-white/25"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <Link
                        to={`/tournaments/${tour.id}`}
                        className="min-w-0 flex-1 flex items-center gap-3 group"
                      >
                        <div className="w-24 h-[68px] sm:w-28 sm:h-20 rounded-2xl overflow-hidden bg-slate-900 border border-white/10 shrink-0">
                          <ImagePlaceholder
                            src={coverSrc}
                            alt={tour.name}
                            variant="tournament"
                            className="w-full h-full"
                            imgClassName="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {regOpen ? (
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                  isDarkArena
                                    ? "bg-emerald-500/15 border-emerald-500/25 text-emerald-400"
                                    : "bg-emerald-50 border-emerald-200 text-emerald-700"
                                }`}
                              >
                                Registrations Open
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold uppercase text-[#FF6B00]">
                                {tour.sportType} · {tour.status}
                              </span>
                            )}
                            {badgeText && (
                              <span
                                className={`text-[10px] font-mono ${
                                  isDarkArena
                                    ? "text-slate-400"
                                    : "text-slate-500"
                                }`}
                              >
                                {badgeText}
                              </span>
                            )}
                          </div>

                          <h3
                            className={`font-display text-sm sm:text-[15px] font-bold truncate group-hover:text-[#FF6B00] transition-colors ${
                              isDarkArena ? "text-white" : "text-slate-900"
                            }`}
                          >
                            {tour.name}
                          </h3>

                          <div
                            className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] ${
                              isDarkArena ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            <span className="inline-flex items-center gap-1 truncate">
                              <Calendar className="w-3 h-3 shrink-0" />
                              <span>
                                {formatTournamentDateRange(
                                  tour.startDate,
                                  tour.endDate,
                                )}
                              </span>
                            </span>
                            {tour.location && (
                              <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  {tour.location}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>

                      <Link
                        to={
                          regOpen
                            ? `/tournaments/${tour.id}?tab=register`
                            : `/tournaments/${tour.id}`
                        }
                        className={`min-h-[42px] px-4 py-1.5 rounded-xl text-xs font-bold shrink-0 inline-flex items-center justify-center whitespace-nowrap transition-colors ${
                          regOpen
                            ? "bg-[#FF6B00] hover:bg-[#EA580C] text-white"
                            : isDarkArena
                            ? "bg-white/10 hover:bg-white/15 text-slate-100"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        }`}
                      >
                        {regOpen ? "Register" : "View"}
                      </Link>
                    </div>
                  );
                })}
            </div>
          </section>
        )}

        {/* For You Section (Reels | Highlights | Skills) */}
        <section
          id="for-you-section"
          aria-labelledby="for-you-heading"
          className="space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h2
              id="for-you-heading"
              className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
                isDarkArena ? "text-white" : "text-slate-900"
              }`}
            >
              <PlaySquare className="w-[18px] h-[18px] text-[#EF4444] shrink-0" />
              <span>For You</span>
            </h2>

            <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold">
              {(["reels", "highlights", "skills"] as const).map((sub) => {
                const active = forYouTab === sub;
                const label =
                  sub === "reels"
                    ? "Reels"
                    : sub === "highlights"
                    ? "Highlights"
                    : "Skills";
                return (
                  <button
                    key={sub}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setForYouTab(sub)}
                    className={`pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? isDarkArena
                          ? "border-[#FF6B00] text-white font-bold"
                          : "border-[#FF6B00] text-slate-900 font-bold"
                        : isDarkArena
                        ? "border-transparent text-slate-400 hover:text-slate-200"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {forYouTab === "highlights" ? (
            highlightStreams.length === 0 ? (
              <div
                className={`rounded-xl p-3.5 flex items-center justify-between gap-3 border ${
                  isDarkArena
                    ? "bg-[#121927] border-white/10 text-slate-100"
                    : "bg-white border-slate-200 text-slate-900"
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">Not available</p>
                  <p
                    className={`text-xs ${
                      isDarkArena ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {selectedSport !== "ALL"
                      ? `No ${selectedSport} match highlights available right now.`
                      : "Published match replays and highlights will appear here automatically."}
                  </p>
                </div>
                {selectedSport !== "ALL" ? (
                  <button
                    type="button"
                    onClick={() => setSelectedSport("ALL")}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>All Sports</span>
                  </button>
                ) : (
                  <Link
                    to="/replays"
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Replays</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {highlightStreams.map((stream) => {
                  const thumb = resolveStreamThumbnailUrl(stream, true);
                  const countVal =
                    stream.replayViewsCount ?? stream.totalViewsCount ?? 0;
                  return (
                    <Link
                      key={`hl-${stream.id}`}
                      to={
                        stream.replayVideoId || stream.replayPublished
                          ? `/live/${stream.id}?mode=replay`
                          : `/live/${stream.id}`
                      }
                      className="w-[29vw] min-w-[106px] max-w-[144px] sm:w-[152px] shrink-0 aspect-[9/14] rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative group"
                    >
                      <ImagePlaceholder
                        src={thumb}
                        alt={stream.matchTitle || "Match Highlight"}
                        variant="video"
                        className="w-full h-full"
                        imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                      <div className="absolute bottom-2 left-2.5 right-2 space-y-0.5">
                        <p className="text-[11px] font-semibold text-white line-clamp-1">
                          {stream.matchTitle ||
                            `${stream.teamAName} vs ${stream.teamBName}`}
                        </p>
                        <div className="inline-flex items-center gap-1 text-[11px] font-mono font-bold tabular-nums text-white/95">
                          <Play className="w-3 h-3 fill-white" />
                          <span>
                            {countVal > 0
                              ? formatCompactCount(countVal)
                              : stream.gameName || "Replay"}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )
          ) : (
            (() => {
              const items = forYouTab === "skills" ? skillReels : reelsList;
              if (reelsQuery.isPending && items.length === 0) {
                return (
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="w-[29vw] min-w-[106px] max-w-[144px] sm:w-[152px] shrink-0 aspect-[9/14] rounded-2xl bg-[#121927] animate-pulse"
                      />
                    ))}
                  </div>
                );
              }
              if (items.length === 0) {
                return (
                  <div
                    className={`rounded-xl p-3.5 flex items-center justify-between gap-3 border ${
                      isDarkArena
                        ? "bg-[#121927] border-white/10 text-slate-100"
                        : "bg-white border-slate-200 text-slate-900"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {selectedSport !== "ALL"
                          ? "Not available"
                          : forYouTab === "skills"
                          ? "No skills clips yet"
                          : "No reels uploaded yet"}
                      </p>
                      <p
                        className={`text-xs ${
                          isDarkArena ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {selectedSport !== "ALL"
                          ? `No ${selectedSport} ${
                              forYouTab === "skills" ? "skills clips" : "reels"
                            } available right now.`
                          : "Short vertical sports clips uploaded by athletes appear here."}
                      </p>
                    </div>
                    {selectedSport !== "ALL" ? (
                      <button
                        type="button"
                        onClick={() => setSelectedSport("ALL")}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span>All Sports</span>
                      </button>
                    ) : (
                      <Link
                        to="/skills"
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <span>Open Skills</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                );
              }
              return (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {items.map((reel) => {
                    const metric =
                      reel.viewsCount > 0 ? reel.viewsCount : reel.likesCount;
                    return (
                      <Link
                        key={reel.id}
                        to={`/skills/${encodeURIComponent(reel.id)}`}
                        className="w-[29vw] min-w-[106px] max-w-[144px] sm:w-[152px] shrink-0 aspect-[9/14] rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative group"
                      >
                        <VideoThumbnail
                          videoUrl={reel.playbackUrl || reel.dataSaverUrl}
                          thumbnailUrl={reel.thumbnailUrl}
                          alt={
                            reel.caption ||
                            `${reel.sportType || "Sports"} skill clip`
                          }
                          maxWidth={480}
                          loading="lazy"
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          fallbackClassName="bg-[#121927]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        <div className="absolute bottom-2 left-2.5 right-2 flex items-center justify-between gap-1 text-white">
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold tabular-nums">
                            <Play className="w-3 h-3 fill-white" />
                            <span>{formatCompactCount(metric)}</span>
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              );
            })()
          )}
        </section>

        {/* Personalized Role Quick-Actions Strip */}
        {(customerUser || adminUser) && (
          <section
            aria-label="Quick Actions"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
          >
            {customerUser && playerSummary && (
              <Link
                to={
                  playerSummary.isApproved
                    ? "/my-player-id"
                    : "/players/register"
                }
                className={`min-h-[54px] border rounded-xl px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                  isDarkArena
                    ? "bg-[#121927] border-white/10 hover:border-white/25 text-white"
                    : "bg-white border-slate-200 hover:border-orange-300 text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isDarkArena
                        ? "bg-[#FF6B00]/15 text-[#FF6B00]"
                        : "bg-orange-50 text-[#EA580C]"
                    }`}
                  >
                    {playerSummary.hasProfile ? (
                      <BadgeCheck className="w-4 h-4" />
                    ) : (
                      <UserPlus className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold truncate ${
                        isDarkArena ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {playerSummary.hasProfile
                        ? t("home.myPlayerId", "My Player ID")
                        : t("home.registerPlayer", "Register as Player")}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {playerSummary.hasProfile
                        ? playerSummary.uniquePlayerId
                          ? `${playerSummary.uniquePlayerId} · ${
                              playerSummary.approvalStatus || "Verified"
                            }`
                          : `Status: ${
                              playerSummary.approvalStatus || "Pending review"
                            }`
                        : "Get your verified MaidanLive Player ID"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}

            {customerUser &&
              academySummary &&
              academySummary.ownedCount > 0 && (
                <Link
                  to="/my-academy"
                  className={`min-h-[54px] border rounded-xl px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                    isDarkArena
                      ? "bg-[#121927] border-white/10 hover:border-white/25 text-white"
                      : "bg-white border-slate-200 hover:border-orange-300 text-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isDarkArena
                          ? "bg-sky-500/15 text-sky-400"
                          : "bg-sky-50 text-sky-600"
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p
                          className={`text-xs font-bold truncate ${
                            isDarkArena ? "text-white" : "text-slate-900"
                          }`}
                        >
                          {t("home.myAcademy", "My Academy")}
                        </p>
                        {academySummary.unreadEnquiries > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none">
                            {academySummary.unreadEnquiries}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[11px] truncate ${
                          isDarkArena ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {academySummary.academies?.[0]?.name ||
                          `${academySummary.ownedCount} registered`}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
              )}

            {customerUser && myTeams.length > 0 && (
              <Link
                to="/teams"
                className={`min-h-[54px] border rounded-xl px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                  isDarkArena
                    ? "bg-[#121927] border-white/10 hover:border-white/25 text-white"
                    : "bg-white border-slate-200 hover:border-orange-300 text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isDarkArena
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-emerald-50 text-emerald-600"
                    }`}
                  >
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold truncate ${
                        isDarkArena ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {t("home.myTeams", "My Teams")} ({myTeams.length})
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {myTeams[0]?.name || "Manage squads & invites"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}

            {adminUser && (
              <Link
                to="/admin"
                className={`min-h-[54px] border rounded-xl px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                  isDarkArena
                    ? "bg-[#121927] border-white/10 hover:border-white/25 text-white"
                    : "bg-white border-slate-200 hover:border-orange-300 text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isDarkArena
                        ? "bg-amber-500/15 text-amber-400"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold truncate ${
                        isDarkArena ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {t("nav.admin")}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      Control room &amp; tournament ops
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}
          </section>
        )}

        {/* Followed Teams Live & Next Up Ticker */}
        {visibleFollowedTicker.length > 0 ? (
          <section aria-label="Followed Teams Ticker" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2
                className={`font-display text-base sm:text-lg font-bold inline-flex items-center gap-2 ${
                  isDarkArena ? "text-white" : "text-slate-900"
                }`}
              >
                <Heart className="w-4 h-4 text-[#FF6B00]" />
                <span>Your Followed Teams</span>
              </h2>
              <Link
                to="/following"
                className="text-xs font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
              >
                Manage Following
              </Link>
            </div>
            <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
              {visibleFollowedTicker.map((fm) => (
                <Link
                  key={`fol-${fm.id}`}
                  to={`/live/${fm.id}`}
                  className={`min-w-[220px] max-w-[260px] shrink-0 border rounded-xl p-2.5 flex flex-col justify-between gap-1.5 transition-colors ${
                    isDarkArena
                      ? "bg-[#121927] border-white/10 hover:border-white/25"
                      : "bg-white border-slate-200 hover:border-orange-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-[#FF6B00]">
                      {fm.gameName || "Match"}
                    </span>
                    <MatchStatusBadge
                      stream={fm}
                      score={fm.score}
                      dark={isDarkArena}
                      compact
                    />
                  </div>
                  <p
                    className={`text-xs font-bold truncate ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {fm.matchTitle ||
                      `${fm.teamAName || "Team A"} vs ${
                        fm.teamBName || "Team B"
                      }`}
                  </p>
                  {fm.score ? (
                    <p
                      className={`font-mono tabular-nums text-xs font-semibold ${
                        isDarkArena ? "text-slate-200" : "text-slate-700"
                      }`}
                    >
                      {fm.teamAName || "A"} {fm.score.teamAScore} -{" "}
                      {fm.score.teamBScore} {fm.teamBName || "B"}
                    </p>
                  ) : (
                    <p
                      className={`text-[11px] truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {fm.matchDate
                        ? new Date(fm.matchDate).toLocaleString()
                        : "Scheduled"}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        ) : (
          !loading &&
          !customerUser && (
            <div
              className={`border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                isDarkArena
                  ? "bg-[#121927] border-white/10"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Heart className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <p
                  className={`text-xs sm:text-sm ${
                    isDarkArena ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  Follow your favorite local teams to pin their live scores
                  &amp; get match-start alerts.
                </p>
              </div>
              <Link
                to="/teams"
                className={`min-h-[42px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-semibold shrink-0 ${
                  isDarkArena
                    ? "bg-[#FF6B00] hover:bg-[#EA580C]"
                    : "bg-slate-900 hover:bg-slate-800"
                }`}
              >
                <span>Browse Teams</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )
        )}

        {/* Continue Watching / Recently Watched */}
        {recentMatches.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2
                className={`font-display text-lg font-bold inline-flex items-center gap-2 ${
                  isDarkArena ? "text-white" : "text-slate-900"
                }`}
              >
                <History className="w-4 h-4 text-[#FF6B00]" />
                <span>Continue Watching</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  recentlyWatchedStore.clearMatches();
                  setRecentMatches([]);
                }}
                className={`text-xs font-medium ${
                  isDarkArena
                    ? "text-slate-400 hover:text-white"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Clear history
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentMatches.slice(0, 4).map((m) => (
                <Link
                  key={m.id}
                  to={`/live/${m.id}`}
                  className={`border rounded-xl p-3.5 transition-all duration-200 flex flex-col justify-between gap-2 shadow-sm hover:-translate-y-0.5 hover:shadow-lg ${
                    isDarkArena
                      ? "bg-[#121927] border-white/10 hover:border-white/25"
                      : "bg-white border-slate-200 hover:border-orange-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#FF6B00] uppercase">
                      {m.sport}
                    </span>
                    <MatchStatusBadge
                      rawStatus={m.status}
                      dark={isDarkArena}
                      compact
                    />
                  </div>
                  <p
                    className={`text-sm font-semibold line-clamp-1 ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {m.title}
                  </p>
                  {m.tournamentName && (
                    <p
                      className={`text-xs truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {m.tournamentName}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Today's Matches Strip */}
        {!loading && todaysMatches.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2
                className={`font-display text-lg sm:text-xl font-bold ${
                  isDarkArena ? "text-white" : "text-slate-900"
                }`}
              >
                Today&apos;s Matches
              </h2>
              <Link
                to="/calendar"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline"
              >
                <span>Full schedule</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {todaysMatches.map(({ item: m, distanceKm }) => (
                <Link
                  key={`today-${m.id}`}
                  to={`/live/${m.id}`}
                  className={`border rounded-xl p-3.5 transition-all duration-200 space-y-2.5 shadow-sm hover:-translate-y-0.5 hover:shadow-lg ${
                    isDarkArena
                      ? "bg-[#121927] border-white/10 hover:border-white/25"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold uppercase ${
                        isDarkArena ? "text-slate-400" : "text-slate-600"
                      }`}
                    >
                      {m.gameName || "Match"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {distanceKm !== null && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold font-mono tabular-nums">
                          {formatDistanceKm(distanceKm)}
                        </span>
                      )}
                      <MatchStatusBadge
                        stream={m}
                        score={m.score}
                        dark={isDarkArena}
                        compact
                      />
                    </div>
                  </div>
                  <p
                    className={`text-sm font-semibold truncate ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {m.matchTitle ||
                      `${m.teamAName || "Team A"} vs ${
                        m.teamBName || "Team B"
                      }`}
                  </p>
                  {m.score && (
                    <div className="space-y-0.5">
                      <p
                        className={`font-mono text-xs font-bold tabular-nums ${
                          isDarkArena ? "text-slate-200" : "text-slate-700"
                        }`}
                      >
                        {m.score.teamAScore} - {m.score.teamBScore}
                      </p>
                      {m.score.sportType === "Cricket" &&
                        (m.score.sportSpecificDetails?.batsman1 ||
                          m.score.sportSpecificDetails?.bowler) && (
                          <p
                            className={`text-[11px] truncate ${
                              isDarkArena ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            {[
                              m.score.sportSpecificDetails?.batsman1
                                ? `${m.score.sportSpecificDetails.batsman1}*`
                                : "",
                              m.score.sportSpecificDetails?.batsman2 || "",
                            ]
                              .filter(Boolean)
                              .join(" & ")}
                            {m.score.sportSpecificDetails?.bowler
                              ? ` · ${m.score.sportSpecificDetails.bowler}`
                              : ""}
                          </p>
                        )}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Home Feed Sponsors (if configured by organizers) */}
        {homeSponsors.length > 0 && (
          <section className="space-y-3">
            <p
              className={`text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${
                isDarkArena ? "text-slate-400" : "text-slate-500"
              }`}
            >
              <Award className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Featured Community Sponsors</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {homeSponsors.map((sp) => (
                <a
                  key={sp.id}
                  href={sp.websiteUrl || undefined}
                  target={sp.websiteUrl ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  onClick={() => platformOpsService.trackSponsorClick(sp.id)}
                  className={`border rounded-xl p-3.5 flex items-center justify-between gap-3 transition-all duration-200 shadow-sm hover:-translate-y-0.5 hover:shadow-lg ${
                    isDarkArena
                      ? "bg-[#121927] border-white/10 hover:border-white/25"
                      : "bg-white border-slate-200 hover:border-orange-300"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ImagePlaceholder
                      src={sp.logoUrl}
                      alt={sp.name}
                      variant="tournament"
                      className={`w-11 h-11 rounded-lg border shrink-0 ${
                        isDarkArena ? "border-white/10" : "border-slate-200"
                      }`}
                      imgClassName="w-full h-full object-contain bg-slate-50 p-1"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          isDarkArena ? "text-white" : "text-slate-900"
                        }`}
                      >
                        {sp.name}
                      </p>
                      <p
                        className={`text-xs truncate ${
                          isDarkArena ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {sp.tagline || sp.sponsorshipType}
                      </p>
                    </div>
                  </div>
                  {sp.websiteUrl && (
                    <span className="text-xs font-semibold text-[#FF6B00] shrink-0">
                      {sp.ctaText || "Learn More"}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Upcoming Streams Section */}
        <section aria-labelledby="upcoming-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="upcoming-heading"
              className={`font-display text-lg sm:text-xl font-bold ${
                isDarkArena ? "text-white" : "text-slate-900"
              }`}
            >
              {t("home.upcomingToday", "Upcoming Streams")}
            </h2>
            <Link
              to="/live"
              className="text-xs font-bold text-[#EA580C] hover:underline whitespace-nowrap"
            >
              {t("home.seeAll", "See All")} →
            </Link>
          </div>

          {loading ? (
            <CardGridSkeleton count={3} />
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon={<Calendar className="w-6 h-6" />}
              title="No upcoming streams scheduled"
              description="Upcoming fixtures scheduled by organizers will be listed here before kickoff or toss."
            />
          ) : (
            <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory pb-1 sm:pb-0 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
              {upcoming.slice(0, 6).map(({ item: stream, distanceKm }) => (
                <div
                  key={stream.id}
                  className="min-w-[82vw] max-w-[330px] sm:min-w-0 sm:max-w-none shrink-0 snap-start"
                >
                  <StreamCard
                    stream={stream}
                    to={`/live/${stream.id}`}
                    distanceKm={distanceKm}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recently Completed */}
        <section aria-labelledby="completed-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="completed-heading"
              className={`font-display text-lg sm:text-xl font-bold ${
                isDarkArena ? "text-white" : "text-slate-900"
              }`}
            >
              {t("live.ended", "Recently Completed")}
            </h2>
            <Link
              to="/replays"
              className="text-xs font-bold text-[#EA580C] hover:underline whitespace-nowrap"
            >
              {t("home.seeAll", "See All")} →
            </Link>
          </div>

          {loading ? (
            <CardGridSkeleton count={3} />
          ) : completed.length === 0 ? (
            <EmptyState
              title="No completed broadcasts yet"
              description="Finished matches and their final preserved scoreboards appear here once streams end."
            />
          ) : (
            <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory pb-1 sm:pb-0 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
              {completed.slice(0, 6).map(({ item: stream, distanceKm }) => (
                <div
                  key={stream.id}
                  className="min-w-[82vw] max-w-[330px] sm:min-w-0 sm:max-w-none shrink-0 snap-start"
                >
                  <StreamCard
                    stream={stream}
                    to={`/live/${stream.id}`}
                    distanceKm={distanceKm}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Available Replays */}
        <section aria-labelledby="replays-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="replays-heading"
              className={`font-display text-lg sm:text-xl font-bold ${
                isDarkArena ? "text-white" : "text-slate-900"
              }`}
            >
              {t("replays.title", "Available Replays")}
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSpoilerFree}
                aria-pressed={spoilerFree}
                className={`min-h-[42px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  spoilerFree
                    ? "bg-[#EA580C] border-[#EA580C] text-white"
                    : isDarkArena
                    ? "bg-[#121927] border-white/10 text-slate-200 hover:bg-white/10"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {spoilerFree ? (
                  <EyeOff className="w-3.5 h-3.5 text-orange-200" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>Spoiler-Free: {spoilerFree ? "ON" : "OFF"}</span>
              </button>
              <Link
                to="/replays"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#FF6B00] hover:underline whitespace-nowrap"
              >
                <span>All replays</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {loading || authLoading ? (
            <CardGridSkeleton count={3} />
          ) : !isAuthenticated ? (
            <EmptyState
              icon={<Lock className="w-6 h-6 text-[#EA580C]" />}
              title="Sign in to watch Match Replays & Highlights"
              description="Live video streams, match highlights, and full replays are available to signed-in MaidanLive members."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Link
                    to="/login?next=%2Freplays"
                    className="min-h-[40px] inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register?next=%2Freplays"
                    className="min-h-[40px] inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    Create Account
                  </Link>
                </div>
              }
            />
          ) : filteredReplays.length === 0 ? (
            <EmptyState
              icon={<PlaySquare className="w-6 h-6" />}
              title="No replays published yet"
              description="Verified full-match replays published by organizers will be available here."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3">
              {filteredReplays.map(({ item: stream, distanceKm }) => (
                <StreamCard
                  key={stream.id}
                  stream={stream}
                  to={`/live/${stream.id}?mode=replay`}
                  useReplayThumbnail
                  distanceKm={distanceKm}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

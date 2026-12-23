import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll.ts";
import {
  ArrowRight,
  BarChart3,
  Bell,
  BellRing,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  LayoutGrid,
  Lock,
  MapPin,
  MoreHorizontal,
  Play,
  Radio,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trophy,
  Users,
  X,
  XCircle,
} from "lucide-react";
import tournamentsTrophyHero from "../../assets/images/tournaments_trophy_hero_1797836384801.jpg";
import {
  LiveStreamData,
  NotificationData,
  TournamentData,
  TournamentStatusOverrideMode,
} from "../../types/index.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { entityService } from "../../services/entities/entityService.ts";
import { platformOpsService } from "../../services/platformOps/platformOpsService.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { getSocketClient } from "../../services/socket/socketClient.ts";
import { buildTournamentUrl } from "../../utils/shareUrl.ts";
import { safeExternalUrl } from "../../utils/safeUrl.ts";
import { computeDateDrivenTournamentStatus } from "../../utils/tournamentStatus.ts";
import { CardGridSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { ImagePlaceholder } from "../../components/common/ImagePlaceholder.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { Modal } from "../../components/common/Modal.tsx";
import { ShareButton } from "../../components/common/ShareButton.tsx";
import { ShareContentModal } from "../../components/community/ShareContentModal.tsx";
import { PaymentProofViewerModal } from "../../components/common/PaymentProofViewerModal.tsx";
import { ApplyTournamentModal } from "../../components/tournaments/ApplyTournamentModal.tsx";
import {
  SportGlyph,
  SportKey,
  formatCompactCount,
  formatTournamentDateRange,
  renderCardSportGlyph,
} from "../../components/home/homeHelpers.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { CACHE_POLICIES, queryKeys } from "../../cache/queryKeys.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import { useTournamentsListQuery } from "../../hooks/queries/useTournamentsQueries.ts";
import { useStreamsListQuery } from "../../hooks/queries/useMatchesQueries.ts";
import { useFollowingFeedQuery } from "../../hooks/queries/useEngagementQueries.ts";
import { useMyPlayerSummaryQuery } from "../../hooks/queries/usePlayersQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";
import { resolveStreamThumbnailUrl } from "../../utils/youtube.ts";
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
} from "../../utils/playerIdGate.ts";
import { useMatchReminders } from "../../utils/viewerPreferences.ts";
import {
  calculateDistanceKm,
  extractCoordsFromMapsUrl,
  formatDistanceKm,
  geocodePlaceAsync,
  isValidLatLng,
  lookupLocalCoords,
  type LatLng,
} from "../../utils/geoDistance.ts";
import {
  isNearMeActivePref,
  matchesPreferredCity,
  useNearMePreference,
  useNearMeRanked,
} from "../../utils/locationPref.ts";

type PageTab = "all" | "my-tournaments" | "following" | "completed";

const FEATURED_SPORTS: SportKey[] = [
  "Cricket",
  "Kabaddi",
  "Football",
  "Volleyball",
];

function extractTournamentIdFromStream(stream: LiveStreamData): string {
  const ref = stream.tournamentId as unknown;
  if (!ref) return "";
  if (typeof ref === "string") return ref;
  if (typeof ref === "object") {
    const obj = ref as { _id?: unknown; id?: unknown };
    return obj._id ? String(obj._id) : obj.id ? String(obj.id) : "";
  }
  return "";
}

function getHeroInitialTab(tabParam: string | null): PageTab {
  if (tabParam === "my-applications" || tabParam === "my-tournaments") {
    return "my-tournaments";
  }
  if (tabParam === "following") return "following";
  if (tabParam === "completed" || tabParam === "results") return "completed";
  return "all";
}

export function TournamentsPage() {
  const { language } = useLanguage();
  const isHi = language === "hi";
  const { isDarkArena } = useCustomerTheme();
  const { isTournamentReminded, toggleTournamentReminder } =
    useMatchReminders();
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const playerSummary = playerSummaryQuery.data ?? null;

  const [activeTab, setActiveTab] = useState<PageTab>(() =>
    getHeroInitialTab(searchParams.get("tab")),
  );
  const [expandLiveGrid, setExpandLiveGrid] = useState(false);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [moreSportsExpanded, setMoreSportsExpanded] = useState(false);

  const tournamentsQuery = useTournamentsListQuery();
  const streamsQuery = useStreamsListQuery();
  const followingQuery = useFollowingFeedQuery(isCustomer);
  const myApplicationsQuery = useQuery({
    queryKey: ["userPrivate", "tournamentApplications", customerScope] as const,
    queryFn: () => platformOpsService.listMyTournamentApplications(),
    enabled: isCustomer,
    staleTime: CACHE_POLICIES.tournaments.staleTime,
    gcTime: CACHE_POLICIES.tournaments.gcTime,
  });

  const tournaments = tournamentsQuery.data || [];
  const streams = streamsQuery.data || [];
  const followedTournaments = isCustomer
    ? followingQuery.data?.tournaments || []
    : [];
  const myApplications = isCustomer ? myApplicationsQuery.data || [] : [];

  const loading = tournamentsQuery.isLoading && tournaments.length === 0;
  const appsLoading =
    myApplicationsQuery.isLoading && myApplications.length === 0;
  const followingLoading =
    followingQuery.isLoading && followedTournaments.length === 0;

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const queryError =
    error ||
    (tournamentsQuery.isError
      ? extractApiError(
          tournamentsQuery.error,
          isHi ? "टूर्नामेंट लोड नहीं हो पाए।" : "Unable to load tournaments.",
        )
      : null) ||
    (myApplicationsQuery.isError
      ? extractApiError(
          myApplicationsQuery.error,
          isHi
            ? "आपके टूर्नामेंट आवेदन लोड नहीं हो पाए।"
            : "Unable to load your tournament applications.",
        )
      : null);

  useScrollRestoration("tournaments", { ready: !loading && !appsLoading });

  // Outside search covers name, organizer, sport, AND city/location (with auto-geocoding)
  const [searchTerm, setSearchTerm] = useState("");
  const [searchCoords, setSearchCoords] = useState<LatLng | null>(null);
  const [sportFilter, setSportFilter] = useState("");
  // Filter modal contains ONLY registration state filter
  const [regFilter, setRegFilter] = useState("");
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const [chatShareTarget, setChatShareTarget] = useState<TournamentData | null>(
    null,
  );
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] =
    useState<TournamentData | null>(null);
  const [statusModalTarget, setStatusModalTarget] =
    useState<TournamentData | null>(null);
  const [statusMode, setStatusMode] =
    useState<TournamentStatusOverrideMode>("AUTO");
  const [statusValue, setStatusValue] = useState<
    "UPCOMING" | "ONGOING" | "COMPLETED"
  >("UPCOMING");
  const [statusReason, setStatusReason] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [docPreview, setDocPreview] = useState<{
    title: string;
    fileUrlPath: string;
    fileName: string;
    mimeTypeHint?: string;
  } | null>(null);

  const highlightId = searchParams.get("highlight") || "";

  const loadPublicTournaments = useCallback(async () => {
    await tournamentsQuery.refetch();
  }, [tournamentsQuery]);

  const extraSports = useMemo(() => {
    const featuredSet = new Set<string>(FEATURED_SPORTS);
    const extras = new Set<string>();
    for (const sp of SPORT_OPTIONS) {
      if (!featuredSet.has(sp)) extras.add(sp);
    }
    for (const t of tournaments) {
      const sp = t.sportType?.trim();
      if (sp && !featuredSet.has(sp)) extras.add(sp);
    }
    for (const t of followedTournaments) {
      const sp = t.sportType?.trim();
      if (sp && !featuredSet.has(sp)) extras.add(sp);
    }
    return Array.from(extras);
  }, [tournaments, followedTournaments]);

  // Sync URL tab & ?apply=1
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "my-applications" || tabParam === "my-tournaments") {
      setActiveTab("my-tournaments");
    } else if (tabParam === "following") {
      setActiveTab("following");
    } else if (tabParam === "completed" || tabParam === "results") {
      setActiveTab("completed");
    } else if (!tabParam) {
      setActiveTab("all");
    }

    if (searchParams.get("apply") === "1") {
      if (!customerUser) {
        navigate("/login");
        return;
      }
      if (playerSummaryQuery.isPending) return;
      if (!hasCompletedPlayerId(playerSummary)) {
        navigate(
          buildPlayerRegistrationRedirectPath(
            "/tournaments?apply=1",
            "tournament-create",
          ),
          { replace: true },
        );
        return;
      }
      setEditingApplication(null);
      setApplyModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("apply");
      setSearchParams(next, { replace: true });
    }
  }, [
    searchParams,
    customerUser,
    playerSummaryQuery.isPending,
    playerSummary,
    navigate,
    setSearchParams,
  ]);

  // Real-time refresh on tournament updates & notifications
  useEffect(() => {
    const socket = getSocketClient();
    const invalidateTournaments = () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tournamentsRoot,
      });
      if (customerUser) {
        void queryClient.invalidateQueries({
          queryKey: ["userPrivate", "tournamentApplications", customerScope],
        });
      }
    };
    socket.on("tournament:updated", invalidateTournaments);

    const onNotif = (ev: Event) => {
      if (!customerUser) return;
      const detail = (
        ev as CustomEvent<{
          portal?: string;
          notification?: NotificationData | null;
        }>
      ).detail;
      if (detail?.portal !== "customer" || !detail.notification) return;
      const t = detail.notification.type;
      if (
        t === "TOURNAMENT_APPLICATION_APPROVED" ||
        t === "TOURNAMENT_APPLICATION_UNDER_REVIEW" ||
        t === "TOURNAMENT_APPLICATION_REJECTED" ||
        t === "TOURNAMENT_FEE_REFUNDED" ||
        t === "TOURNAMENT_PUBLISHED"
      ) {
        invalidateTournaments();
      }
    };
    window.addEventListener("maidanlive:notification", onNotif);
    return () => {
      socket.off("tournament:updated", invalidateTournaments);
      window.removeEventListener("maidanlive:notification", onNotif);
    };
  }, [customerUser, customerScope, queryClient]);

  // Auto-geocode outside search input when it looks like a city/place name
  useEffect(() => {
    const clean = searchTerm.trim();
    if (clean.length < 3) {
      setSearchCoords(null);
      return;
    }
    const local = lookupLocalCoords(clean);
    if (local) {
      setSearchCoords(local);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void geocodePlaceAsync(clean).then((coords) => {
        if (!cancelled) setSearchCoords(coords);
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchTerm]);

  const isOrganizerOfTournament = useCallback(
    (t?: TournamentData | null) => {
      if (!t || !customerUser?.id) return false;
      const uid = String(customerUser.id);
      const extractRefId = (val: unknown): string => {
        if (!val) return "";
        if (typeof val === "object") {
          const obj = val as { _id?: unknown; id?: unknown };
          return obj._id ? String(obj._id) : obj.id ? String(obj.id) : "";
        }
        return String(val);
      };
      return [t.publisherUserId, t.applicantUserId, t.createdBy]
        .map(extractRefId)
        .filter(Boolean)
        .includes(uid);
    },
    [customerUser?.id],
  );

  const openOrganizerStatusModal = (app: TournamentData) => {
    if (!isOrganizerOfTournament(app)) return;
    setStatusModalTarget(app);
    setStatusMode(app.statusOverrideMode || "AUTO");
    setStatusValue(app.status);
    setStatusReason(app.statusOverrideReason || "");
  };

  const handleSaveOrganizerStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalTarget || !isOrganizerOfTournament(statusModalTarget))
      return;
    if (statusMode === "MANUAL" && statusReason.trim().length < 3) {
      setError(
        "Please enter a reason (at least 3 characters) when overriding tournament status.",
      );
      return;
    }
    try {
      setSavingStatus(true);
      setError(null);
      const updated = await entityService.updateTournamentStatus(
        statusModalTarget.id,
        {
          mode: statusMode,
          status: statusMode === "MANUAL" ? statusValue : undefined,
          reason:
            statusReason.trim() ||
            (statusMode === "AUTO"
              ? "Restored automatic date-based schedule"
              : ""),
        },
        "customer",
      );
      setStatusModalTarget(null);
      setSuccess(
        `Updated "${updated.name}" status to ${updated.status} (${
          updated.statusOverrideMode || statusMode
        }).`,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot }),
        queryClient.invalidateQueries({
          queryKey: ["userPrivate", "tournamentApplications", customerScope],
        }),
      ]);
    } catch (err) {
      setError(extractApiError(err, "Failed to update tournament status."));
    } finally {
      setSavingStatus(false);
    }
  };

  const switchTab = (nextTab: PageTab) => {
    setActiveTab(nextTab);
    const next = new URLSearchParams(searchParams);
    if (nextTab === "all") {
      next.delete("tab");
      next.delete("highlight");
    } else if (nextTab === "my-tournaments") {
      next.set("tab", "my-applications");
    } else {
      next.set("tab", nextTab);
      next.delete("highlight");
    }
    setSearchParams(next, { replace: true });
  };

  const scrollToSection = (sectionId: string) => {
    if (activeTab !== "all") {
      switchTab("all");
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 80);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  // Map live streams by tournamentId to show real live viewers, thumbnail, and active stage/round
  const liveStreamInfoByTournament = useMemo(() => {
    const map = new Map<
      string,
      {
        stream: LiveStreamData;
        totalViewers: number;
        stageLabel: string;
        coverUrl: string;
      }
    >();
    for (const s of streams) {
      if (s.status !== "LIVE") continue;
      const tid = extractTournamentIdFromStream(s);
      if (!tid) continue;
      const existing = map.get(tid);
      const viewers =
        s.viewerCountVisibility === "public" && typeof s.activeViewers === "number"
          ? s.activeViewers
          : 0;
      const stage =
        s.roundName?.trim() ||
        (s.teamAName && s.teamBName
          ? `${s.teamAName} vs ${s.teamBName}`
          : s.matchTitle?.trim()) ||
        "Live Match";
      const thumb = resolveStreamThumbnailUrl(s) || "";
      if (!existing) {
        map.set(tid, {
          stream: s,
          totalViewers: Number.isFinite(viewers) ? viewers : 0,
          stageLabel: stage,
          coverUrl: thumb,
        });
      } else {
        existing.totalViewers += Number.isFinite(viewers) ? viewers : 0;
        if (!existing.coverUrl && thumb) existing.coverUrl = thumb;
      }
    }
    return map;
  }, [streams]);

  const filterTournamentsList = useCallback(
    (source: TournamentData[]) => {
      const q = searchTerm.trim().toLowerCase();
      const rows = source
        .map((t) => {
          let locDist: number | null = null;
          if (searchCoords) {
            const targetCoords = isValidLatLng(t.latitude, t.longitude)
              ? { lat: t.latitude!, lng: t.longitude! }
              : extractCoordsFromMapsUrl(t.googleMapsUrl) ||
                lookupLocalCoords(t.location);
            if (targetCoords) {
              locDist = calculateDistanceKm(searchCoords, targetCoords);
            }
          }
          return { t, locDist };
        })
        .filter(({ t, locDist }) => {
          if (sportFilter && t.sportType !== sportFilter) return false;
          if (
            regFilter === "open" &&
            !(t.registrationOpen && t.status !== "COMPLETED")
          ) {
            return false;
          }
          if (
            regFilter === "closed" &&
            t.registrationOpen &&
            t.status !== "COMPLETED"
          ) {
            return false;
          }
          if (q) {
            const hay =
              `${t.name} ${t.location || ""} ${t.organizerName || ""} ${t.sportType || ""}`.toLowerCase();
            const textMatches = hay.includes(q);
            const geoMatches = locDist !== null && locDist <= 60;
            if (!textMatches && !geoMatches) return false;
          }
          return true;
        });

      if (q && searchCoords && !isNearMeActive) {
        rows.sort((a, b) => {
          const aExact = (a.t.location || "").toLowerCase().includes(q) ? 0 : 1;
          const bExact = (b.t.location || "").toLowerCase().includes(q) ? 0 : 1;
          if (aExact !== bExact) return aExact - bExact;
          if (a.locDist !== null && b.locDist !== null) {
            return a.locDist - b.locDist;
          }
          return 0;
        });
      }
      return rows.map((r) => r.t);
    },
    [searchTerm, searchCoords, sportFilter, regFilter, isNearMeActive],
  );

  const filteredPublicBase = useMemo(
    () => filterTournamentsList(tournaments),
    [filterTournamentsList, tournaments],
  );

  const filteredFollowingBase = useMemo(
    () => filterTournamentsList(followedTournaments),
    [filterTournamentsList, followedTournaments],
  );

  const nearMeResult = useNearMeRanked(
    filteredPublicBase,
    nearMePref,
    (t) => ({
      lat: t.latitude,
      lng: t.longitude,
      googleMapsUrl: t.googleMapsUrl,
      locationText: t.location,
    }),
  );
  const rankedPublic = nearMeResult.ranked;

  const liveTournaments = useMemo(
    () =>
      rankedPublic.filter(
        ({ item }) =>
          item.status === "ONGOING" || liveStreamInfoByTournament.has(item.id),
      ),
    [rankedPublic, liveStreamInfoByTournament],
  );

  const upcomingTournaments = useMemo(
    () =>
      rankedPublic
        .filter(
          ({ item }) =>
            item.status === "UPCOMING" &&
            !liveStreamInfoByTournament.has(item.id),
        )
        .sort((a, b) => {
          const ta = a.item.startDate
            ? new Date(a.item.startDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          const tb = b.item.startDate
            ? new Date(b.item.startDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          return ta - tb;
        }),
    [rankedPublic, liveStreamInfoByTournament],
  );

  const completedTournaments = useMemo(
    () => rankedPublic.filter(({ item }) => item.status === "COMPLETED"),
    [rankedPublic],
  );

  const visibleUpcoming = showAllUpcoming
    ? upcomingTournaments
    : upcomingTournaments.slice(0, 6);

  const activeFilterCount = regFilter ? 1 : 0;

  const resetAllFilters = () => {
    setSearchTerm("");
    setSearchCoords(null);
    setSportFilter("");
    setRegFilter("");
  };

  const pendingAppsCount = myApplications.filter(
    (a) =>
      a.approvalStatus === "PENDING_VERIFICATION" ||
      a.approvalStatus === "UNDER_REVIEW",
  ).length;

  const surfaceCard = isDarkArena
    ? "bg-[#111827] border-white/10 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";

  const renderTournamentRowCard = (
    t: TournamentData,
    distanceKm: number | null,
    options?: { isCompleted?: boolean },
  ) => {
    const reminded = isTournamentReminded(t.id);
    const teamCount = t.teamIds?.length || 0;
    const datesLabel = formatTournamentDateRange(
      t.startDate,
      t.endDate,
      isHi ? "तिथि जल्द" : "Dates TBA",
    );
    const distanceBadge =
      distanceKm !== null
        ? isHi
          ? `${formatDistanceKm(distanceKm)} दूर`
          : `${formatDistanceKm(distanceKm)} away`
        : nearMePref.city && matchesPreferredCity(t.location, nearMePref.city)
        ? isHi
          ? "आपके पास"
          : "Near You"
        : "";
    const shareUrl = buildTournamentUrl(t.id);
    const firstPrizeSummary =
      t.prizes?.first?.amount?.trim() ||
      t.prizes?.first?.label?.trim() ||
      t.prizeMoney?.trim() ||
      "";
    const startCountdownLabel = (() => {
      if (options?.isCompleted || t.status === "COMPLETED" || t.status === "ONGOING") {
        return "";
      }
      if (!t.startDate) return "";
      const sd = new Date(t.startDate);
      if (Number.isNaN(sd.getTime())) return "";
      const now = new Date();
      const startDay = new Date(sd.getFullYear(), sd.getMonth(), sd.getDate()).getTime();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const diffDays = Math.round((startDay - today) / 86400000);
      if (diffDays === 0) return isHi ? "आज" : "Today";
      if (diffDays === 1) return isHi ? "कल" : "Tomorrow";
      if (diffDays > 1 && diffDays <= 14) {
        return isHi ? `${diffDays} दिन में` : `In ${diffDays}d`;
      }
      return "";
    })();

    return (
      <div
        key={t.id}
        className={`group rounded-2xl border p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3.5 transition-all duration-200 hover:-translate-y-0.5 ${
          isDarkArena
            ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/50 shadow-lg shadow-black/25"
            : "bg-white border-slate-200/90 hover:border-[#FF6B00]/45 shadow-sm hover:shadow-md"
        }`}
      >
        <Link
          to={`/tournaments/${t.id}`}
          className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1"
        >
          <div
            className={`w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-xl overflow-hidden border bg-[#0B1020] shrink-0 ${
              isDarkArena ? "border-white/10" : "border-slate-200/60"
            }`}
          >
            <ImagePlaceholder
              src={t.logoUrl || t.galleryImages?.[0]}
              alt={t.name}
              variant="tournament"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <h3
                className={`font-display text-sm sm:text-[15px] font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${
                  isDarkArena ? "text-white" : "text-slate-900"
                }`}
              >
                {t.name}
              </h3>
              {t.registrationOpen &&
                t.status !== "COMPLETED" &&
                !options?.isCompleted && (
                  <span
                    className={`hidden sm:inline-flex items-center text-[10px] font-bold shrink-0 ${
                      isDarkArena ? "text-emerald-400" : "text-emerald-700"
                    }`}
                  >
                    · {isHi ? "पंजीकरण खुला" : "Open"}
                  </span>
                )}
              {startCountdownLabel && (
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 tabular-nums ${
                    isDarkArena
                      ? "bg-[#FF6B00]/20 text-[#FF9B52]"
                      : "bg-orange-50 text-[#EA580C]"
                  }`}
                >
                  {startCountdownLabel}
                </span>
              )}
            </div>

            <div
              className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] sm:text-xs ${
                isDarkArena ? "text-slate-300" : "text-slate-600"
              }`}
            >
              <span className="inline-flex items-center gap-1 font-semibold">
                {renderCardSportGlyph(t.sportType)}
                <span>{t.sportType}</span>
              </span>
              {t.location && (
                <span className="inline-flex items-center gap-1 min-w-0">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate max-w-[140px] sm:max-w-[210px]">
                    {t.location}
                  </span>
                  {distanceBadge && (
                    <span
                      className={`font-semibold tabular-nums shrink-0 ${
                        isDarkArena ? "text-emerald-400" : "text-emerald-600"
                      }`}
                    >
                      · {distanceBadge}
                    </span>
                  )}
                </span>
              )}
            </div>

            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] sm:text-[11.5px] tabular-nums ${
                isDarkArena ? "text-slate-400" : "text-slate-500"
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 shrink-0" />
                <span>{datesLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3 shrink-0" />
                <span>
                  {teamCount > 0
                    ? isHi
                      ? `${teamCount} टीमें`
                      : `${teamCount} Team${teamCount === 1 ? "" : "s"}`
                    : isHi
                    ? "ओपन एंट्री"
                    : "Open Entry"}
                </span>
              </span>
              {options?.isCompleted && firstPrizeSummary && (
                <span className="inline-flex items-center gap-1 text-[#FF6B00] font-semibold">
                  <Trophy className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[140px]">
                    {firstPrizeSummary}
                  </span>
                </span>
              )}
            </div>
          </div>
        </Link>

        {/* Right action button */}
        <div className="flex items-center gap-1.5 shrink-0">
          {options?.isCompleted || t.status === "COMPLETED" ? (
            <>
              <ShareButton
                variant="card-icon"
                iconLabel={isHi ? "शेयर" : "Share"}
                title={t.name}
                text={`${t.sportType} Tournament on MaidanLive`}
                url={shareUrl}
                onSendInChat={() => setChatShareTarget(t)}
                shareCard={{
                  type: "TOURNAMENT",
                  title: t.name,
                  sport: t.sportType,
                  format: t.format,
                  status: t.status,
                  season: t.season,
                  location: t.location,
                  datesText: datesLabel,
                  prizeMoney: t.prizeMoney,
                  prizes: t.prizes,
                  teamCount,
                  logoUrl: t.logoUrl,
                  shareUrl,
                }}
              />
              <Link
                to={`/tournaments/${t.id}`}
                aria-label={isHi ? "परिणाम देखें" : "View results"}
                className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                  isDarkArena
                    ? "bg-white/5 border-white/10 text-slate-300 hover:text-white hover:border-white/25"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <>
              <ShareButton
                variant="card-icon"
                iconLabel={isHi ? "शेयर" : "Share"}
                title={t.name}
                text={`${t.sportType} Tournament on MaidanLive`}
                url={shareUrl}
                onSendInChat={() => setChatShareTarget(t)}
                shareCard={{
                  type: "TOURNAMENT",
                  title: t.name,
                  sport: t.sportType,
                  format: t.format,
                  status: t.status,
                  season: t.season,
                  location: t.location,
                  datesText: datesLabel,
                  prizeMoney: t.prizeMoney,
                  prizes: t.prizes,
                  teamCount,
                  logoUrl: t.logoUrl,
                  shareUrl,
                }}
              />
              <button
                type="button"
                aria-pressed={reminded}
                aria-label={
                  reminded
                    ? isHi
                      ? "रिमाइंडर चालू है"
                      : "Reminder enabled"
                    : isHi
                    ? "रिमाइंडर सेट करें"
                    : "Remind me"
                }
                title={
                  reminded
                    ? isHi
                      ? "अलर्ट चालू"
                      : "Alert On"
                    : isHi
                    ? "शुरू होने पर याद दिलाएं"
                    : "Notify me before start"
                }
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void toggleTournamentReminder({
                    id: t.id,
                    name: t.name,
                    sportType: t.sportType,
                    startDate: t.startDate,
                  });
                }}
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center border transition-all active:scale-95 ${
                  reminded
                    ? isDarkArena
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                      : "bg-emerald-50 border-emerald-300 text-emerald-700"
                    : isDarkArena
                    ? "bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF8A33] hover:bg-[#FF6B00]/25"
                    : "bg-orange-50 border-orange-200/80 text-[#FF6B00] hover:bg-orange-100"
                }`}
              >
                {reminded ? (
                  <BellRing className="w-4 h-4" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-5">
      {/* HERO BANNER */}
      <section className="relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] min-h-[188px] sm:min-h-[228px] flex items-center shadow-lg">
        <img
          src={tournamentsTrophyHero}
          alt={isHi ? "टूर्नामेंट ट्रॉफी बैनर" : "Championship trophy banner"}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right sm:object-[78%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(11,16,32,0.98) 0%, rgba(11,16,32,0.92) 38%, rgba(11,16,32,0.55) 62%, rgba(11,16,32,0.12) 100%)",
          }}
        />
        <div className="relative z-10 w-full p-5 sm:p-7 max-w-lg space-y-2.5 sm:space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF8A33]">
            <Trophy className="w-3.5 h-3.5" />
            <span>{isHi ? "प्रतिस्पर्धा" : "Compete"}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.08] text-balance">
            {isHi ? "टूर्नामेंट" : "Tournaments"}
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xs sm:max-w-sm">
            {isHi
              ? "MaidanLive पर सत्यापित टूर्नामेंट, लाइव मैच और फ़िक्सचर देखें।"
              : "Explore verified tournaments, live matches, and schedules across MaidanLive."}
          </p>

          <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 pt-1 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x">
            <button
              type="button"
              onClick={(e) => {
                scrollTabIntoSmartView(e.currentTarget);
                scrollToSection("upcoming-tournaments-section");
              }}
              className="min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#131A2D]/85 hover:bg-[#1C2540] border border-white/15 backdrop-blur-sm text-[11px] sm:text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95"
            >
              <Calendar className="w-3.5 h-3.5 text-[#FF8A33] shrink-0" />
              <span>{isHi ? "आगामी" : "Upcoming"}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                scrollTabIntoSmartView(e.currentTarget);
                scrollToSection("live-tournaments-section");
              }}
              className="min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#131A2D]/85 hover:bg-[#1C2540] border border-white/15 backdrop-blur-sm text-[11px] sm:text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95"
            >
              <Radio className="w-3.5 h-3.5 text-red-500 shrink-0" />
              <span>{isHi ? "लाइव" : "Live"}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                scrollTabIntoSmartView(e.currentTarget);
                switchTab("completed");
              }}
              className={`min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full border backdrop-blur-sm text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                activeTab === "completed"
                  ? "bg-[#FF6B00] border-[#FF6B00] text-white"
                  : "bg-[#131A2D]/85 hover:bg-[#1C2540] border-white/15 text-white"
              }`}
            >
              <BarChart3
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTab === "completed" ? "text-white" : "text-[#FF8A33]"
                }`}
              />
              <span>{isHi ? "परिणाम" : "Results"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* UNDERLINE TABS: All | My Tournaments | Following | Completed */}
      <nav
        aria-label={isHi ? "टूर्नामेंट श्रेणियां" : "Tournament views"}
        className={`flex items-center justify-between border-b overflow-x-auto no-scrollbar scroll-smooth touch-pan-x ${
          isDarkArena ? "border-white/10" : "border-slate-200"
        }`}
      >
        {(
          [
            { id: "all", label: isHi ? "सभी" : "All" },
            {
              id: "my-tournaments",
              label: isHi ? "मेरे टूर्नामेंट" : "My Tournaments",
              badge: pendingAppsCount > 0 ? pendingAppsCount : 0,
            },
            { id: "following", label: isHi ? "फ़ॉलोइंग" : "Following" },
            { id: "completed", label: isHi ? "समाप्त" : "Completed" },
          ] as Array<{ id: PageTab; label: string; badge?: number }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={(e) => {
                switchTab(tab.id);
                scrollTabIntoSmartView(e.currentTarget);
              }}
              className={`relative flex-1 min-w-fit min-h-[44px] px-3 sm:px-5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors ${
                isActive
                  ? isDarkArena
                    ? "text-white"
                    : "text-slate-900"
                  : isDarkArena
                  ? "text-slate-400 hover:text-slate-200"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge ? (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold font-mono inline-flex items-center justify-center leading-none">
                  {tab.badge}
                </span>
              ) : null}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-2 sm:inset-x-4 h-[3px] rounded-t-full bg-[#FF6B00]"
                />
              )}
            </button>
          );
        })}
      </nav>

      <FeedbackBanner
        type="error"
        message={queryError}
        onDismiss={() => setError(null)}
      />
      {(tournamentsQuery.isError || myApplicationsQuery.isError) &&
        (tournaments.length > 0 || myApplications.length > 0) && (
          <div
            role="alert"
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              isDarkArena
                ? "bg-red-500/10 border-red-400/30 text-red-200"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <span className="min-w-0 truncate">
              {tournamentsQuery.isError
                ? isHi
                  ? "ताज़ा टूर्नामेंट डेटा लोड नहीं हुआ — पुराना डेटा दिख रहा है।"
                  : "Could not refresh tournaments — showing cached list."
                : isHi
                ? "ताज़ा आवेदन डेटा लोड नहीं हुआ।"
                : "Could not refresh your applications."}
            </span>
            <button
              type="button"
              onClick={() => {
                setError(null);
                if (tournamentsQuery.isError) void tournamentsQuery.refetch();
                if (myApplicationsQuery.isError) void myApplicationsQuery.refetch();
              }}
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
      <FeedbackBanner
        type="success"
        message={success}
        onDismiss={() => setSuccess(null)}
      />

      {/* MY TOURNAMENTS TAB */}
      {activeTab === "my-tournaments" ? (
        !customerUser ? (
          <div
            className={`rounded-2xl border p-6 sm:p-8 text-center space-y-4 ${surfaceCard}`}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h2 className="font-display text-lg font-extrabold">
                {isHi ? "अपने टूर्नामेंट देखें" : "View Your Tournaments"}
              </h2>
              <p
                className={`text-xs sm:text-sm ${
                  isDarkArena ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {isHi
                  ? "अपने बनाए हुए टूर्नामेंट और आवेदन की स्थिति देखने के लिए साइन इन करें।"
                  : "Sign in to manage tournaments you created and track application approvals."}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/login?next=%2Ftournaments%3Ftab%3Dmy-applications"
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors"
              >
                {isHi ? "साइन इन करें" : "Sign In"}
              </Link>
              <Link
                to="/register?next=%2Ftournaments%3Ftab%3Dmy-applications"
                className={`min-h-[42px] px-5 py-2 rounded-full border text-xs sm:text-sm font-bold inline-flex items-center transition-colors ${
                  isDarkArena
                    ? "border-white/20 text-white hover:bg-white/10"
                    : "border-slate-300 text-slate-800 hover:bg-slate-50"
                }`}
              >
                {isHi ? "खाता बनाएं" : "Create Account"}
              </Link>
            </div>
          </div>
        ) : appsLoading ? (
          <CardGridSkeleton count={3} />
        ) : myApplications.length === 0 ? (
          <EmptyState
            icon={<Trophy className="w-6 h-6" />}
            title={
              isHi
                ? "अभी तक कोई टूर्नामेंट आवेदन नहीं है"
                : "No tournament applications yet"
            }
            description={
              isHi
                ? "टूर्नामेंट बनाने के लिए नेविगेशन बार में + बटन दबाएं और यहां अनुमोदन व जमा अपडेट ट्रैक करें।"
                : "Tap + in the navigation bar to create a tournament and track approval & deposit updates here."
            }
          />
        ) : (
          <div className="space-y-4">
            {myApplications.map((app) => {
              const isHighlighted = highlightId === app.id;
              const status = app.approvalStatus || "PENDING_VERIFICATION";
              const safeAadhaarDrive = safeExternalUrl(app.aadhaarDriveLink);
              const safeProofLink = safeExternalUrl(app.creationFeeProofLink);
              const aadhaarFileId =
                app.aadhaarDocFileId || app.aadhaarDocMeta?.fileId;
              const feeProofFileId =
                app.creationFeeProofFileId || app.creationFeeProofMeta?.fileId;

              return (
                <div
                  key={app.id}
                  className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-all shadow-sm hover:shadow-lg ${surfaceCard} ${
                    isHighlighted
                      ? "border-[#FF6B00] ring-2 ring-orange-200"
                      : isDarkArena
                      ? "hover:border-white/20"
                      : "hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold uppercase text-[#FF6B00]">
                          {app.sportType}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isDarkArena ? "text-slate-300" : "text-slate-600"
                          }`}
                        >
                          <MapPin className="w-3 h-3 shrink-0" />
                          {app.location}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" />
                          {isHi ? "सबमिट:" : "Submitted"}{" "}
                          {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h2 className="font-display text-lg font-bold leading-snug">
                        {app.name}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 ${
                          isDarkArena
                            ? "bg-white/10 text-slate-200"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {app.status} ·{" "}
                        {app.statusOverrideMode === "MANUAL"
                          ? isHi
                            ? "मैन्युअल"
                            : "Manual"
                          : isHi
                          ? "ऑटो तिथियां"
                          : "Auto Dates"}
                      </span>
                      {status === "APPROVED" && (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${
                            isDarkArena
                              ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                              : "bg-emerald-50 border-emerald-200 text-emerald-800"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {isHi ? "स्वीकृत और लाइव" : "Approved & Live"}
                          </span>
                        </span>
                      )}
                      {status === "PENDING_VERIFICATION" && (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${
                            isDarkArena
                              ? "bg-amber-500/15 border-amber-400/30 text-amber-300"
                              : "bg-amber-50 border-amber-200 text-amber-900"
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {isHi ? "सत्यापन लंबित" : "Pending Verification"}
                          </span>
                        </span>
                      )}
                      {status === "UNDER_REVIEW" && (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${
                            isDarkArena
                              ? "bg-indigo-500/15 border-indigo-400/30 text-indigo-300"
                              : "bg-indigo-50 border-indigo-200 text-indigo-800"
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isHi ? "समीक्षाधीन" : "Under Review"}</span>
                        </span>
                      )}
                      {status === "REJECTED" && (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${
                            isDarkArena
                              ? "bg-red-500/15 border-red-400/30 text-red-300"
                              : "bg-red-50 border-red-200 text-red-800"
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{isHi ? "अस्वीकृत" : "Rejected"}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {app.reviewNotes && status !== "REJECTED" && (
                    <div
                      className={`p-3 rounded-xl border text-xs ${
                        isDarkArena
                          ? "bg-indigo-500/10 border-indigo-400/30 text-indigo-200"
                          : "bg-indigo-50 border-indigo-200 text-indigo-900"
                      }`}
                    >
                      <p className="font-bold">
                        {isHi ? "एडमिन समीक्षा नोट्स:" : "Admin Review Notes:"}
                      </p>
                      <p className="mt-0.5">{app.reviewNotes}</p>
                    </div>
                  )}

                  {app.statusOverrideMode === "MANUAL" &&
                    app.statusOverrideReason && (
                      <div
                        className={`p-3 rounded-xl border text-xs ${
                          isDarkArena
                            ? "bg-amber-500/10 border-amber-400/30 text-amber-200"
                            : "bg-amber-50 border-amber-200 text-amber-900"
                        }`}
                      >
                        <span className="font-bold">
                          {isHi
                            ? "मैन्युअल स्थिति कारण:"
                            : "Manual Status Override Reason:"}
                        </span>{" "}
                        {app.statusOverrideReason}
                      </div>
                    )}

                  {status === "REJECTED" && app.rejectionReason && (
                    <div
                      className={`p-3 rounded-xl border text-xs ${
                        isDarkArena
                          ? "bg-red-500/10 border-red-400/30 text-red-200"
                          : "bg-red-50 border-red-200 text-red-800"
                      }`}
                    >
                      <p className="font-bold">
                        {isHi
                          ? "एडमिन अस्वीकृति कारण:"
                          : "Admin Rejection Reason:"}
                      </p>
                      <p className="mt-0.5">{app.rejectionReason}</p>
                    </div>
                  )}

                  <div
                    className={`grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border rounded-xl p-3.5 ${
                      isDarkArena
                        ? "bg-white/5 border-white/10"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="text-slate-500 font-medium">
                        {isHi ? "संपर्क फ़ोन" : "Contact Phone"}
                      </p>
                      <p className="font-semibold mt-0.5 tabular-nums">
                        {app.applicantPhone || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500 font-medium">
                        {isHi ? "आधार सत्यापन" : "Aadhaar Verification"}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {aadhaarFileId ? (
                          <button
                            type="button"
                            onClick={() =>
                              setDocPreview({
                                title: `${
                                  isHi ? "आधार सत्यापन" : "Aadhaar Verification"
                                } · ${app.name}`,
                                fileUrlPath: `/v1/documents/${aadhaarFileId}`,
                                fileName:
                                  app.aadhaarDocMeta?.fileName ||
                                  "aadhaar-document",
                                mimeTypeHint:
                                  app.aadhaarDocMeta?.mimeType || "",
                              })
                            }
                            className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline ${
                              isDarkArena ? "text-blue-400" : "text-blue-600"
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>
                              {isHi
                                ? "अपलोड आधार देखें"
                                : "View Uploaded Aadhaar"}
                            </span>
                          </button>
                        ) : safeAadhaarDrive ? (
                          <a
                            href={safeAadhaarDrive}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline ${
                              isDarkArena ? "text-blue-400" : "text-blue-600"
                            }`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>
                              {isHi ? "Drive लिंक खोलें" : "Open Drive Link"}
                            </span>
                          </a>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-slate-500 font-medium">
                        {isHi
                          ? "सत्यापन शुल्क व रिफंड"
                          : "Verification Fee & Refund"}
                      </p>
                      {(app.creationFeeAmount || 0) > 0 ? (
                        <div className="mt-0.5 space-y-1">
                          <p className="font-semibold tabular-nums">
                            {app.creationFeeCurrency || "INR"}{" "}
                            {app.creationFeeAmount} ·{" "}
                            <span
                              className={
                                isDarkArena
                                  ? "text-emerald-400"
                                  : "text-emerald-600"
                              }
                            >
                              {isHi ? "100% वापसी योग्य" : "100% Refundable"}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {isHi ? "रिफंड स्थिति:" : "Refund Status:"}{" "}
                            <span className="font-bold">
                              {(app.creationFeeRefundStatus || "HELD").replace(
                                /_/g,
                                " ",
                              )}
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            {feeProofFileId && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDocPreview({
                                    title: `${
                                      isHi ? "भुगतान प्रमाण" : "Payment Proof"
                                    } · ${app.name}`,
                                    fileUrlPath: `/v1/documents/${feeProofFileId}`,
                                    fileName:
                                      app.creationFeeProofMeta?.fileName ||
                                      "payment-proof",
                                    mimeTypeHint:
                                      app.creationFeeProofMeta?.mimeType || "",
                                  })
                                }
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${
                                  isDarkArena ? "text-blue-400" : "text-blue-600"
                                }`}
                              >
                                <Eye className="w-3 h-3" />
                                <span>
                                  {isHi ? "प्रमाण देखें" : "View Proof"}
                                </span>
                              </button>
                            )}
                            {safeProofLink && (
                              <a
                                href={safeProofLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${
                                  isDarkArena ? "text-blue-400" : "text-blue-600"
                                }`}
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>
                                  {isHi ? "प्रमाण लिंक" : "Proof Link"}
                                </span>
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="font-medium mt-0.5">
                          {isHi ? "कोई शुल्क नहीं" : "No fee required"}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {app.hasPendingPostApprovalEdit && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold mr-auto">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {isHi
                            ? "बदलाव एडमिन स्वीकृति के लिए लंबित"
                            : "Edit Pending Admin Approval"}
                        </span>
                      </span>
                    )}
                    {status === "APPROVED" &&
                      isOrganizerOfTournament(app) &&
                      app.status === "UPCOMING" &&
                      (!app.startDate ||
                        new Date(app.startDate).getTime() > Date.now()) &&
                      (app.postApprovalEditCount || 0) < 1 &&
                      !app.hasPendingPostApprovalEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingApplication(app);
                            setApplyModalOpen(true);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-orange-300 bg-orange-50 text-[#EA580C] hover:bg-orange-100 transition-all active:scale-[.97]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>
                            {isHi
                              ? "1-बार बदलाव करें"
                              : "1-Time Pre-Start Edit"}
                          </span>
                        </button>
                      )}
                    {status === "APPROVED" && isOrganizerOfTournament(app) && (
                      <button
                        type="button"
                        onClick={() => openOrganizerStatusModal(app)}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all active:scale-[.97] ${
                          isDarkArena
                            ? "border-indigo-400/35 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25"
                            : "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{isHi ? "स्थिति बदलें" : "Change Status"}</span>
                      </button>
                    )}

                    {status !== "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingApplication(app);
                          setApplyModalOpen(true);
                        }}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all active:scale-[.97] ${
                          isDarkArena
                            ? "border-white/15 bg-white/5 text-slate-100 hover:bg-white/10"
                            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>
                          {status === "REJECTED"
                            ? isHi
                              ? "संपादित कर पुनः सबमिट करें"
                              : "Edit & Resubmit"
                            : isHi
                            ? "आवेदन संपादित करें"
                            : "Edit Application"}
                        </span>
                      </button>
                    )}

                    {status === "APPROVED" && (
                      <Link
                        to={`/tournaments/${app.id}`}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all active:scale-[.97] shadow-md ${
                          isDarkArena
                            ? "bg-[#FF6B00] text-white hover:bg-[#EA580C] shadow-orange-600/20"
                            : "bg-slate-900 text-white hover:bg-slate-800 shadow-slate-950/20"
                        }`}
                      >
                        <span>
                          {isHi ? "पब्लिक पेज खोलें" : "Open Public Page"}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* DISCOVERY TABS: All | Following | Completed */
        <div className="space-y-5">
          {/* Search Input (includes city search) + Icon-only Filter Button */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isHi
                    ? "टूर्नामेंट, आयोजक या शहर खोजें..."
                    : "Search tournaments, organizers, city..."
                }
                aria-label={
                  isHi
                    ? "टूर्नामेंट, आयोजक या शहर खोजें"
                    : "Search tournaments, organizers, city"
                }
                className={`w-full min-h-[44px] pl-10 pr-9 rounded-full border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                  isDarkArena
                    ? "bg-[#111827] border-white/10 text-white placeholder:text-slate-400"
                    : "bg-[#F3F5F8] border-slate-200/80 text-slate-900 placeholder:text-slate-400"
                }`}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label={isHi ? "खोज साफ़ करें" : "Clear search"}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    isDarkArena
                      ? "text-slate-400 hover:text-white"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              aria-label={isHi ? "पंजीकरण फ़िल्टर खोलें" : "Open filters"}
              title={isHi ? "पंजीकरण स्थिति फ़िल्टर" : "Registration filter"}
              className={`relative w-11 h-11 rounded-full border flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                activeFilterCount > 0
                  ? isDarkArena
                    ? "bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8A33]"
                    : "bg-orange-50 border-[#FF6B00] text-[#EA580C]"
                  : isDarkArena
                  ? "bg-[#111827] border-white/10 text-slate-200 hover:border-white/25"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF6B00]"
                />
              )}
            </button>
          </div>

          {/* Sport Icon Tile Row: always full readable width with smooth horizontal scroll & auto-scroll on click */}
          <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-0.5 scroll-smooth touch-pan-x">
            <button
              type="button"
              onClick={(e) => {
                setSportFilter("");
                scrollTabIntoSmartView(e.currentTarget);
              }}
              className={`min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                sportFilter === ""
                  ? isDarkArena
                    ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]"
                    : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs"
                  : isDarkArena
                  ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              <LayoutGrid className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                {isHi ? "सभी" : "All"}
              </span>
            </button>

            {FEATURED_SPORTS.map((sport) => {
              const active = sportFilter === sport;
              return (
                <button
                  key={sport}
                  type="button"
                  onClick={(e) => {
                    setSportFilter(active ? "" : sport);
                    scrollTabIntoSmartView(e.currentTarget);
                  }}
                  className={`min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                    active
                      ? isDarkArena
                        ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]"
                        : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs"
                      : isDarkArena
                      ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25"
                      : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <SportGlyph
                    sport={sport}
                    className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0"
                  />
                  <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                    {sport}
                  </span>
                </button>
              );
            })}

            {moreSportsExpanded &&
              extraSports.map((sport) => {
                const active = sportFilter === sport;
                return (
                  <button
                    key={sport}
                    type="button"
                    onClick={(e) => {
                      setSportFilter(active ? "" : sport);
                      scrollTabIntoSmartView(e.currentTarget);
                    }}
                    className={`min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                      active
                        ? isDarkArena
                          ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]"
                          : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs"
                        : isDarkArena
                        ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <Trophy className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0 text-[#FF6B00]" />
                    <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                      {sport === "Other" ? (isHi ? "अन्य" : "Other") : sport}
                    </span>
                  </button>
                );
              })}

            <button
              type="button"
              aria-expanded={moreSportsExpanded}
              onClick={(e) => {
                setMoreSportsExpanded((v) => !v);
                scrollTabIntoSmartView(e.currentTarget);
              }}
              className={`min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                !moreSportsExpanded && extraSports.includes(sportFilter)
                  ? isDarkArena
                    ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]"
                    : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs"
                  : isDarkArena
                  ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              {moreSportsExpanded ? (
                <X className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              ) : (
                <MoreHorizontal className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              )}
              <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                {moreSportsExpanded
                  ? isHi
                    ? "कम"
                    : "Less"
                  : !moreSportsExpanded && extraSports.includes(sportFilter)
                  ? sportFilter === "Other"
                    ? isHi
                      ? "अन्य"
                      : "Other"
                    : sportFilter
                  : isHi
                  ? "अधिक"
                  : "More"}
              </span>
            </button>
          </div>

          {/* Removable active chip for Registration State or City/Search */}
          {(regFilter || isNearMeActive) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {regFilter && (
                <button
                  type="button"
                  onClick={() => setRegFilter("")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition-colors ${
                    isDarkArena
                      ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33] hover:bg-[#FF6B00]/25"
                      : "bg-orange-50 border-orange-200 text-[#EA580C] hover:bg-orange-100"
                  }`}
                >
                  <span>
                    {regFilter === "open"
                      ? isHi
                        ? "पंजीकरण खुला"
                        : "Registration Open"
                      : isHi
                      ? "पंजीकरण बंद"
                      : "Registration Closed"}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {isNearMeActive && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold ${
                    isDarkArena
                      ? "bg-white/5 border-white/10 text-slate-300"
                      : "bg-slate-100 border-slate-200 text-slate-600"
                  }`}
                >
                  <MapPin className="w-3 h-3 text-[#FF6B00]" />
                  <span>{isHi ? "नज़दीक से दूर" : "Near to far"}</span>
                </span>
              )}
            </div>
          )}

          {/* FOLLOWING TAB */}
          {activeTab === "following" ? (
            !customerUser ? (
              <div
                className={`rounded-2xl border p-6 sm:p-8 text-center space-y-4 ${surfaceCard}`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-sm mx-auto">
                  <h2 className="font-display text-lg font-extrabold">
                    {isHi ? "फ़ॉलो किए गए टूर्नामेंट" : "Followed Tournaments"}
                  </h2>
                  <p
                    className={`text-xs sm:text-sm ${
                      isDarkArena ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {isHi
                      ? "अपने पसंदीदा टूर्नामेंट और लाइव अपडेट देखने के लिए साइन इन करें।"
                      : "Sign in to see tournaments you follow and never miss a match."}
                  </p>
                </div>
                <Link
                  to="/login?next=%2Ftournaments%3Ftab%3Dfollowing"
                  className="min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors"
                >
                  {isHi ? "साइन इन करें" : "Sign In"}
                </Link>
              </div>
            ) : followingLoading ? (
              <CardGridSkeleton count={3} />
            ) : filteredFollowingBase.length === 0 ? (
              <EmptyState
                variant="tournaments"
                icon={<Trophy className="w-6 h-6" />}
                title={
                  followedTournaments.length === 0
                    ? isHi
                      ? "अभी कोई फ़ॉलो किया गया टूर्नामेंट नहीं"
                      : "No followed tournaments yet"
                    : isHi
                    ? "फ़िल्टर से कोई टूर्नामेंट नहीं मिला"
                    : "No followed tournaments match your filters"
                }
                description={
                  followedTournaments.length === 0
                    ? isHi
                      ? "किसी भी टूर्नामेंट को खोलकर फ़ॉलो करें ताकि वह यहाँ दिखे।"
                      : "Open any tournament and tap Follow to keep it pinned right here."
                    : isHi
                    ? "अपना खोज शब्द या फ़िल्टर बदलकर देखें।"
                    : "Try clearing your search, sport, or registration filter."
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredFollowingBase.map((t) =>
                  renderTournamentRowCard(t, null, {
                    isCompleted: t.status === "COMPLETED",
                  }),
                )}
              </div>
            )
          ) : activeTab === "completed" ? (
            /* COMPLETED / RESULTS TAB */
            loading ? (
              <CardGridSkeleton count={4} />
            ) : !isOnline && tournaments.length === 0 ? (
              <OfflineState onRetry={() => void loadPublicTournaments()} />
            ) : queryError && tournaments.length === 0 ? (
              <ErrorState
                message={queryError}
                onRetry={() => void loadPublicTournaments()}
              />
            ) : completedTournaments.length === 0 ? (
              <EmptyState
                variant="tournaments"
                icon={<Trophy className="w-6 h-6" />}
                title={
                  isHi
                    ? "कोई समाप्त टूर्नामेंट नहीं मिला"
                    : "No completed tournaments found"
                }
                description={
                  isHi
                    ? "खोज या खेल फ़िल्टर बदलकर देखें।"
                    : "Try adjusting your search or sport filter to view completed results."
                }
              />
            ) : (
              <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className={`font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    <BarChart3 className="w-4 h-4 text-[#FF6B00]" />
                    <span>
                      {isHi ? "समाप्त टूर्नामेंट" : "Completed Tournaments"} (
                      {completedTournaments.length})
                    </span>
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {completedTournaments.map(({ item: t, distanceKm }) =>
                    renderTournamentRowCard(t, distanceKm, {
                      isCompleted: true,
                    }),
                  )}
                </div>
              </section>
            )
          ) : /* ALL TAB: Live Tournaments + Upcoming Tournaments */
          loading ? (
            <CardGridSkeleton count={4} />
          ) : !isOnline && tournaments.length === 0 ? (
            <OfflineState onRetry={() => void loadPublicTournaments()} />
          ) : queryError && tournaments.length === 0 ? (
            <ErrorState
              message={queryError}
              onRetry={() => void loadPublicTournaments()}
            />
          ) : liveTournaments.length === 0 &&
            upcomingTournaments.length === 0 &&
            completedTournaments.length === 0 ? (
            <EmptyState
              variant="tournaments"
              icon={<Trophy className="w-6 h-6" />}
              title={
                tournaments.length === 0
                  ? isHi
                    ? "अभी कोई टूर्नामेंट नहीं बना है"
                    : "No tournaments created yet"
                  : isHi
                  ? "कोई मिलता-जुलता टूर्नामेंट नहीं मिला"
                  : "No matching tournaments"
              }
              description={
                tournaments.length === 0
                  ? isHi
                    ? "MaidanLive पर सत्यापित और प्रकाशित टूर्नामेंट यहाँ दिखेंगे।"
                    : "Tournaments verified and published on MaidanLive will appear here."
                  : isHi
                  ? "अपना खोज शब्द, शहर, खेल या पंजीकरण फ़िल्टर बदलकर देखें।"
                  : "Try adjusting your search, city, sport, or registration filter."
              }
            />
          ) : (
            <div className="space-y-6">
              {/* LIVE TOURNAMENTS SECTION */}
              <section
                id="live-tournaments-section"
                className="scroll-mt-20 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className={`font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    <Radio className="w-4 h-4 text-red-500" />
                    <span className="tabular-nums">
                      {isHi ? "लाइव टूर्नामेंट" : "Live Tournaments"} (
                      {liveTournaments.length})
                    </span>
                  </h2>
                  {liveTournaments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setExpandLiveGrid((v) => !v)}
                      className="text-xs sm:text-sm font-bold text-[#FF6B00] hover:text-[#EA580C] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>
                        {expandLiveGrid
                          ? isHi
                            ? "कम दिखाएं"
                            : "Show Less"
                          : isHi
                          ? "सभी देखें"
                          : "See All"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {liveTournaments.length === 0 ? (
                  <div
                    className={`rounded-2xl border p-4 text-xs sm:text-sm ${
                      isDarkArena
                        ? "bg-[#111827] border-white/10 text-slate-400"
                        : "bg-white border-slate-200 text-slate-500"
                    }`}
                  >
                    {isHi
                      ? "अभी कोई लाइव टूर्नामेंट नहीं चल रहा है। आगामी टूर्नामेंट नीचे देखें।"
                      : "No tournaments are live right now. Check upcoming tournaments below."}
                  </div>
                ) : (
                  <div
                    className={
                      expandLiveGrid
                        ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5"
                        : "flex overflow-x-auto no-scrollbar gap-3.5 pb-1 snap-x snap-mandatory"
                    }
                  >
                    {liveTournaments.map(({ item: t, distanceKm }, idx) => {
                      const liveInfo = liveStreamInfoByTournament.get(t.id);
                      const viewerCount =
                        liveInfo && liveInfo.totalViewers > 0
                          ? liveInfo.totalViewers
                          : (t.followersCount || 0) > 0
                          ? t.followersCount || 0
                          : 0;
                      const backdropUrl =
                        liveInfo?.coverUrl || t.galleryImages?.[0] || "";
                      const teamCount = t.teamIds?.length || 0;
                      const stageText =
                        liveInfo?.stageLabel ||
                        (isHi ? "लाइव जारी" : "Live Action");
                      const isFeatured = idx === 0;

                      return (
                        <Link
                          key={t.id}
                          to={`/tournaments/${t.id}`}
                          className={`group relative rounded-2xl overflow-hidden bg-[#0B1020] min-h-[178px] sm:min-h-[188px] flex flex-col justify-between p-3 snap-start transition-transform duration-200 hover:-translate-y-0.5 ${
                            expandLiveGrid
                              ? "w-full"
                              : "w-[82vw] max-w-[330px] sm:w-[340px] shrink-0"
                          } ${
                            isFeatured
                              ? "border-2 border-[#FF6B00] shadow-lg shadow-orange-600/20"
                              : "border border-white/15 shadow-md"
                          }`}
                        >
                          {/* Backdrop media */}
                          {backdropUrl ? (
                            <img
                              src={backdropUrl}
                              alt={t.name}
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-br from-[#0F2440] via-[#0B1528] to-[#0A0E1A]"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#060912]/95 via-[#091120]/65 to-[#060912]/45"
                          />

                          {/* Top Badges */}
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-600 text-white text-[10.5px] font-extrabold tracking-wide shadow">
                              <Play className="w-2.5 h-2.5 fill-current" />
                              <span>{isHi ? "लाइव" : "LIVE"}</span>
                            </span>

                            {viewerCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 text-white text-[10.5px] font-bold tabular-nums">
                                <Eye className="w-3 h-3 text-slate-200" />
                                <span>{formatCompactCount(viewerCount)}</span>
                              </span>
                            )}
                          </div>

                          {/* Center Info */}
                          <div className="relative z-10 flex items-center gap-3 my-2.5">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-white/20 bg-[#0B1020]/90 shrink-0 shadow-md">
                              <ImagePlaceholder
                                src={t.logoUrl}
                                alt={t.name}
                                variant="tournament"
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <div className="min-w-0 flex-1 space-y-1">
                              <h3 className="font-display text-sm sm:text-base font-extrabold text-white truncate leading-tight">
                                {t.name}
                              </h3>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-200">
                                <span className="inline-flex items-center gap-1 font-semibold">
                                  {renderCardSportGlyph(t.sportType)}
                                  <span>{t.sportType}</span>
                                </span>
                                {t.location && (
                                  <span className="inline-flex items-center gap-1 min-w-0 text-slate-300">
                                    <MapPin className="w-3 h-3 shrink-0" />
                                    <span className="truncate max-w-[125px]">
                                      {t.location}
                                    </span>
                                  </span>
                                )}
                                {distanceKm !== null && (
                                  <span className="text-emerald-300 font-semibold tabular-nums">
                                    {formatDistanceKm(distanceKm)}
                                  </span>
                                )}
                              </div>
                            </div>

                            <span className="w-7 h-7 rounded-full bg-black/45 border border-white/20 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors">
                              <ChevronRight className="w-4 h-4" />
                            </span>
                          </div>

                          {/* Bottom Glass Status Strip */}
                          <div className="relative z-10 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-white">
                            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                              <span
                                aria-hidden="true"
                                className="w-2 h-2 rounded-full bg-red-500 shrink-0"
                              />
                              <span className="truncate">{stageText}</span>
                            </span>
                            <span
                              aria-hidden="true"
                              className="w-px h-3.5 bg-white/20 shrink-0"
                            />
                            <span className="inline-flex items-center gap-1.5 shrink-0 tabular-nums">
                              <Users className="w-3.5 h-3.5 text-[#FF8A33]" />
                              <span>
                                {teamCount > 0
                                  ? `${teamCount} ${isHi ? "टीमें" : "Teams"}`
                                  : isHi
                                  ? "ओपन"
                                  : "Open"}
                              </span>
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* UPCOMING TOURNAMENTS SECTION */}
              <section
                id="upcoming-tournaments-section"
                className="scroll-mt-20 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className={`font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    <Calendar className="w-4 h-4 text-[#FF6B00]" />
                    <span className="tabular-nums">
                      {isHi ? "आगामी टूर्नामेंट" : "Upcoming Tournaments"} (
                      {upcomingTournaments.length})
                    </span>
                  </h2>
                  {upcomingTournaments.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllUpcoming((v) => !v)}
                      className="text-xs sm:text-sm font-bold text-[#FF6B00] hover:text-[#EA580C] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>
                        {showAllUpcoming
                          ? isHi
                            ? "कम दिखाएं"
                            : "Show Less"
                          : isHi
                          ? "सभी देखें"
                          : "See All"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {upcomingTournaments.length === 0 ? (
                  <div
                    className={`rounded-2xl border p-4 text-xs sm:text-sm ${
                      isDarkArena
                        ? "bg-[#111827] border-white/10 text-slate-400"
                        : "bg-white border-slate-200 text-slate-500"
                    }`}
                  >
                    {isHi
                      ? "कोई आगामी टूर्नामेंट नहीं मिला।"
                      : "No upcoming tournaments match your current search or filter."}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {visibleUpcoming.map(({ item: t, distanceKm }) =>
                      renderTournamentRowCard(t, distanceKm),
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      <ApplyTournamentModal
        open={applyModalOpen}
        onClose={() => {
          setApplyModalOpen(false);
          setEditingApplication(null);
        }}
        initialApplication={editingApplication}
        mode={
          editingApplication?.approvalStatus === "APPROVED"
            ? "post_approval_edit"
            : editingApplication
            ? "edit"
            : "create"
        }
        draftUserId={customerUser?.id || "anon"}
        defaultApplicantName={customerUser?.name || ""}
        defaultApplicantPhone={customerUser?.phone || ""}
        onPlayerIdRequired={() => {
          navigate(
            buildPlayerRegistrationRedirectPath(
              "/tournaments?apply=1",
              "tournament-create",
            ),
          );
        }}
        onSuccess={(_created, msg) => {
          setSuccess(msg);
          void queryClient.invalidateQueries({
            queryKey: ["userPrivate", "tournamentApplications", customerScope],
          });
          switchTab("my-tournaments");
        }}
      />

      {/* REGISTRATION-STATE-ONLY FILTER MODAL */}
      <Modal
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title={isHi ? "टूर्नामेंट फ़िल्टर" : "Filter Tournaments"}
        subtitle={
          isHi
            ? "पंजीकरण स्थिति के आधार पर फ़िल्टर करें"
            : "Filter tournaments by registration state"
        }
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <div className="space-y-2.5">
            <p
              className={`text-[11px] font-bold uppercase tracking-wider ${
                isDarkArena ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {isHi ? "टीम पंजीकरण स्थिति" : "Registration State"}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  value: "",
                  label: isHi
                    ? "सभी पंजीकरण स्थितियां"
                    : "All Registration States",
                },
                {
                  value: "open",
                  label: isHi ? "पंजीकरण खुला" : "Registration Open",
                },
                {
                  value: "closed",
                  label: isHi ? "पंजीकरण बंद" : "Registration Closed",
                },
              ].map((opt) => {
                const selected = regFilter === opt.value;
                return (
                  <button
                    key={opt.value || "all"}
                    type="button"
                    onClick={() => setRegFilter(opt.value)}
                    className={`min-h-[46px] px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-between transition-all active:scale-[0.99] ${
                      selected
                        ? isDarkArena
                          ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF9B52] font-bold shadow-xs"
                          : "bg-orange-50 border-[#FF6B00] text-[#EA580C] font-bold shadow-xs"
                        : isDarkArena
                        ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/20"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#FF6B00]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`flex items-center justify-between gap-2.5 pt-3 border-t ${
              isDarkArena ? "border-white/10" : "border-slate-200"
            }`}
          >
            <button
              type="button"
              onClick={resetAllFilters}
              className={`min-h-[42px] px-4 py-2 text-xs font-bold border rounded-xl transition-all active:scale-[.97] ${
                isDarkArena
                  ? "text-slate-200 bg-white/10 hover:bg-white/15 border-white/10"
                  : "text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200"
              }`}
            >
              {isHi ? "रीसेट करें" : "Reset"}
            </button>
            <button
              type="button"
              onClick={() => setFilterModalOpen(false)}
              className="min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-[#FF6B00] hover:bg-[#EA580C] rounded-xl shadow-md shadow-orange-600/20 transition-all active:scale-[.97]"
            >
              {isHi
                ? `परिणाम देखें (${rankedPublic.length})`
                : `Show ${rankedPublic.length} Results`}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(
          statusModalTarget && isOrganizerOfTournament(statusModalTarget),
        )}
        onClose={() => setStatusModalTarget(null)}
        title={`${
          isHi ? "आयोजक स्थिति नियंत्रण" : "Organizer Status Control"
        } · ${statusModalTarget?.name || ""}`}
        subtitle={
          isHi
            ? "तिथियों के अनुसार स्थिति स्वतः अपडेट होती है, या स्पष्ट कारण के साथ मैन्युअल रूप से बदलें।"
            : "Status updates automatically by dates, or override manually with a clear reason."
        }
        maxWidthClass="max-w-lg"
      >
        {statusModalTarget && (
          <form onSubmit={handleSaveOrganizerStatus} className="space-y-4">
            <div
              className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                isDarkArena
                  ? "bg-white/5 border-white/10 text-slate-300"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <p>
                <span className="font-bold">
                  {isHi ? "निर्धारित तिथियां:" : "Schedule Dates:"}
                </span>{" "}
                {statusModalTarget.startDate
                  ? new Date(statusModalTarget.startDate).toLocaleDateString()
                  : isHi
                  ? "प्रारंभ तिथि नहीं"
                  : "No start date"}{" "}
                {statusModalTarget.endDate
                  ? `– ${new Date(
                      statusModalTarget.endDate,
                    ).toLocaleDateString()}`
                  : ""}
              </p>
              <p>
                <span className="font-bold">
                  {isHi ? "तिथि-आधारित स्थिति:" : "Date-Computed Status:"}
                </span>{" "}
                <span
                  className={`font-bold ${
                    isDarkArena ? "text-white" : "text-slate-900"
                  }`}
                >
                  {computeDateDrivenTournamentStatus(
                    statusModalTarget.startDate,
                    statusModalTarget.endDate,
                  ) ||
                    (isHi
                      ? "पर्याप्त तिथियां नहीं (वर्तमान बनी रहेगी)"
                      : "Not enough dates (keeps current)")}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatusMode("AUTO")}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${
                  statusMode === "AUTO"
                    ? isDarkArena
                      ? "bg-white text-slate-950 border-white shadow-md"
                      : "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-950/20"
                    : isDarkArena
                    ? "bg-white/5 text-slate-200 border-white/10 hover:bg-white/10"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isHi ? "ऑटो (तिथि अनुसार)" : "Auto (By Dates)"}</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusMode("MANUAL")}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${
                  statusMode === "MANUAL"
                    ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white border-transparent shadow-lg shadow-orange-600/20"
                    : isDarkArena
                    ? "bg-white/5 text-slate-200 border-white/10 hover:bg-white/10"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isHi ? "मैन्युअल बदलाव" : "Manual Override"}</span>
              </button>
            </div>

            {statusMode === "MANUAL" && (
              <div>
                <label
                  className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                    isDarkArena ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {isHi ? "नई स्थिति *" : "New Status *"}
                </label>
                <select
                  value={statusValue}
                  onChange={(e) =>
                    setStatusValue(
                      e.target.value as "UPCOMING" | "ONGOING" | "COMPLETED",
                    )
                  }
                  className={`w-full min-h-[44px] px-3 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${
                    isDarkArena
                      ? "border-white/15 bg-[#0B111D] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-900"
                  }`}
                >
                  <option value="UPCOMING">
                    {isHi ? "आगामी (UPCOMING)" : "UPCOMING"}
                  </option>
                  <option value="ONGOING">
                    {isHi ? "लाइव / जारी (ONGOING)" : "ONGOING (Running)"}
                  </option>
                  <option value="COMPLETED">
                    {isHi ? "समाप्त (COMPLETED)" : "COMPLETED"}
                  </option>
                </select>
              </div>
            )}

            <div>
              <label
                className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {statusMode === "MANUAL"
                  ? isHi
                    ? "बदलाव का कारण *"
                    : "Reason for Change *"
                  : isHi
                  ? "नोट (वैकल्पिक)"
                  : "Note (Optional)"}
              </label>
              <textarea
                rows={2}
                required={statusMode === "MANUAL"}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder={
                  statusMode === "MANUAL"
                    ? isHi
                      ? "उदा. बारिश के कारण स्थगित, या फ़ाइनल समय बदला"
                      : "e.g. Postponed due to rain, or finals rescheduled"
                    : isHi
                    ? "उदा. स्वचालित तिथि-आधारित शेड्यूल फिर से शुरू"
                    : "e.g. Resuming automatic date-based schedule"
                }
                className={`w-full px-3 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${
                  isDarkArena
                    ? "border-white/15 bg-[#0B111D] text-white placeholder:text-slate-500"
                    : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400"
                }`}
              />
            </div>

            {statusModalTarget.statusHistory &&
              statusModalTarget.statusHistory.length > 0 && (
                <div
                  className={`space-y-1.5 max-h-32 overflow-y-auto border-t pt-3 ${
                    isDarkArena ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <p
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isDarkArena ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {isHi ? "हालिया स्थिति इतिहास" : "Recent Status History"}
                  </p>
                  {statusModalTarget.statusHistory
                    .slice()
                    .reverse()
                    .slice(0, 4)
                    .map((h, i) => (
                      <div
                        key={`${h.changedAt}-${i}`}
                        className={`text-[11px] border rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                          isDarkArena
                            ? "bg-white/5 border-white/10 text-slate-200"
                            : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        <span className="min-w-0 truncate">
                          <strong>{h.status}</strong> ({h.mode}) · {h.reason}
                        </span>
                        <span className="text-slate-400 shrink-0">
                          {new Date(h.changedAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                </div>
              )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStatusModalTarget(null)}
                className={`min-h-[42px] px-4 py-2 text-xs font-bold border rounded-xl transition-all active:scale-[.97] ${
                  isDarkArena
                    ? "text-slate-200 bg-white/5 border-white/15 hover:bg-white/10"
                    : "text-slate-700 bg-white border-slate-300 hover:bg-slate-50"
                }`}
              >
                {isHi ? "रद्द करें" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={savingStatus}
                className="min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#FF6B00] to-[#EA580C] rounded-xl hover:opacity-95 shadow-lg shadow-orange-600/20 disabled:opacity-50 transition-all active:scale-[.97]"
              >
                {savingStatus
                  ? isHi
                    ? "सहेजा जा रहा है..."
                    : "Saving..."
                  : isHi
                  ? "स्थिति सहेजें"
                  : "Save Status"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <PaymentProofViewerModal
        open={Boolean(docPreview)}
        onClose={() => setDocPreview(null)}
        title={docPreview?.title || "Document Preview"}
        fileUrlPath={docPreview?.fileUrlPath || ""}
        fileName={docPreview?.fileName}
        mimeTypeHint={docPreview?.mimeTypeHint}
        portal="customer"
      />

      <ShareContentModal
        open={Boolean(chatShareTarget)}
        onClose={() => setChatShareTarget(null)}
        payload={
          chatShareTarget
            ? {
                mode: "tournament",
                tournamentId: chatShareTarget.id,
                name: chatShareTarget.name,
                sportType: chatShareTarget.sportType,
              }
            : null
        }
      />
    </div>
  );
}
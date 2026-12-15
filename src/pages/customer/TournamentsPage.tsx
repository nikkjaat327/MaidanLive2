import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  Filter,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import {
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
import { AutoScrollPhotoGallery } from "../../components/common/AutoScrollPhotoGallery.tsx";
import { PaymentProofViewerModal } from "../../components/common/PaymentProofViewerModal.tsx";
import { ApplyTournamentModal } from "../../components/tournaments/ApplyTournamentModal.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { CACHE_POLICIES, queryKeys } from "../../cache/queryKeys.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import { useTournamentsListQuery } from "../../hooks/queries/useTournamentsQueries.ts";
import { useMyPlayerSummaryQuery } from "../../hooks/queries/usePlayersQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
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

export function TournamentsPage() {
  const { language } = useLanguage();
  const isHi = language === "hi";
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

  const initialTab =
    searchParams.get("tab") === "my-applications" && Boolean(customerUser)
      ? "my-applications"
      : "public";
  const [activeTab, setActiveTab] = useState<"public" | "my-applications">(
    initialTab,
  );

  const tournamentsQuery = useTournamentsListQuery();
  const myApplicationsQuery = useQuery({
    queryKey: ["userPrivate", "tournamentApplications", customerScope] as const,
    queryFn: () => platformOpsService.listMyTournamentApplications(),
    enabled: isCustomer,
    staleTime: CACHE_POLICIES.tournaments.staleTime,
    gcTime: CACHE_POLICIES.tournaments.gcTime,
  });

  const tournaments = tournamentsQuery.data || [];
  const myApplications = isCustomer ? myApplicationsQuery.data || [] : [];
  const loading = tournamentsQuery.isLoading && tournaments.length === 0;
  const appsLoading =
    myApplicationsQuery.isLoading && myApplications.length === 0;
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const queryError =
    error ||
    (tournamentsQuery.isError
      ? extractApiError(tournamentsQuery.error, "Unable to load tournaments.")
      : null) ||
    (myApplicationsQuery.isError
      ? extractApiError(
          myApplicationsQuery.error,
          "Unable to load your tournament applications.",
        )
      : null);

  useScrollRestoration("tournaments", { ready: !loading && !appsLoading });

  const [searchTerm, setSearchTerm] = useState("");
  const [sportFilter, setSportFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [locationFilterCoords, setLocationFilterCoords] =
    useState<LatLng | null>(null);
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

  const loadMyApplications = useCallback(async () => {
    if (!isCustomer) return;
    await myApplicationsQuery.refetch();
  }, [isCustomer, myApplicationsQuery]);

  const hasCreatedTournament = Boolean(
    customerUser && myApplications.length > 0,
  );
  const canOpenMyAppsTab = Boolean(customerUser);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "my-applications" && canOpenMyAppsTab) {
      setActiveTab("my-applications");
    } else if (tabParam !== "my-applications" || !customerUser) {
      setActiveTab("public");
      if (tabParam === "my-applications" && !customerUser) {
        const next = new URLSearchParams(searchParams);
        next.delete("tab");
        setSearchParams(next, { replace: true });
      }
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
    canOpenMyAppsTab,
    customerUser,
    playerSummaryQuery.isPending,
    playerSummary,
    navigate,
    setSearchParams,
  ]);

  // Real-time refresh when Admin approves, marks under review, rejects, or updates tournament status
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

  const switchTab = (nextTab: "public" | "my-applications") => {
    // Allow My Applications tab for any signed-in customer, even with 0 applications
    if (nextTab === "my-applications" && !canOpenMyAppsTab) return;
    setActiveTab(nextTab);
    const next = new URLSearchParams(searchParams);
    if (nextTab === "my-applications") {
      next.set("tab", "my-applications");
    } else {
      next.delete("tab");
      next.delete("highlight");
    }
    setSearchParams(next, { replace: true });
  };

  // Auto-geocode typed locationFilter
  useEffect(() => {
    const clean = locationFilter.trim();
    if (!clean) {
      setLocationFilterCoords(null);
      return;
    }
    const local = lookupLocalCoords(clean);
    if (local) {
      setLocationFilterCoords(local);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void geocodePlaceAsync(clean).then((coords) => {
        if (!cancelled) setLocationFilterCoords(coords);
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [locationFilter]);

  const locations = useMemo(() => {
    const set = new Set<string>();
    tournaments.forEach((t) => {
      if (t.location?.trim()) set.add(t.location.trim());
    });
    return Array.from(set).sort();
  }, [tournaments]);

  const filteredBase = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const locQ = locationFilter.trim().toLowerCase();
    const rows = tournaments
      .map((t) => {
        let locDist: number | null = null;
        if (locationFilterCoords) {
          const targetCoords = isValidLatLng(t.latitude, t.longitude)
            ? { lat: t.latitude!, lng: t.longitude! }
            : extractCoordsFromMapsUrl(t.googleMapsUrl) ||
              lookupLocalCoords(t.location);
          if (targetCoords) {
            locDist = calculateDistanceKm(locationFilterCoords, targetCoords);
          }
        }
        return { t, locDist };
      })
      .filter(({ t, locDist }) => {
        if (sportFilter && t.sportType !== sportFilter) return false;
        if (statusFilter && t.status !== statusFilter) return false;
        if (locQ) {
          const textMatches = (t.location || "").toLowerCase().includes(locQ);
          const geoMatches = locDist !== null && locDist <= 60;
          if (!textMatches && !geoMatches) return false;
        }
        if (
          regFilter === "open" &&
          !(t.registrationOpen && t.status !== "COMPLETED")
        )
          return false;
        if (
          regFilter === "closed" &&
          t.registrationOpen &&
          t.status !== "COMPLETED"
        )
          return false;
        if (q) {
          const hay = `${t.name} ${t.location || ""} ${t.organizerName || ""} ${
            t.sportType
          }`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    if (locQ && locationFilterCoords && !isNearMeActive) {
      rows.sort((a, b) => {
        const aExact = (a.t.location || "").toLowerCase().includes(locQ)
          ? 0
          : 1;
        const bExact = (b.t.location || "").toLowerCase().includes(locQ)
          ? 0
          : 1;
        if (aExact !== bExact) return aExact - bExact;
        if (a.locDist !== null && b.locDist !== null)
          return a.locDist - b.locDist;
        return 0;
      });
    }
    return rows.map((r) => r.t);
  }, [
    tournaments,
    searchTerm,
    sportFilter,
    statusFilter,
    locationFilter,
    locationFilterCoords,
    regFilter,
    isNearMeActive,
  ]);

  const activeFilterCount = [
    searchTerm.trim(),
    sportFilter,
    statusFilter,
    locationFilter.trim(),
    regFilter,
  ].filter(Boolean).length;

  const resetAllFilters = () => {
    setSearchTerm("");
    setSportFilter("");
    setStatusFilter("");
    setLocationFilter("");
    setLocationFilterCoords(null);
    setRegFilter("");
  };

  const nearMeResult = useNearMeRanked(filteredBase, nearMePref, (t) => ({
    lat: t.latitude,
    lng: t.longitude,
    googleMapsUrl: t.googleMapsUrl,
    locationText: t.location,
  }));
  const filteredEntries = nearMeResult.ranked;

  const pendingAppsCount = myApplications.filter(
    (a) =>
      a.approvalStatus === "PENDING_VERIFICATION" ||
      a.approvalStatus === "UNDER_REVIEW",
  ).length;

  return (
    <div className="relative w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-7 pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-[#FF6B00]/10 via-transparent to-transparent"
      />

      {/* Header */}
      <header className="space-y-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF6B00]">
            <Trophy className="w-3.5 h-3.5" />
            Compete
          </span>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-tight text-slate-900 mt-1">
            {isHi ? "टूर्नामेंट" : "Tournaments"}
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-xl">
            {isHi
              ? "MaidanLive पर सत्यापित टूर्नामेंट, लाइव मैच और फ़िक्सचर देखें।"
              : "Explore verified tournaments, live matches, and schedules across MaidanLive."}
          </p>
        </div>

        {/* Single-row compact controls: [Public] [My Applications] [Filter] */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => switchTab("public")}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all active:scale-[.97] ${
              activeTab === "public"
                ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <span>{isHi ? "पब्लिक" : "Public"}</span>
            <span className="font-mono text-[10px] opacity-80">
              ({tournaments.length})
            </span>
          </button>

          {canOpenMyAppsTab && (
            <button
              type="button"
              onClick={() => switchTab("my-applications")}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all active:scale-[.97] ${
                activeTab === "my-applications"
                  ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span>{isHi ? "मेरे आवेदन" : "Applications"}</span>
              <span
                className={`px-1 py-0.5 rounded font-mono text-[10px] font-bold leading-none ${
                  pendingAppsCount > 0
                    ? activeTab === "my-applications"
                      ? "bg-white/20 text-white"
                      : "bg-[#FF6B00] text-white"
                    : activeTab === "my-applications"
                    ? "bg-white/20 text-white"
                    : "bg-white text-slate-700"
                }`}
              >
                {myApplications.length}
              </span>
            </button>
          )}

          {activeTab === "public" && (
            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border transition-all active:scale-[.97] ${
                activeFilterCount > 0
                  ? "bg-orange-50 text-[#EA580C] border-orange-300 shadow-sm"
                  : "bg-white text-slate-800 border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm"
              }`}
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span>{isHi ? "फ़िल्टर" : "Filter"}</span>
              {activeFilterCount > 0 && (
                <span className="px-1 py-0.5 rounded font-mono text-[10px] font-bold bg-[#FF6B00] text-white leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      <FeedbackBanner
        type="error"
        message={queryError}
        onDismiss={() => setError(null)}
      />
      <FeedbackBanner
        type="success"
        message={success}
        onDismiss={() => setSuccess(null)}
      />

      {activeTab === "my-applications" && canOpenMyAppsTab ? (
        appsLoading ? (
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
                  className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-4 transition-all shadow-sm hover:shadow-lg ${
                    isHighlighted
                      ? "border-[#FF6B00] ring-2 ring-orange-200"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold uppercase text-[#FF6B00]">
                          {app.sportType}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-600 inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {app.location}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" />
                          {isHi ? "सबमिट:" : "Submitted"}{" "}
                          {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                        {app.name}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1">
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
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {isHi ? "स्वीकृत और लाइव" : "Approved & Live"}
                          </span>
                        </span>
                      )}
                      {status === "PENDING_VERIFICATION" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {isHi ? "सत्यापन लंबित" : "Pending Verification"}
                          </span>
                        </span>
                      )}
                      {status === "UNDER_REVIEW" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isHi ? "समीक्षाधीन" : "Under Review"}</span>
                        </span>
                      )}
                      {status === "REJECTED" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{isHi ? "अस्वीकृत" : "Rejected"}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {app.reviewNotes && status !== "REJECTED" && (
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                      <p className="font-bold">
                        {isHi ? "एडमिन समीक्षा नोट्स:" : "Admin Review Notes:"}
                      </p>
                      <p className="mt-0.5">{app.reviewNotes}</p>
                    </div>
                  )}

                  {app.statusOverrideMode === "MANUAL" &&
                    app.statusOverrideReason && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        <span className="font-bold">
                          {isHi
                            ? "मैन्युअल स्थिति कारण:"
                            : "Manual Status Override Reason:"}
                        </span>{" "}
                        {app.statusOverrideReason}
                      </div>
                    )}

                  {status === "REJECTED" && app.rejectionReason && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                      <p className="font-bold">
                        {isHi
                          ? "एडमिन अस्वीकृति कारण:"
                          : "Admin Rejection Reason:"}
                      </p>
                      <p className="mt-0.5">{app.rejectionReason}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <div>
                      <p className="text-slate-500 font-medium">
                        {isHi ? "संपर्क फ़ोन" : "Contact Phone"}
                      </p>
                      <p className="text-slate-900 font-semibold mt-0.5 tabular-nums">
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
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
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
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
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
                          <p className="text-slate-900 font-semibold tabular-nums">
                            {app.creationFeeCurrency || "INR"}{" "}
                            {app.creationFeeAmount} ·{" "}
                            <span className="text-emerald-700">
                              {isHi ? "100% वापसी योग्य" : "100% Refundable"}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {isHi ? "रिफंड स्थिति:" : "Refund Status:"}{" "}
                            <span className="font-bold text-slate-800">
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
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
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
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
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
                        <p className="text-slate-700 font-medium mt-0.5">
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
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-all active:scale-[.97]"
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
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-all active:scale-[.97]"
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
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-all active:scale-[.97] shadow-md shadow-slate-950/20"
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
        <>
          {/* Active Filter Summary (Near Me control removed) */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] font-semibold hover:bg-orange-100 transition-all active:scale-[.97]"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>
                    {isHi
                      ? `${activeFilterCount} फ़िल्टर हटाएं`
                      : `Clear ${activeFilterCount} filter${
                          activeFilterCount > 1 ? "s" : ""
                        }`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <CardGridSkeleton count={6} />
          ) : !isOnline && tournaments.length === 0 ? (
            <OfflineState onRetry={() => void loadPublicTournaments()} />
          ) : queryError && tournaments.length === 0 ? (
            <ErrorState
              message={queryError}
              onRetry={() => void loadPublicTournaments()}
            />
          ) : filteredEntries.length === 0 ? (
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
                    : "Tournaments verified and published on MaidanLive will appear here with linked match broadcasts and teams."
                  : isHi
                  ? "अपना खेल, स्थिति, स्थान, या खोज फ़िल्टर बदलकर देखें।"
                  : "Try adjusting your sport, status, location, or search filter."
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredEntries.map(({ item: t, distanceKm }) => {
                const firstPrizeSummary =
                  t.prizes?.first?.amount?.trim() ||
                  t.prizes?.first?.label?.trim() ||
                  t.prizeMoney?.trim() ||
                  "";
                const datesLabel = t.startDate
                  ? `${new Date(t.startDate).toLocaleDateString()}${
                      t.endDate
                        ? ` – ${new Date(t.endDate).toLocaleDateString()}`
                        : ""
                    }`
                  : undefined;
                const shareUrl = buildTournamentUrl(t.id);
                const hasGallery = Boolean(
                  t.galleryImages && t.galleryImages.length > 0,
                );
                const distanceBadge =
                  distanceKm !== null
                    ? isHi
                      ? `${formatDistanceKm(distanceKm)} दूर`
                      : `${formatDistanceKm(distanceKm)} away`
                    : nearMePref.city &&
                      matchesPreferredCity(t.location, nearMePref.city)
                    ? isHi
                      ? "आपके पास"
                      : "Near You"
                    : "";

                return (
                  <div
                    key={t.id}
                    className="group bg-white border border-slate-200 rounded-2xl hover:border-[#FF6B00]/50 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between overflow-hidden"
                  >
                    {hasGallery && (
                      <AutoScrollPhotoGallery
                        images={t.galleryImages!}
                        title={t.name}
                        imageVariant="tournament"
                        aspectClassName="aspect-video"
                        containerClassName="border-b border-slate-100"
                        showThumbnails={false}
                        showFullSizeButton
                        autoAdvanceMs={2000}
                      />
                    )}

                    <Link
                      to={`/tournaments/${t.id}`}
                      className="p-4 sm:p-5 pb-4 flex-1 flex items-start gap-3.5"
                    >
                      <ImagePlaceholder
                        src={t.logoUrl}
                        alt={t.name}
                        variant="tournament"
                        className="w-12 h-12 rounded-xl border border-slate-200 shrink-0 mt-0.5"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-bold text-[#FF6B00] uppercase">
                            {t.sportType}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              t.status === "ONGOING"
                                ? "text-emerald-700 font-semibold"
                                : t.status === "UPCOMING"
                                ? "text-amber-700 font-medium"
                                : "text-slate-500"
                            }
                          >
                            {t.status}
                          </span>
                          {t.registrationOpen && t.status !== "COMPLETED" && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                                {isHi ? "पंजीकरण खुला" : "Reg Open"}
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="font-display text-lg font-bold text-slate-900 leading-snug group-hover:text-[#FF6B00] transition-colors">
                          {t.name}
                        </h2>
                        {t.description && (
                          <p className="text-sm text-slate-600 line-clamp-2">
                            {t.description}
                          </p>
                        )}
                        <p className="text-xs font-medium text-slate-500 tabular-nums pt-0.5">
                          {(t.teamIds?.length || 0) > 0
                            ? isHi
                              ? `${t.teamIds?.length} टीमें जुड़ीं`
                              : `${t.teamIds?.length} team${
                                  t.teamIds?.length === 1 ? "" : "s"
                                } enrolled`
                            : isHi
                            ? "पंजीकरण खुला"
                            : "Open for squad entries"}
                          {t.paymentMode === "SECURITY_DEPOSIT" &&
                          (t.securityDepositAmount || 0) > 0
                            ? ` · Deposit ₹${t.securityDepositAmount}`
                            : (t.registrationFee || 0) > 0 &&
                              t.paymentMode !== "NONE"
                            ? ` · Entry ₹${t.registrationFee}`
                            : ` · ${isHi ? "निःशुल्क प्रवेश" : "Free Entry"}`}
                        </p>
                      </div>
                    </Link>

                    <div className="px-4 sm:px-5 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                        {t.location && (
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{t.location}</span>
                            {distanceBadge && (
                              <span className="text-emerald-700 text-[11px] font-bold font-mono tabular-nums shrink-0">
                                · {distanceBadge}
                              </span>
                            )}
                          </span>
                        )}
                        {t.startDate && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {new Date(t.startDate).toLocaleDateString()}
                            </span>
                          </span>
                        )}
                        {firstPrizeSummary && (
                          <span className="text-amber-800 font-semibold truncate">
                            {t.prizes?.first?.amount?.trim()
                              ? `${
                                  isHi ? "प्रथम:" : "1st:"
                                } ${firstPrizeSummary}`
                              : firstPrizeSummary}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {t.registrationOpen && t.status === "UPCOMING" && (
                          <Link
                            to={`/tournaments/${t.id}?tab=register`}
                            className="min-h-[36px] inline-flex items-center px-3 py-1 rounded-lg bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:opacity-95 text-white text-xs font-bold shadow-md shadow-orange-600/20 transition-all active:scale-[.97]"
                          >
                            {isHi ? "टीम दर्ज करें" : "Register"}
                          </Link>
                        )}
                        {t.status === "UPCOMING" && (
                          <button
                            type="button"
                            onClick={() =>
                              void toggleTournamentReminder({
                                id: t.id,
                                name: t.name,
                                sportType: t.sportType,
                                startDate: t.startDate,
                              })
                            }
                            aria-pressed={isTournamentReminded(t.id)}
                            title={
                              isHi
                                ? "मैच शुरू होने पर अलर्ट पाएं"
                                : "Notify me before start & live"
                            }
                            className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg border transition-all active:scale-[.97] ${
                              isTournamentReminded(t.id)
                                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                            }`}
                          >
                            {isTournamentReminded(t.id) ? (
                              <BellRing className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Bell className="w-3 h-3 text-[#FF6B00]" />
                            )}
                            <span>
                              {isTournamentReminded(t.id)
                                ? isHi
                                  ? "अलर्ट चालू"
                                  : "Alert On"
                                : isHi
                                ? "याद दिलाएं"
                                : "Notify Me"}
                            </span>
                          </button>
                        )}
                        {isOrganizerOfTournament(t) && (
                          <button
                            type="button"
                            onClick={() => openOrganizerStatusModal(t)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-all active:scale-[.97]"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>
                              {isHi ? "स्टेटस बदलें" : "Change Status"}
                            </span>
                          </button>
                        )}
                        <ShareButton
                          variant="card-icon"
                          iconLabel={isHi ? "शेयर कार्ड" : "Share Card"}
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
                            teamCount: t.teamIds?.length,
                            logoUrl: t.logoUrl,
                            shareUrl,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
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
          switchTab("my-applications");
        }}
      />

      {/* Dedicated Tournaments Filter Modal */}
      <Modal
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title={isHi ? "टूर्नामेंट फ़िल्टर करें" : "Filter Tournaments"}
        subtitle={
          isHi
            ? "खेल, स्थिति, स्थान (स्वतः GPS मिलान) या पंजीकरण के आधार पर खोजें"
            : "Filter by sport, status, location (with auto-geocoding), or registration state"
        }
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              {isHi ? "खोजें" : "Search"}
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isHi
                    ? "कप, शहर, आयोजक खोजें..."
                    : "Search cup, city, organizer..."
                }
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                {isHi ? "खेल" : "Sport"}
              </label>
              <select
                value={sportFilter}
                onChange={(e) => setSportFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              >
                <option value="">{isHi ? "सभी खेल" : "All Sports"}</option>
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                {isHi ? "टूर्नामेंट स्थिति" : "Tournament Status"}
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              >
                <option value="">
                  {isHi ? "सभी स्थितियां" : "All Statuses"}
                </option>
                <option value="ONGOING">
                  {isHi ? "लाइव / जारी" : "Ongoing"}
                </option>
                <option value="UPCOMING">{isHi ? "आगामी" : "Upcoming"}</option>
                <option value="COMPLETED">
                  {isHi ? "समाप्त" : "Completed"}
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              {isHi
                ? "स्थान / शहर / क्षेत्र"
                : "Location / City / Village / Area"}
            </label>
            <input
              type="text"
              list="tournament-location-suggestions"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder={
                isHi
                  ? "शहर, गाँव या क्षेत्र लिखें..."
                  : "Type any city, village, or choose below..."
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
            />
            <datalist id="tournament-location-suggestions">
              {locations.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
            <p className="text-[11px] text-slate-500 mt-1">
              {isHi
                ? "किसी भी क्षेत्र का नाम लिखने पर आस-पास के टूर्नामेंट भी दिखेंगे।"
                : "Auto-geocodes typed towns & areas to show tournaments within 60 km too."}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              {isHi ? "टीम पंजीकरण स्थिति" : "Registration State"}
            </label>
            <select
              value={regFilter}
              onChange={(e) => setRegFilter(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
            >
              <option value="">
                {isHi ? "सभी पंजीकरण स्थितियां" : "All Registration States"}
              </option>
              <option value="open">
                {isHi ? "पंजीकरण खुला" : "Registration Open"}
              </option>
              <option value="closed">
                {isHi ? "पंजीकरण बंद" : "Registration Closed"}
              </option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={resetAllFilters}
              className="min-h-[42px] px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all active:scale-[.97]"
            >
              {isHi ? "सभी रीसेट करें" : "Reset Filters"}
            </button>
            <button
              type="button"
              onClick={() => setFilterModalOpen(false)}
              className="min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:opacity-95 rounded-xl shadow-lg shadow-orange-600/20 transition-all active:scale-[.97]"
            >
              {isHi
                ? `परिणाम देखें (${filteredEntries.length})`
                : `Show ${filteredEntries.length} Results`}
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
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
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
                <span className="font-bold text-slate-900">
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
                    ? "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-950/20"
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
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isHi ? "मैन्युअल बदलाव" : "Manual Override"}</span>
              </button>
            </div>

            {statusMode === "MANUAL" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  {isHi ? "नई स्थिति *" : "New Status *"}
                </label>
                <select
                  value={statusValue}
                  onChange={(e) =>
                    setStatusValue(
                      e.target.value as "UPCOMING" | "ONGOING" | "COMPLETED",
                    )
                  }
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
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
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              />
            </div>

            {statusModalTarget.statusHistory &&
              statusModalTarget.statusHistory.length > 0 && (
                <div className="space-y-1.5 max-h-32 overflow-y-auto border-t border-slate-200 pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {isHi ? "हालिया स्थिति इतिहास" : "Recent Status History"}
                  </p>
                  {statusModalTarget.statusHistory
                    .slice()
                    .reverse()
                    .slice(0, 4)
                    .map((h, i) => (
                      <div
                        key={`${h.changedAt}-${i}`}
                        className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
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
                className="min-h-[42px] px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-all active:scale-[.97]"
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
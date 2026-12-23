import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll.ts";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Check,
  CheckCircle2,
  LayoutGrid,
  Lock,
  MapPin,
  MoreHorizontal,
  PlayCircle,
  RefreshCw,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Users,
  X,
} from "lucide-react";
import teamsSquadHero from "../../assets/images/teams_squad_hero_1797837694804.jpg";
import { useQueryClient } from "@tanstack/react-query";
import { TeamData } from "../../types/index.ts";
import { engagementService } from "../../services/engagement/engagementService.ts";
import { communityService } from "../../services/community/communityService.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { queryKeys } from "../../cache/queryKeys.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import { useMyPlayerSummaryQuery } from "../../hooks/queries/usePlayersQueries.ts";
import {
  useMyTeamsQuery,
  useTeamsListQuery,
} from "../../hooks/queries/useTeamsQueries.ts";
import { useTournamentsListQuery } from "../../hooks/queries/useTournamentsQueries.ts";
import { useStreamsListQuery } from "../../hooks/queries/useMatchesQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { CardGridSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { Modal } from "../../components/common/Modal.tsx";
import { TeamAvatar } from "../../components/common/TeamAvatar.tsx";
import { AppImage } from "../../components/common/AppImage.tsx";
import { ImagePlaceholder } from "../../components/common/ImagePlaceholder.tsx";
import {
  SportGlyph,
  SportKey,
  formatCompactCount,
  renderCardSportGlyph,
} from "../../components/home/homeHelpers.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { getSportSquadLimits } from "../../utils/sportPositions.ts";
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
  isPlayerIdRequiredApiError,
} from "../../utils/playerIdGate.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";

type TeamsTab = "all" | "verified" | "my-teams" | "following";
type AvailabilityFilter = "" | "trials" | "open-slots" | "full";

const FEATURED_SPORTS: SportKey[] = [
  "Cricket",
  "Kabaddi",
  "Football",
  "Volleyball",
];

function isTeamVerified(team: TeamData): boolean {
  return Boolean(team.tournamentId || team.hasStartingLineup);
}

function getInitialTab(
  tabParam: string | null,
  hasUser: boolean,
): TeamsTab {
  if (tabParam === "verified") return "verified";
  if (tabParam === "following") return "following";
  if (tabParam === "my-teams" && hasUser) return "my-teams";
  return "all";
}

export function TeamsPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, updateCustomerUser } = useAuth();
  const { t, language } = useLanguage();
  const isHi = language === "hi";
  const { isDarkArena } = useCustomerTheme();
  const { customerScope } = useViewerScope();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<TeamsTab>(() =>
    getInitialTab(searchParams.get("tab"), Boolean(customerUser)),
  );
  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("");
  const [lineupOnly, setLineupOnly] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [moreSportsExpanded, setMoreSportsExpanded] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedTeamId, setCopiedTeamId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [createDraft, setCreateDraft] = useState({
    name: "",
    shortName: "",
    sportType: "Cricket",
    city: "",
    captainName: "",
    bio: "",
  });

  // Unfiltered list keeps hero counts & city/sport options stable
  const allTeamsQuery = useTeamsListQuery();
  const tournamentsQuery = useTournamentsListQuery();
  const streamsQuery = useStreamsListQuery();
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const playerSummary = playerSummaryQuery.data ?? null;

  const allTeams = allTeamsQuery.data || [];
  const tournamentsCount = (tournamentsQuery.data || []).length;
  const liveMatchesCount = useMemo(
    () => (streamsQuery.data || []).filter((s) => s.status === "LIVE").length,
    [streamsQuery.data],
  );
  const loading = allTeamsQuery.isPending && !allTeamsQuery.data;
  const myTeams = customerUser ? myTeamsQuery.data?.teams || [] : [];
  const myTeamsLoading =
    Boolean(customerUser) && myTeamsQuery.isPending && !myTeamsQuery.data;

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "my-teams") {
      setActiveTab("my-teams");
    } else if (tabParam === "verified") {
      setActiveTab("verified");
    } else if (tabParam === "following") {
      setActiveTab("following");
    } else if (!tabParam) {
      setActiveTab("all");
    }

    if (searchParams.get("create") === "1") {
      if (!customerUser) {
        navigate("/login");
        return;
      }
      if (playerSummaryQuery.isPending) return;
      if (!hasCompletedPlayerId(playerSummary)) {
        navigate(
          buildPlayerRegistrationRedirectPath(
            "/teams?create=1",
            "team-create",
          ),
          { replace: true },
        );
        return;
      }
      setCreateDraft((prev) => ({
        ...prev,
        captainName: prev.captainName || customerUser.name || "",
      }));
      setCreateModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("create");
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

  const error =
    mutationError ||
    (allTeamsQuery.isError
      ? extractApiError(allTeamsQuery.error, "Unable to load teams.")
      : myTeamsQuery.isError
      ? extractApiError(myTeamsQuery.error, "Unable to load your teams.")
      : null);

  const loadTeams = useCallback(() => {
    setMutationError(null);
    void allTeamsQuery.refetch();
  }, [allTeamsQuery]);

  useScrollRestoration(`teams:${activeTab}:${sportFilter}`, {
    ready: !loading,
  });

  function switchTab(next: TeamsTab) {
    setActiveTab(next);
    if (next === "all") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: next }, { replace: true });
    }
  }

  const extraSports = useMemo(() => {
    const featuredSet = new Set<string>(FEATURED_SPORTS);
    const extras = new Set<string>();
    for (const sp of SPORT_OPTIONS) {
      if (!featuredSet.has(sp)) extras.add(sp);
    }
    for (const team of allTeams) {
      const sp = team.sportType?.trim();
      if (sp && !featuredSet.has(sp)) extras.add(sp);
    }
    return Array.from(extras);
  }, [allTeams]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const team of allTeams) {
      if (team.city?.trim()) set.add(team.city.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allTeams]);

  const followedIds = useMemo(
    () => new Set(customerUser?.followedTeamIds || []),
    [customerUser?.followedTeamIds],
  );

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTeams.filter((team) => {
      if (sportFilter && team.sportType !== sportFilter) return false;
      if (cityFilter && (team.city || "").trim().toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
      if (lineupOnly && !team.hasStartingLineup) return false;
      const count = team.playerCount ?? 0;
      const maxSquad =
        team.maxSquadSize ?? getSportSquadLimits(team.sportType).maxSquadSize;
      const slotsLeft = team.slotsAvailable ?? Math.max(0, maxSquad - count);
      if (availabilityFilter === "trials" && !team.recruitingOpen) return false;
      if (availabilityFilter === "open-slots" && slotsLeft <= 0) return false;
      if (availabilityFilter === "full" && slotsLeft > 0) return false;

      if (q) {
        const tourName =
          typeof team.tournamentId === "object" && team.tournamentId
            ? team.tournamentId.name
            : "";
        const hay =
          `${team.name} ${team.shortName || ""} ${team.city || ""} ${team.sportType || ""} ${team.captainName || ""} ${tourName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allTeams, search, sportFilter, cityFilter, availabilityFilter, lineupOnly]);

  const verifiedTeams = useMemo(
    () => filteredTeams.filter((team) => isTeamVerified(team)),
    [filteredTeams],
  );

  const followingTeams = useMemo(
    () => filteredTeams.filter((team) => followedIds.has(team.id)),
    [filteredTeams, followedIds],
  );

  const activeModalFilterCount = [
    cityFilter,
    availabilityFilter,
    lineupOnly ? "1" : "",
  ].filter(Boolean).length;

  const resetModalFilters = () => {
    setCityFilter("");
    setAvailabilityFilter("");
    setLineupOnly(false);
  };

  async function handleCreateTeamSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.name.trim()) return;
    try {
      setCreatingTeam(true);
      setMutationError(null);
      const res = await communityService.createMyTeam({
        name: createDraft.name.trim(),
        shortName: createDraft.shortName.trim().toUpperCase() || undefined,
        sportType: createDraft.sportType,
        city: createDraft.city.trim() || undefined,
        captainName: createDraft.captainName.trim() || undefined,
        bio: createDraft.bio.trim() || undefined,
      });
      setCreateModalOpen(false);
      setCreateDraft({
        name: "",
        shortName: "",
        sportType: "Cricket",
        city: "",
        captainName: customerUser?.name || "",
        bio: "",
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) }),
        qc.invalidateQueries({ queryKey: ["teams", "list"] }),
      ]);
      if (res?.team?.id) {
        navigate(`/teams/${res.team.id}`);
      }
    } catch (err) {
      if (isPlayerIdRequiredApiError(err)) {
        setCreateModalOpen(false);
        navigate(
          buildPlayerRegistrationRedirectPath("/teams?create=1", "team-create"),
        );
        return;
      }
      setMutationError(
        extractApiError(
          err,
          isHi
            ? "अभी टीम नहीं बन सकी। कृपया पुनः प्रयास करें।"
            : "Unable to create team right now.",
        ),
      );
    } finally {
      setCreatingTeam(false);
    }
  }

  async function handleFollowToggle(e: React.MouseEvent, team: TeamData) {
    e.preventDefault();
    e.stopPropagation();
    if (!customerUser) {
      navigate("/login?next=%2Fteams");
      return;
    }
    if (busyId === team.id) return;

    const prevFollowedIds = customerUser.followedTeamIds || [];
    const isFollowing = followedIds.has(team.id);
    const nextFollowedIds = isFollowing
      ? prevFollowedIds.filter((id) => id !== team.id)
      : prevFollowedIds.includes(team.id)
      ? prevFollowedIds
      : [...prevFollowedIds, team.id];
    const previousCache = qc.getQueriesData<TeamData[]>({
      queryKey: ["teams", "list"],
    });
    const delta = isFollowing ? -1 : 1;

    setMutationError(null);
    // Optimistically reflect follow state and count immediately
    updateCustomerUser({
      ...customerUser,
      followedTeamIds: nextFollowedIds,
    });
    qc.setQueriesData<TeamData[]>({ queryKey: ["teams", "list"] }, (old) =>
      Array.isArray(old)
        ? old.map((tm) =>
            tm.id === team.id
              ? { ...tm, followersCount: Math.max(0, (tm.followersCount || 0) + delta) }
              : tm,
          )
        : old,
    );

    try {
      setBusyId(team.id);
      const res = isFollowing
        ? await engagementService.unfollowTeam(team.id)
        : await engagementService.followTeam(team.id);
      updateCustomerUser({
        ...customerUser,
        followedTeamIds: res.followedTeamIds,
      });
      qc.setQueriesData<TeamData[]>({ queryKey: ["teams", "list"] }, (old) =>
        Array.isArray(old)
          ? old.map((tm) =>
              tm.id === team.id
                ? { ...tm, followersCount: res.followersCount }
                : tm,
            )
          : old,
      );
      void qc.invalidateQueries({ queryKey: ["following"] });
    } catch (err) {
      // Roll back optimistic state on failure and surface the error
      updateCustomerUser({
        ...customerUser,
        followedTeamIds: prevFollowedIds,
      });
      for (const [key, data] of previousCache) {
        qc.setQueryData(key, data);
      }
      setMutationError(
        extractApiError(
          err,
          isHi
            ? "फ़ॉलो स्थिति अपडेट नहीं हो सकी। कृपया पुनः प्रयास करें।"
            : "Unable to update follow status.",
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickShareTeam(e: React.MouseEvent, team: TeamData) {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/teams/${team.id}`;
    const shareTitle = `${team.name} · MaidanLive`;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: shareTitle,
          text: `${team.name} (${team.sportType})`,
          url,
        });
        return;
      }
    } catch {
      // User dismissed native share sheet or unsupported — fall through to clipboard if needed
    }
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopiedTeamId(team.id);
        window.setTimeout(() => {
          setCopiedTeamId((prev) => (prev === team.id ? null : prev));
        }, 2000);
      }
    } catch {
      // Silently ignore clipboard denial
    }
  }

  const displayedTeams =
    activeTab === "verified"
      ? verifiedTeams
      : activeTab === "following"
      ? followingTeams
      : filteredTeams;

  const surfaceCard = isDarkArena
    ? "bg-[#111827] border-white/10 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";

  const renderTeamCard = (team: TeamData, idx: number) => {
    const tourName =
      typeof team.tournamentId === "object" && team.tournamentId
        ? team.tournamentId.name
        : "";
    const isFollowed = followedIds.has(team.id);
    const verified = isTeamVerified(team);
    const isFeatured = idx === 0;
    const playerCount = team.playerCount ?? 0;
    const maxSquad =
      team.maxSquadSize ?? getSportSquadLimits(team.sportType).maxSquadSize;

    const secondTag = team.shortName
      ? team.shortName
      : tourName
      ? tourName
      : `${playerCount}/${maxSquad}`;
    const thirdTag = team.recruitingOpen
      ? isHi
        ? "ट्रायल्स खुले"
        : "Open Trials"
      : team.hasStartingLineup
      ? isHi
        ? "लाइनअप जारी"
        : "Lineup Set"
      : isHi
      ? "क्लब"
      : "Club";

    return (
      <div
        key={team.id}
        className={`group rounded-2xl border p-2.5 sm:p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${
          isFeatured
            ? isDarkArena
              ? "bg-[#111827] border-[#FF6B00]/80 shadow-lg shadow-orange-600/15"
              : "bg-white border-[#FF6B00]/65 shadow-sm hover:shadow-md"
            : isDarkArena
            ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/50 shadow-lg shadow-black/25"
            : "bg-white border-slate-200/90 hover:border-[#FF6B00]/45 shadow-sm hover:shadow-md"
        }`}
      >
        <div className="flex items-start gap-2.5 sm:gap-3.5">
          {/* Team Emblem */}
          <Link
            to={`/teams/${team.id}`}
            className={`w-14 h-14 sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden border bg-[#0B1020] shrink-0 ${
              isDarkArena ? "border-white/10" : "border-slate-200/70"
            }`}
          >
            <ImagePlaceholder
              src={team.logoUrl}
              alt={team.name}
              variant="team"
              className="w-full h-full object-cover"
            />
          </Link>

          {/* Content */}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Title + Verified + Bookmark */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <Link
                  to={`/teams/${team.id}`}
                  className="inline-flex items-center gap-1.5 min-w-0 max-w-full"
                >
                  <h2
                    className={`font-display text-[15px] sm:text-base font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {team.name}
                  </h2>
                  {verified && (
                    <BadgeCheck
                      aria-label={isHi ? "सत्यापित टीम" : "Verified squad"}
                      className="w-4 h-4 text-[#FF6B00] shrink-0 fill-[#FF6B00]/15"
                    />
                  )}
                </Link>

                <p
                  className={`inline-flex items-center gap-1 text-xs truncate max-w-full ${
                    isDarkArena ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {team.city ? (
                    <>
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{team.city}</span>
                    </>
                  ) : team.captainName ? (
                    <span className="truncate">
                      {isHi ? "कप्तान:" : "Capt."} {team.captainName}
                    </span>
                  ) : (
                    <span>{team.sportType}</span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  aria-label={
                    copiedTeamId === team.id
                      ? isHi
                        ? "लिंक कॉपी हुआ"
                        : "Link copied"
                      : isHi
                      ? "टीम शेयर करें"
                      : "Share team"
                  }
                  title={
                    copiedTeamId === team.id
                      ? isHi
                        ? "कॉपी हो गया!"
                        : "Copied!"
                      : isHi
                      ? "शेयर करें"
                      : "Share"
                  }
                  onClick={(e) => void handleQuickShareTeam(e, team)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                    copiedTeamId === team.id
                      ? isDarkArena
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-emerald-50 text-emerald-700"
                      : isDarkArena
                      ? "text-slate-400 hover:text-white hover:bg-white/10"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {copiedTeamId === team.id ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  aria-pressed={isFollowed}
                  aria-label={
                    isFollowed
                      ? isHi
                        ? "अनफ़ॉलो करें"
                        : "Unfollow team"
                      : isHi
                      ? "टीम फ़ॉलो करें"
                      : "Follow team"
                  }
                  title={
                    isFollowed
                      ? isHi
                        ? "फ़ॉलोइंग"
                        : "Following"
                      : isHi
                      ? "फ़ॉलो करें"
                      : "Follow"
                  }
                  onClick={(e) => void handleFollowToggle(e, team)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                    isFollowed
                      ? isDarkArena
                        ? "bg-[#FF6B00]/20 text-[#FF8A33]"
                        : "bg-orange-50 text-[#FF6B00]"
                      : isDarkArena
                      ? "text-slate-400 hover:text-white hover:bg-white/10"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Bookmark
                    className={`w-[17px] h-[17px] ${
                      isFollowed ? "fill-current" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Bottom Metadata + View Team CTA */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold border ${
                    isDarkArena
                      ? "bg-white/5 border-white/10 text-slate-200"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {renderCardSportGlyph(team.sportType)}
                  <span>{team.sportType}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] sm:text-[11px] font-semibold border max-w-[120px] truncate ${
                    isDarkArena
                      ? "bg-white/5 border-white/10 text-slate-300"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  <Trophy className="w-3 h-3 shrink-0 text-slate-400" />
                  <span className="truncate">{secondTag}</span>
                </span>

                <span
                  className={`hidden xs:inline-flex sm:inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] sm:text-[11px] font-semibold border ${
                    team.recruitingOpen
                      ? isDarkArena
                        ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                        : "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : isDarkArena
                      ? "bg-white/5 border-white/10 text-slate-300"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  <Users className="w-3 h-3 shrink-0" />
                  <span>{thirdTag}</span>
                </span>
              </div>

              <Link
                to={`/teams/${team.id}`}
                className={`min-h-[34px] px-3 py-1 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  isDarkArena
                    ? "bg-[#FF6B00]/12 border-[#FF6B00]/50 text-[#FF8A33] hover:bg-[#FF6B00] hover:text-white"
                    : "bg-orange-50/70 border-[#FF6B00]/55 text-[#EA580C] hover:bg-[#FF6B00] hover:text-white hover:border-[#FF6B00]"
                }`}
              >
                <span>{isHi ? "टीम देखें" : "View Team"}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-5">
      {/* HERO BANNER */}
      <section className="relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] min-h-[186px] sm:min-h-[228px] flex items-center shadow-lg">
        <img
          src={teamsSquadHero}
          alt={
            isHi
              ? "MaidanLive किट में खिलाड़ियों की टीम"
              : "Athletes wearing MaidanLive team kits"
          }
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right sm:object-[80%_18%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(11,16,32,0.97) 0%, rgba(11,16,32,0.90) 36%, rgba(11,16,32,0.48) 58%, rgba(11,16,32,0.08) 100%)",
          }}
        />
        <div className="relative z-10 w-full p-4 sm:p-7 max-w-xl space-y-2 sm:space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
            <Users className="w-3.5 h-3.5" />
            <span>{t("teams.badge", "Squads & Clubs")}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.06]">
            {t("teams.title", "Teams")}
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-[260px] sm:max-w-sm">
            {t(
              "teams.subtitle",
              "Registered squads and clubs competing across MaidanLive broadcasts.",
            )}
          </p>

          {/* 3 Real-Data Glassmorphic Stat Tiles */}
          <div className="grid grid-cols-3 gap-2 pt-1.5 max-w-[340px] sm:max-w-[390px]">
            <div className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-[#FF8A33] shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <p className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-white leading-tight truncate">
                  {formatCompactCount(allTeams.length)}
                </p>
                <p className="text-[10px] text-slate-300 truncate leading-tight">
                  {isHi ? "टीमें" : "Teams"}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-[#FF8A33] shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <p className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-white leading-tight truncate">
                  {formatCompactCount(tournamentsCount)}
                </p>
                <p className="text-[10px] text-slate-300 truncate leading-tight">
                  {isHi ? "टूर्नामेंट" : "Tournaments"}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 flex items-center gap-2 min-w-0">
              <PlayCircle className="w-4 h-4 text-[#FF8A33] shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <p className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-white leading-tight truncate">
                  {formatCompactCount(liveMatchesCount)}
                </p>
                <p className="text-[10px] text-slate-300 truncate leading-tight">
                  {isHi ? "लाइव मैच" : "Live Matches"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEARCH BAR + FILTER BUTTON */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isHi
                ? "नाम, शहर या खेल से टीम खोजें..."
                : "Search teams by name, city or sport..."
            }
            aria-label={
              isHi
                ? "नाम, शहर या खेल से टीम खोजें"
                : "Search teams by name, city or sport"
            }
            className={`w-full min-h-[44px] pl-10 pr-9 rounded-full border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
              isDarkArena
                ? "bg-[#111827] border-white/10 text-white placeholder:text-slate-400"
                : "bg-[#F3F5F8] border-slate-200/80 text-slate-900 placeholder:text-slate-400"
            }`}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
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
          className={`relative min-h-[44px] px-3.5 sm:px-4 rounded-full border text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition-all active:scale-95 ${
            activeModalFilterCount > 0
              ? isDarkArena
                ? "bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8A33]"
                : "bg-orange-50 border-[#FF6B00] text-[#EA580C]"
              : isDarkArena
              ? "bg-[#111827] border-white/10 text-slate-200 hover:border-white/25"
              : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 shadow-xs"
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>{isHi ? "फ़िल्टर" : "Filter"}</span>
          {activeModalFilterCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold font-mono inline-flex items-center justify-center leading-none">
              {activeModalFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* SPORT ICON TILE ROW: always full readable width with smooth horizontal scroll & auto-scroll on click */}
      <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-0.5 scroll-smooth touch-pan-x">
        <button
          type="button"
          onClick={(e) => {
            setSportFilter("");
            scrollTabIntoSmartView(e.currentTarget);
          }}
          className={`min-w-[82px] sm:min-w-[96px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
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
            {isHi ? "सभी" : "All Sports"}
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
              className={`min-w-[78px] sm:min-w-[92px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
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
                className={`min-w-[78px] sm:min-w-[92px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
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
          className={`min-w-[78px] sm:min-w-[92px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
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

      {/* 4-TAB UNDERLINE SWITCHER */}
      <nav
        aria-label={isHi ? "टीम श्रेणियां" : "Team views"}
        className={`flex items-center justify-between border-b overflow-x-auto no-scrollbar scroll-smooth touch-pan-x ${
          isDarkArena ? "border-white/10" : "border-slate-200"
        }`}
      >
        {(
          [
            {
              id: "all",
              label: `${t("teams.allTeams", "All Teams")} (${filteredTeams.length})`,
              icon: null,
            },
            {
              id: "verified",
              label: isHi ? "सत्यापित" : "Verified",
              icon: ShieldCheck,
            },
            {
              id: "my-teams",
              label: isHi ? "मेरी टीमें" : "My Teams",
              icon: Users,
            },
            {
              id: "following",
              label: isHi ? "फ़ॉलोइंग" : "Following",
              icon: Bookmark,
            },
          ] as Array<{
            id: TeamsTab;
            label: string;
            icon: typeof ShieldCheck | null;
          }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={(e) => {
                switchTab(tab.id);
                scrollTabIntoSmartView(e.currentTarget);
              }}
              className={`relative flex-1 min-w-fit min-h-[44px] px-2.5 sm:px-4 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors ${
                isActive
                  ? isDarkArena
                    ? "text-white"
                    : "text-slate-900"
                  : isDarkArena
                  ? "text-slate-400 hover:text-slate-200"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span className="tabular-nums">{tab.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-1 sm:inset-x-3 h-[3px] rounded-t-full bg-[#FF6B00]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Active filter chips */}
      {activeModalFilterCount > 0 && activeTab !== "my-teams" && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {cityFilter && (
            <button
              type="button"
              onClick={() => setCityFilter("")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold ${
                isDarkArena
                  ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33]"
                  : "bg-orange-50 border-orange-200 text-[#EA580C]"
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>{cityFilter}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {availabilityFilter && (
            <button
              type="button"
              onClick={() => setAvailabilityFilter("")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold ${
                isDarkArena
                  ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33]"
                  : "bg-orange-50 border-orange-200 text-[#EA580C]"
              }`}
            >
              <span>
                {availabilityFilter === "trials"
                  ? isHi
                    ? "ट्रायल्स खुले"
                    : "Open for Trials"
                  : availabilityFilter === "open-slots"
                  ? isHi
                    ? "स्लॉट खाली"
                    : "Slots Open"
                  : isHi
                  ? "टीम पूरी"
                  : "Squad Full"}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}
          {lineupOnly && (
            <button
              type="button"
              onClick={() => setLineupOnly(false)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold ${
                isDarkArena
                  ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33]"
                  : "bg-orange-50 border-orange-200 text-[#EA580C]"
              }`}
            >
              <span>{isHi ? "लाइनअप प्रकाशित" : "Lineup Published"}</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setMutationError(null)}
      />
      {(allTeamsQuery.isError || myTeamsQuery.isError) &&
        (allTeams.length > 0 || myTeams.length > 0) && (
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
                ? "ताज़ा टीम डेटा लोड नहीं हुआ — पुराना डेटा दिख रहा है।"
                : "Could not refresh teams — showing cached list."}
            </span>
            <button
              type="button"
              onClick={() => {
                setMutationError(null);
                if (allTeamsQuery.isError) void allTeamsQuery.refetch();
                if (myTeamsQuery.isError) void myTeamsQuery.refetch();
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

      {/* MY TEAMS TAB */}
      {activeTab === "my-teams" ? (
        !customerUser ? (
          <div
            className={`rounded-2xl border p-6 sm:p-8 text-center space-y-4 ${surfaceCard}`}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h2 className="font-display text-lg font-extrabold">
                {isHi ? "अपनी टीमें देखें" : "View Your Teams"}
              </h2>
              <p
                className={`text-xs sm:text-sm ${
                  isDarkArena ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {isHi
                  ? "अपनी बनाई हुई टीमें और स्क्वाड देखने के लिए साइन इन करें।"
                  : "Sign in to manage squads you created or joined on MaidanLive."}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/login?next=%2Fteams%3Ftab%3Dmy-teams"
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors"
              >
                {isHi ? "साइन इन करें" : "Sign In"}
              </Link>
              <Link
                to="/register?next=%2Fteams%3Ftab%3Dmy-teams"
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
        ) : myTeamsLoading ? (
          <CardGridSkeleton count={3} />
        ) : myTeams.length === 0 ? (
          <EmptyState
            variant="teams"
            icon={<Shield className="w-6 h-6" />}
            title={isHi ? "अभी तक कोई टीम नहीं" : "No teams yet"}
            description={
              isHi
                ? "अपनी टीम बनाने के लिए नेविगेशन बार में + बटन दबाएं या टीम आमंत्रण स्वीकार करें।"
                : "Tap + in the navigation bar to create your own squad, or accept a team invite once your Player ID is complete."
            }
          />
        ) : (
          <div className="space-y-4">
            {/* Premium My Teams Summary Strip */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${
                isDarkArena
                  ? "bg-gradient-to-r from-[#0F172A] via-[#111827] to-[#1E1B4B]/50 border-white/10"
                  : "bg-gradient-to-r from-slate-950 via-[#0F172A] to-slate-900 border-slate-800 text-white"
              }`}
            >
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#FF6B00]">
                  {isHi ? "टीम कमांड सेंटर" : "Team Command Center"}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-black text-white">
                  {isHi ? "आपकी टीमें" : "My Teams"} ({myTeams.length})
                </h2>
                <p className="text-xs text-slate-300">
                  {isHi
                    ? "स्क्वाड, प्लेइंग इलेवन, जर्सी और शेयर कार्ड मैनेज करने के लिए टीम चुनें।"
                    : "Manage squads, starting lineups, player photos, jerseys & share cards."}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-white/8 border border-white/10 text-center min-w-[76px]">
                  <p className="font-display text-lg font-black text-white tabular-nums">
                    {myTeams.length}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                    {isHi ? "टीमें" : "Teams"}
                  </p>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-white/8 border border-white/10 text-center min-w-[76px]">
                  <p className="font-display text-lg font-black text-emerald-300 tabular-nums">
                    {myTeams.filter((t) => Boolean(t.hasStartingLineup)).length}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                    {isHi ? "लाइनअप रेडी" : "Lineup Ready"}
                  </p>
                </div>
              </div>
            </div>

            {/* Premium Team Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myTeams.map((team) => {
                const maxSquad =
                  team.maxSquadSize ??
                  getSportSquadLimits(team.sportType).maxSquadSize;
                const currentSquad = Math.max(
                  team.playerCount ?? 0,
                  team.memberCount ?? 0,
                );
                const fillPct =
                  maxSquad > 0
                    ? Math.min(100, Math.round((currentSquad / maxSquad) * 100))
                    : 0;
                const isCaptain = team.myRoleInTeam === "CAPTAIN";
                const isLeadRole = [
                  "CAPTAIN",
                  "VICE_CAPTAIN",
                  "MANAGER",
                  "COACH",
                ].includes(String(team.myRoleInTeam || ""));

                return (
                  <Link
                    key={team.id}
                    to={`/teams/${team.id}`}
                    className={`group relative overflow-hidden rounded-3xl border flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${
                      isDarkArena
                        ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/55 shadow-xl shadow-black/35"
                        : "bg-white border-slate-200/90 hover:border-[#FF6B00]/50 shadow-sm hover:shadow-xl"
                    }`}
                  >
                    {/* Top Gradient Accent Banner */}
                    <div className="relative h-20 bg-gradient-to-br from-slate-950 via-[#0F172A] to-slate-900 px-4 pt-3.5 overflow-hidden">
                      <div className="pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full bg-[#FF6B00]/25 blur-2xl" />
                      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-[#FF6B00]/60 via-amber-400/30 to-transparent" />
                      <div className="relative flex items-start justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/12 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-orange-200">
                          {team.sportType}
                          {team.shortName ? ` · ${team.shortName}` : ""}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0 border ${
                            isCaptain
                              ? "bg-amber-400/20 border-amber-300/45 text-amber-200"
                              : isLeadRole
                                ? "bg-sky-400/20 border-sky-300/40 text-sky-200"
                                : "bg-emerald-400/20 border-emerald-300/40 text-emerald-200"
                          }`}
                        >
                          {String(team.myRoleInTeam || "PLAYER").replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="px-4 pb-4 -mt-8 relative flex flex-col gap-3.5 flex-1">
                      <div className="flex items-end gap-3.5">
                        <div
                          className={`shrink-0 rounded-2xl p-0.5 ring-2 shadow-md ${
                            isDarkArena
                              ? "bg-[#111827] ring-[#FF6B00]/50"
                              : "bg-white ring-white"
                          }`}
                        >
                          <TeamAvatar
                            name={team.name}
                            logoUrl={team.logoUrl}
                            size="lg"
                            variant="team"
                            fallbackMode="placeholder"
                          />
                        </div>
                        <div className="min-w-0 flex-1 pb-0.5">
                          <h3
                            className={`font-display text-lg font-black truncate group-hover:text-[#FF6B00] transition-colors ${
                              isDarkArena ? "text-white" : "text-slate-900"
                            }`}
                          >
                            {team.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs mt-0.5">
                            {team.city && (
                              <span
                                className={`inline-flex items-center gap-1 truncate ${
                                  isDarkArena ? "text-slate-400" : "text-slate-500"
                                }`}
                              >
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>{team.city}</span>
                              </span>
                            )}
                            {team.tournamentName && (
                              <span className="inline-flex items-center gap-1 text-[#FF6B00] font-semibold truncate">
                                <Trophy className="w-3 h-3 shrink-0" />
                                <span>{team.tournamentName}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Status Chips Row */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                            team.hasStartingLineup
                              ? isDarkArena
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : isDarkArena
                                ? "bg-white/6 text-slate-300 border border-white/10"
                                : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          <span>
                            {team.hasStartingLineup
                              ? `${team.lineupLabel || "Lineup"} · ${team.lineupCount || 0}`
                              : isHi
                                ? "लाइनअप पेंडिंग"
                                : "Lineup pending"}
                          </span>
                        </span>
                        {team.recruitingOpen && (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              isDarkArena
                                ? "bg-[#FF6B00]/15 text-orange-300 border border-[#FF6B00]/30"
                                : "bg-orange-50 text-[#EA580C] border border-orange-200"
                            }`}
                          >
                            {isHi ? "ट्रायल ओपन" : "Trials Open"}
                          </span>
                        )}
                      </div>

                      {/* Squad Capacity Bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span
                            className={
                              isDarkArena ? "text-slate-400" : "text-slate-500"
                            }
                          >
                            {isHi ? "स्क्वाड क्षमता" : "Squad Capacity"}
                          </span>
                          <span
                            className={`tabular-nums font-bold ${
                              currentSquad >= maxSquad
                                ? "text-red-500"
                                : isDarkArena
                                  ? "text-white"
                                  : "text-slate-900"
                            }`}
                          >
                            {currentSquad}/{maxSquad}
                          </span>
                        </div>
                        <div
                          className={`h-1.5 w-full rounded-full overflow-hidden ${
                            isDarkArena ? "bg-white/10" : "bg-slate-100"
                          }`}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              currentSquad >= maxSquad
                                ? "bg-red-500"
                                : fillPct >= 80
                                  ? "bg-amber-500"
                                  : "bg-gradient-to-r from-[#FF6B00] to-emerald-500"
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Footer Row */}
                      <div
                        className={`flex items-center justify-between pt-3 mt-auto border-t ${
                          isDarkArena ? "border-white/10" : "border-slate-100"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex -space-x-2 overflow-hidden">
                            {team.membersPreview.slice(0, 4).map((m) => (
                              <div
                                key={m.userId}
                                title={m.name}
                                className={`relative w-7 h-7 rounded-full ring-2 overflow-hidden shrink-0 ${
                                  isDarkArena ? "ring-[#111827]" : "ring-white"
                                }`}
                              >
                                <AppImage
                                  src={m.avatarUrl}
                                  name={m.name || "P"}
                                  alt={m.name}
                                  variant="avatar"
                                  maxWidth={64}
                                  showSkeleton={false}
                                  className="w-full h-full rounded-full text-[10px] font-bold"
                                  fallbackClassName="bg-[#111827] text-white"
                                />
                              </div>
                            ))}
                          </div>
                          {typeof team.followersCount === "number" && (
                            <span
                              className={`text-[11px] font-semibold tabular-nums truncate ${
                                isDarkArena ? "text-slate-400" : "text-slate-500"
                              }`}
                            >
                              {formatCompactCount(team.followersCount)}{" "}
                              {isHi ? "फ़ॉलोअर" : "fans"}
                            </span>
                          )}
                        </div>
                        <span className="px-3 py-1.5 rounded-full bg-[#FF6B00] group-hover:bg-[#EA580C] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors shrink-0">
                          <span>
                            {isLeadRole
                              ? isHi
                                ? "मैनेज करें"
                                : "Manage"
                              : isHi
                                ? "देखें"
                                : "Open"}
                          </span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )
      ) : activeTab === "following" && !customerUser ? (
        <div
          className={`rounded-2xl border p-6 sm:p-8 text-center space-y-4 ${surfaceCard}`}
        >
          <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h2 className="font-display text-lg font-extrabold">
              {isHi ? "फ़ॉलो की गई टीमें" : "Followed Teams"}
            </h2>
            <p
              className={`text-xs sm:text-sm ${
                isDarkArena ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {isHi
                ? "अपनी पसंदीदा टीमों को बुकमार्क व फ़ॉलो करने के लिए साइन इन करें।"
                : "Sign in to bookmark and follow squads for live match updates."}
            </p>
          </div>
          <Link
            to="/login?next=%2Fteams%3Ftab%3Dfollowing"
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors"
          >
            {isHi ? "साइन इन करें" : "Sign In"}
          </Link>
        </div>
      ) : loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && allTeams.length === 0 ? (
        <OfflineState onRetry={loadTeams} />
      ) : error && allTeams.length === 0 ? (
        <ErrorState message={error} onRetry={loadTeams} />
      ) : displayedTeams.length === 0 ? (
        <EmptyState
          variant="teams"
          icon={<Users className="w-6 h-6" />}
          title={
            activeTab === "following"
              ? isHi
                ? "अभी कोई फ़ॉलो की गई टीम नहीं"
                : "No followed teams yet"
              : activeTab === "verified"
              ? isHi
                ? "कोई सत्यापित टीम नहीं मिली"
                : "No verified teams found"
              : isHi
              ? "कोई टीम नहीं मिली"
              : "No teams found"
          }
          description={
            activeTab === "following"
              ? isHi
                ? "किसी भी टीम पर बुकमार्क आइकन दबाकर उसे यहां सेव करें।"
                : "Tap the bookmark icon on any team card to pin it here."
              : isHi
              ? "अपना खोज शब्द या फ़िल्टर बदलकर देखें।"
              : "Try clearing your search or filter to view registered squads."
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {displayedTeams.map((team, idx) => renderTeamCard(team, idx))}
        </div>
      )}

      {/* FILTER MODAL (Light-safe explicit colors, zero stray dark:* conflicts) */}
      <Modal
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title={isHi ? "टीम फ़िल्टर करें" : "Filter Teams"}
        subtitle={
          isHi
            ? "शहर, उपलब्धता और लाइनअप के आधार पर टीमें खोजें"
            : "Narrow squads by city, availability, and published lineup"
        }
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          {/* City */}
          <div className="space-y-1.5">
            <label
              htmlFor="teams-city-filter"
              className={`block text-[11px] font-bold uppercase tracking-wider ${
                isDarkArena ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {isHi ? "शहर" : "City"}
            </label>
            <select
              id="teams-city-filter"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-medium border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${
                isDarkArena
                  ? "bg-[#0B111D] border-white/15 text-white"
                  : "bg-white border-slate-200 text-slate-800"
              }`}
            >
              <option value="">{isHi ? "सभी शहर" : "All Cities"}</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Squad Availability */}
          <div className="space-y-2">
            <p
              className={`text-[11px] font-bold uppercase tracking-wider ${
                isDarkArena ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {isHi ? "स्क्वाड उपलब्धता" : "Squad Availability"}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  { value: "", label: isHi ? "सभी टीमें" : "All Squads" },
                  {
                    value: "trials",
                    label: isHi ? "ट्रायल्स के लिए खुली" : "Open for Trials",
                  },
                  {
                    value: "open-slots",
                    label: isHi ? "स्लॉट खाली हैं" : "Slots Available",
                  },
                  { value: "full", label: isHi ? "स्क्वाड पूरा" : "Squad Full" },
                ] as Array<{ value: AvailabilityFilter; label: string }>
              ).map((opt) => {
                const selected = availabilityFilter === opt.value;
                return (
                  <button
                    key={opt.value || "all"}
                    type="button"
                    onClick={() => setAvailabilityFilter(opt.value)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold flex items-center justify-between transition-all active:scale-[0.99] ${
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

          {/* Starting Lineup */}
          <button
            type="button"
            aria-pressed={lineupOnly}
            onClick={() => setLineupOnly((v) => !v)}
            className={`w-full min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold flex items-center justify-between transition-all active:scale-[0.99] ${
              lineupOnly
                ? isDarkArena
                  ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF9B52] font-bold shadow-xs"
                  : "bg-orange-50 border-[#FF6B00] text-[#EA580C] font-bold shadow-xs"
                : isDarkArena
                ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <span>
              {isHi ? "केवल प्रकाशित लाइनअप" : "Published Lineup Only"}
            </span>
            {lineupOnly && (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#FF6B00]" />
            )}
          </button>

          <div
            className={`flex items-center justify-between gap-2.5 pt-3 border-t ${
              isDarkArena ? "border-white/10" : "border-slate-200"
            }`}
          >
            <button
              type="button"
              onClick={resetModalFilters}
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
                ? `परिणाम देखें (${filteredTeams.length})`
                : `Show ${filteredTeams.length} Teams`}
            </button>
          </div>
        </div>
      </Modal>

      {/* CREATE TEAM MODAL */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={isHi ? "नई टीम बनाएं" : "Create New Team"}
        subtitle={
          isHi
            ? "अपना स्क्वाड बनाएं, सत्यापित खिलाड़ियों को जोड़ें और टूर्नामेंट में पंजीकरण करें।"
            : "Build your squad, invite verified players, and register for tournaments."
        }
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateTeamSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label
                className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {isHi ? "टीम का नाम *" : "Team Name *"}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={createDraft.name}
                onChange={(e) =>
                  setCreateDraft((d) => ({ ...d, name: e.target.value }))
                }
                placeholder={
                  isHi ? "उदा. रामपुर स्ट्राइकर्स" : "e.g. Rampur Strikers"
                }
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                  isDarkArena
                    ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                }`}
              />
            </div>
            <div>
              <label
                className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {isHi ? "खेल *" : "Sport *"}
              </label>
              <select
                value={createDraft.sportType}
                onChange={(e) =>
                  setCreateDraft((d) => ({ ...d, sportType: e.target.value }))
                }
                className={`w-full min-h-[44px] px-3 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${
                  isDarkArena
                    ? "bg-[#0B111D] border-white/15 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-900"
                }`}
              >
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {isHi ? "शॉर्ट कोड (वैकल्पिक)" : "Short Code (Optional)"}
              </label>
              <input
                type="text"
                maxLength={8}
                value={createDraft.shortName}
                onChange={(e) =>
                  setCreateDraft((d) => ({
                    ...d,
                    shortName: e.target.value.toUpperCase(),
                  }))
                }
                placeholder={isHi ? "उदा. RPS" : "e.g. RPS"}
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono uppercase border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                  isDarkArena
                    ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                }`}
              />
            </div>
            <div>
              <label
                className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {isHi ? "शहर / गांव" : "City / Village"}
              </label>
              <input
                type="text"
                maxLength={100}
                value={createDraft.city}
                onChange={(e) =>
                  setCreateDraft((d) => ({ ...d, city: e.target.value }))
                }
                placeholder={isHi ? "उदा. मेरठ" : "e.g. Meerut"}
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                  isDarkArena
                    ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                }`}
              />
            </div>
            <div>
              <label
                className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {isHi ? "कप्तान का नाम" : "Captain Name"}
              </label>
              <input
                type="text"
                maxLength={120}
                value={createDraft.captainName}
                onChange={(e) =>
                  setCreateDraft((d) => ({ ...d, captainName: e.target.value }))
                }
                placeholder={isHi ? "कप्तान का पूरा नाम" : "Captain full name"}
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                  isDarkArena
                    ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <label
                className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {isHi ? "टीम परिचय (वैकल्पिक)" : "Team Bio (Optional)"}
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={createDraft.bio}
                onChange={(e) =>
                  setCreateDraft((d) => ({ ...d, bio: e.target.value }))
                }
                placeholder={
                  isHi
                    ? "अपनी टीम, होम ग्राउंड या खेलने की शैली के बारे में बताएं..."
                    : "Tell players about your squad, home ground, or playing style..."
                }
                className={`w-full px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
                  isDarkArena
                    ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"
                }`}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-bold transition-all active:scale-[.97] ${
                isDarkArena
                  ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {isHi ? "रद्द करें" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={creatingTeam || createDraft.name.trim().length < 2}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-lg shadow-orange-600/20 disabled:opacity-60 transition-all active:scale-[.97]"
            >
              {creatingTeam
                ? isHi
                  ? "बन रही है..."
                  : "Creating..."
                : isHi
                ? "टीम बनाएं"
                : "Create Team"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
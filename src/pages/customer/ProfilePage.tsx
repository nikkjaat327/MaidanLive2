import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArrowRight,
  Ban,
  Building2,
  Check,
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  Languages,
  LogOut,
  Moon,
  Pencil,
  RefreshCw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";
import { extractApiError } from "../../services/api/httpClient.ts";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { DetailPageSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { AppImage } from "../../components/common/AppImage.tsx";
import { TeamAvatar } from "../../components/common/TeamAvatar.tsx";
import {
  communityService,
  type FollowRequestItem,
  type FollowUserItem,
} from "../../services/community/communityService.ts";
import { MediaLightboxModal } from "../../components/community/MediaLightboxModal.tsx";
import { EditAccountProfileModal } from "../../components/profile/EditAccountProfileModal.tsx";
import { CACHE_POLICIES, queryKeys } from "../../cache/queryKeys.ts";
import { platformOpsService } from "../../services/platformOps/platformOpsService.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import { useMyPlayerSummaryQuery } from "../../hooks/queries/usePlayersQueries.ts";
import { useMyAcademySummaryQuery } from "../../hooks/queries/useEngagementQueries.ts";
import { useMyTeamsQuery } from "../../hooks/queries/useTeamsQueries.ts";
import {
  useBlockedUsersQuery,
  useFollowRequestsQuery,
} from "../../hooks/queries/useUserQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { shareNativeOrWeb } from "../../services/native/fileAndShareService.ts";
import { buildUserProfileUrl } from "../../utils/shareUrl.ts";
import { AppPermissionsPanel } from "../../components/common/AppPermissionsPanel.tsx";
import { useSpoilerFreeMode } from "../../utils/viewerPreferences.ts";

export function ProfilePage() {
  const { customerUser, customerLoading, refreshCustomer, logoutCustomer } =
    useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { isDarkArena, setTheme } = useCustomerTheme();
  const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();
  const isHi = language === "hi";
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [teamActionBusyId, setTeamActionBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const academySummaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
  const myTournamentAppsQuery = useQuery({
    queryKey: ["userPrivate", "tournamentApplications", customerScope] as const,
    queryFn: () => platformOpsService.listMyTournamentApplications(),
    enabled: Boolean(customerUser),
    staleTime: CACHE_POLICIES.tournaments.staleTime,
    gcTime: CACHE_POLICIES.tournaments.gcTime,
  });
  const followRequestsQuery = useFollowRequestsQuery(Boolean(customerUser));
  const blockedUsersQuery = useBlockedUsersQuery(Boolean(customerUser));

  const playerSummary = playerSummaryQuery.data ?? null;
  const academySummary = academySummaryQuery.data
    ? {
        ownedCount: academySummaryQuery.data.ownedCount,
        unreadEnquiries: academySummaryQuery.data.unreadEnquiries,
      }
    : null;
  const hasCreatedTournament = (myTournamentAppsQuery.data || []).length > 0;
  const hasCreatedTeam = (myTeamsQuery.data?.teams || []).some((t) =>
    Boolean(t.isCreator || t.joinedVia === "CREATOR"),
  );
  const hasCreatedAcademy = (academySummary?.ownedCount || 0) > 0;
  const followRequests: FollowRequestItem[] = followRequestsQuery.data || [];
  const blockedUsers: FollowUserItem[] = blockedUsersQuery.data || [];
  const archivedTeams = (myTeamsQuery.data?.archivedTeams || []).filter(
    (t) =>
      t.myPermissions?.editTeam ||
      ["CAPTAIN", "MANAGER", "COACH"].includes(String(t.myRoleInTeam || "")),
  );
  const deletedTeams = (myTeamsQuery.data?.deletedTeams || []).filter(
    (t) =>
      t.myPermissions?.editTeam ||
      ["CAPTAIN", "MANAGER", "COACH"].includes(String(t.myRoleInTeam || "")),
  );

  useScrollRestoration("profile", { ready: !customerLoading });

  useEffect(() => {
    if (searchParams.get("edit") === "1" && customerUser) {
      setEditModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("edit");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, customerUser]);

  if (customerLoading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (!customerUser) {
    return <Navigate to="/login" replace />;
  }

  async function handleShareMyProfile() {
    if (!customerUser) return;
    const url = buildUserProfileUrl(customerUser.username, customerUser.id);
    const outcome = await shareNativeOrWeb({
      title: `${customerUser.name} on MaidanLive`,
      text: `Check out ${customerUser.name}'s sports profile on MaidanLive`,
      url,
    });
    if (outcome === "copied") {
      setSuccess("Profile link copied to clipboard.");
    }
  }

  async function handleRespondFollowReq(
    followerUserId: string,
    action: "ACCEPT" | "REJECT",
  ) {
    try {
      await communityService.respondFollowRequest(followerUserId, action);
      queryClient.setQueryData<FollowRequestItem[]>(
        queryKeys.followRequests(customerScope),
        (prev) =>
          prev ? prev.filter((r) => r.userId !== followerUserId) : prev,
      );
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      refreshCustomer();
    } catch (err) {
      setError(extractApiError(err, "Unable to update follow request."));
    }
  }

  async function handleUnblock(userId: string) {
    try {
      await communityService.toggleBlockUser(userId);
      queryClient.setQueryData<FollowUserItem[]>(
        queryKeys.blockedUsers(customerScope),
        (prev) => (prev ? prev.filter((u) => u.id !== userId) : prev),
      );
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    } catch (err) {
      setError(extractApiError(err, "Unable to unblock user."));
    }
  }

  async function handleUnarchiveTeam(teamId: string, teamName: string) {
    try {
      setTeamActionBusyId(teamId);
      setError(null);
      await communityService.unarchiveTeam(teamId);
      setSuccess(`${teamName} unarchived and restored to active teams.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.myTeams(customerScope),
      });
      void queryClient.invalidateQueries({ queryKey: ["teamsList"] });
      void queryClient.invalidateQueries({ queryKey: ["teamDetail"] });
    } catch (err) {
      setError(extractApiError(err, "Unable to unarchive team."));
    } finally {
      setTeamActionBusyId(null);
    }
  }

  async function handleRestoreDeletedTeam(teamId: string, teamName: string) {
    try {
      setTeamActionBusyId(teamId);
      setError(null);
      await communityService.restoreTeam(teamId);
      setSuccess(`${teamName} restored successfully.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.myTeams(customerScope),
      });
      void queryClient.invalidateQueries({ queryKey: ["teamsList"] });
      void queryClient.invalidateQueries({ queryKey: ["teamDetail"] });
    } catch (err) {
      setError(extractApiError(err, "Unable to restore team."));
    } finally {
      setTeamActionBusyId(null);
    }
  }

  const publicProfileLink = customerUser.username
    ? `/u/${encodeURIComponent(customerUser.username)}`
    : `/users/${customerUser.id}`;

  const surface = isDarkArena
    ? "bg-[#121927] border-white/10 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";
  const muted = isDarkArena ? "text-slate-400" : "text-slate-500";
  const subtleCard = isDarkArena
    ? "bg-[#0E1320] border-white/10"
    : "bg-slate-50 border-slate-200";

  return (
    <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Profile Header */}
      <div
        className={`relative overflow-hidden rounded-2xl border shadow-sm ${
          isDarkArena
            ? "border-white/10 bg-gradient-to-br from-[#121927] via-[#0E1320] to-[#0B101B]"
            : "border-slate-200/80 bg-gradient-to-br from-white via-white to-orange-50/70"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-[#FF6B00]/20 blur-3xl"
        />

        <div className="relative p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {customerUser.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setAvatarLightboxOpen(true)}
                  aria-label="View profile photo"
                  title="View profile photo"
                  className="group relative w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-2xl overflow-hidden border-2 border-white/80 shadow-md shrink-0 hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition"
                >
                  <AppImage
                    src={customerUser.avatarUrl}
                    name={customerUser.name}
                    alt={customerUser.name}
                    variant="avatar"
                    maxWidth={160}
                    showSkeleton={false}
                    className="w-full h-full rounded-2xl font-bold text-lg"
                    fallbackClassName="bg-slate-900 text-white"
                  />
                </button>
              ) : (
                <AppImage
                  src={null}
                  name={customerUser.name}
                  alt={customerUser.name}
                  variant="avatar"
                  showSkeleton={false}
                  className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-2xl border-2 border-white/80 shadow-md shrink-0 font-bold text-lg"
                  fallbackClassName="bg-slate-900 text-white"
                />
              )}

              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                  {customerUser.name}
                </h1>
                <p className={`text-xs sm:text-sm mt-0.5 truncate ${muted}`}>
                  {customerUser.username ? `@${customerUser.username} · ` : ""}
                  {customerUser.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                aria-label="Edit profile"
                title="Edit profile"
                className={`w-10 h-10 inline-flex items-center justify-center rounded-xl border shadow-sm transition-all active:scale-[.95] ${
                  isDarkArena
                    ? "text-slate-200 bg-white/5 border-white/10 hover:bg-white/10"
                    : "text-slate-700 bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleShareMyProfile}
                aria-label="Share profile"
                title="Share profile"
                className={`w-10 h-10 inline-flex items-center justify-center rounded-xl border shadow-sm transition-all active:scale-[.95] ${
                  isDarkArena
                    ? "text-[#FF8A33] bg-[#FF6B00]/10 border-[#FF6B00]/25 hover:bg-[#FF6B00]/20"
                    : "text-[#EA580C] bg-white border-orange-200 hover:bg-orange-50"
                }`}
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={publicProfileLink}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold border rounded-xl shadow-sm transition-all active:scale-[.97] ${
                isDarkArena
                  ? "text-[#FF8A33] bg-[#FF6B00]/15 border-[#FF6B00]/35 hover:bg-[#FF6B00]/25"
                  : "text-[#EA580C] bg-orange-50 border-orange-200 hover:bg-orange-100"
              }`}
            >
              <span>My Profile</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError(null)}
      />
      <FeedbackBanner
        type="success"
        message={success}
        onDismiss={() => setSuccess(null)}
      />

      {/* Pending Follow Requests */}
      {followRequests.length > 0 && (
        <div
          className={`rounded-2xl p-4 sm:p-5 shadow-sm space-y-3 border ${surface}`}
        >
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4" />
            </span>
            <h2 className="font-display font-bold text-sm sm:text-base">
              Pending Follow Requests
              <span className="ml-1.5 text-xs font-semibold text-[#EA580C]">
                ({followRequests.length})
              </span>
            </h2>
          </div>
          <div className="space-y-2">
            {followRequests.map((req) => (
              <div
                key={req.userId}
                className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border ${subtleCard}`}
              >
                <Link
                  to={
                    req.username
                      ? `/u/${encodeURIComponent(req.username)}`
                      : `/users/${req.userId}`
                  }
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <AppImage
                    src={req.avatarUrl}
                    name={req.name}
                    alt={req.name}
                    variant="avatar"
                    maxWidth={96}
                    showSkeleton={false}
                    className="w-9 h-9 rounded-lg shrink-0 text-xs font-bold"
                    fallbackClassName="bg-slate-900 text-white"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{req.name}</p>
                    {req.username && (
                      <p className={`text-[11px] font-mono truncate ${muted}`}>
                        @{req.username}
                      </p>
                    )}
                  </div>
                </Link>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRespondFollowReq(req.userId, "ACCEPT")}
                    className="min-h-[36px] px-3 rounded-lg bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1 shadow-md shadow-orange-600/20 transition-all active:scale-[.97]"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespondFollowReq(req.userId, "REJECT")}
                    className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold transition-all active:scale-[.97] ${
                      isDarkArena
                        ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Core Hub Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Tournament Applications */}
        <div
          className={`group rounded-2xl p-4 flex flex-col justify-between gap-3.5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 border ${surface}`}
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-100 to-orange-50 border border-orange-200/80 text-[#EA580C] flex items-center justify-center shrink-0 shadow-sm">
              <Trophy className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight">
                Tournament Applications
              </p>
              <p className={`text-xs leading-relaxed mt-0.5 ${muted}`}>
                {hasCreatedTournament
                  ? `Verification & refund updates (${myTournamentAppsQuery.data?.length} submitted).`
                  : "Track your applications, verification & refund updates."}
              </p>
            </div>
          </div>
          <Link
            to="/tournaments?tab=my-applications"
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl shadow-sm transition-all active:scale-[.97] text-xs font-bold whitespace-nowrap ${
              isDarkArena
                ? "bg-white/10 text-white hover:bg-white/15"
                : "bg-slate-900 text-white hover:bg-slate-800"
            }`}
          >
            <span>Applications</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* My Teams */}
        <div
          className={`group rounded-2xl p-4 flex flex-col justify-between gap-3.5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 border ${surface}`}
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0 shadow-sm">
              <Users className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight">
                My Teams &amp; Squad Invites
              </p>
              <p className={`text-xs leading-relaxed mt-0.5 ${muted}`}>
                {hasCreatedTeam
                  ? `View teams you joined or manage ${
                      myTeamsQuery.data?.teams?.length || 1
                    } squad(s).`
                  : "View teams you joined or manage team invitations."}
              </p>
            </div>
          </div>
          <Link
            to="/teams?tab=my-teams"
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl shadow-lg shadow-orange-600/20 transition-all active:scale-[.97] bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold whitespace-nowrap"
          >
            <span>My Teams</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Verified Player ID */}
        <div
          className={`group rounded-2xl p-4 flex flex-col justify-between gap-3.5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 border ${surface}`}
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0 shadow-sm">
              {playerSummary?.isApproved ? (
                <ShieldCheck className="w-[18px] h-[18px]" />
              ) : (
                <UserCheck className="w-[18px] h-[18px]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight">
                {playerSummary?.isApproved
                  ? "Verified Player ID Active"
                  : "Register as a Player"}
              </p>
              <p className={`text-xs leading-relaxed mt-0.5 ${muted}`}>
                {playerSummary?.isApproved && playerSummary.uniquePlayerId
                  ? `Official ID: ${playerSummary.uniquePlayerId}`
                  : playerSummary?.hasProfile
                  ? `Status: ${playerSummary.approvalStatus?.replace(
                      /_/g,
                      " ",
                    )}`
                  : "Get your MLP ID, verified sport profile & QR card."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {playerSummary?.isApproved && (
              <Link
                to="/my-player-id"
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl shadow-md shadow-emerald-600/20 transition-all active:scale-[.97] bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold whitespace-nowrap"
              >
                <span>My Player ID</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <Link
              to="/players/register"
              className={`flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl shadow-sm transition-all active:scale-[.97] text-xs font-bold whitespace-nowrap ${
                isDarkArena
                  ? "bg-white/10 text-white hover:bg-white/15"
                  : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              <span>
                {playerSummary?.hasProfile ? "Manage Profile" : "Register"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Academy Portal */}
        <div
          className={`group rounded-2xl p-4 flex flex-col justify-between gap-3.5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 border ${surface}`}
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-sky-100 to-sky-50 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0 shadow-sm">
              <Building2 className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight">
                Sports Academy Portal
              </p>
              <p className={`text-xs leading-relaxed mt-0.5 ${muted}`}>
                {hasCreatedAcademy
                  ? `Managing ${academySummary?.ownedCount} listing(s)${
                      academySummary?.unreadEnquiries
                        ? ` · ${academySummary.unreadEnquiries} unread`
                        : ""
                    } (post Admin approval).`
                  : "Explore verified coaching centers or register your academy."}
              </p>
            </div>
          </div>
          {hasCreatedAcademy ? (
            <Link
              to="/my-academy"
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl shadow-lg shadow-orange-600/20 transition-all active:scale-[.97] bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold whitespace-nowrap"
            >
              <span>My Academy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              to="/academies"
              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl shadow-sm transition-all active:scale-[.97] text-xs font-bold whitespace-nowrap ${
                isDarkArena
                  ? "bg-white/10 text-white hover:bg-white/15"
                  : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              <span>Explore Academies</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Appearance & Language — both toggles in ONE row */}
      <section
        aria-label={isHi ? "थीम और भाषा" : "Appearance and Language"}
        className={`rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm border ${surface}`}
      >
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </span>
          <h2 className="font-display font-bold text-sm sm:text-base">
            {isHi ? "थीम और भाषा" : "Appearance & Language"}
          </h2>
        </div>

        {/* Single horizontal row: Theme (left) | Language (right) */}
        <div className="flex flex-col md:flex-row items-stretch gap-3">
          {/* Theme */}
          <div
            className={`flex-1 min-w-0 rounded-xl border p-3 flex items-center justify-between gap-3 ${subtleCard}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                  isDarkArena
                    ? "bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF6B00]"
                    : "bg-orange-50 border-orange-200 text-[#EA580C]"
                }`}
              >
                {isDarkArena ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 hidden sm:block">
                <p className="text-sm font-bold tracking-tight truncate">
                  {isHi ? "थीम मोड" : "Theme"}
                </p>
                <p className={`text-[11px] truncate ${muted}`}>
                  {isDarkArena
                    ? isHi
                      ? "डार्क अरीना चालू"
                      : "Dark Arena"
                    : isHi
                    ? "लाइट मोड चालू"
                    : "Light Mode"}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label={isHi ? "थीम चुनें" : "Select theme"}
              className={`inline-flex items-center gap-1 p-1 rounded-lg border shrink-0 ${
                isDarkArena
                  ? "bg-[#080C16] border-white/10"
                  : "bg-white border-slate-200"
              }`}
            >
              <button
                type="button"
                aria-pressed={!isDarkArena}
                onClick={() => setTheme("light")}
                className={`min-h-[34px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold transition-all active:scale-[.97] ${
                  !isDarkArena
                    ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{isHi ? "लाइट" : "Light"}</span>
              </button>
              <button
                type="button"
                aria-pressed={isDarkArena}
                onClick={() => setTheme("dark")}
                className={`min-h-[34px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold transition-all active:scale-[.97] ${
                  isDarkArena
                    ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{isHi ? "डार्क" : "Dark"}</span>
              </button>
            </div>
          </div>

          {/* Language */}
          <div
            className={`flex-1 min-w-0 rounded-xl border p-3 flex items-center justify-between gap-3 ${subtleCard}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                  isDarkArena
                    ? "bg-sky-500/15 border-sky-400/30 text-sky-300"
                    : "bg-sky-50 border-sky-200 text-sky-700"
                }`}
              >
                <Languages className="w-4 h-4" />
              </div>
              <div className="min-w-0 hidden sm:block">
                <p className="text-sm font-bold tracking-tight truncate">
                  {isHi ? "भाषा" : "Language"}
                </p>
                <p className={`text-[11px] truncate ${muted}`}>
                  {language === "hi" ? "हिन्दी (Hindi)" : "English"}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label={isHi ? "भाषा चुनें" : "Select language"}
              className={`inline-flex items-center gap-1 p-1 rounded-lg border shrink-0 ${
                isDarkArena
                  ? "bg-[#080C16] border-white/10"
                  : "bg-white border-slate-200"
              }`}
            >
              <button
                type="button"
                aria-pressed={language === "en"}
                onClick={() => setLanguage("en")}
                className={`min-h-[34px] inline-flex items-center justify-center px-2.5 py-1.5 rounded-md text-xs font-bold transition-all active:scale-[.97] ${
                  language === "en"
                    ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
                    : isDarkArena
                    ? "text-slate-300 hover:text-white hover:bg-white/10"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                aria-pressed={language === "hi"}
                onClick={() => setLanguage("hi")}
                className={`min-h-[34px] inline-flex items-center justify-center px-2.5 py-1.5 rounded-md text-xs font-bold transition-all active:scale-[.97] ${
                  language === "hi"
                    ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
                    : isDarkArena
                    ? "text-slate-300 hover:text-white hover:bg-white/10"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                हि
              </button>
            </div>
          </div>
        </div>

        {/* Spoiler-Free Score Masking Toggle */}
        <div
          className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${subtleCard}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                spoilerFree
                  ? isDarkArena
                    ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-400"
                    : "bg-emerald-50 border-emerald-200 text-emerald-600"
                  : isDarkArena
                  ? "bg-white/5 border-white/10 text-slate-400"
                  : "bg-white border-slate-200 text-slate-500"
              }`}
            >
              {spoilerFree ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight truncate">
                {t("replays.spoilerFree", "Spoiler-Free")}
              </p>
              <p className={`text-[11px] leading-snug ${muted}`}>
                {t(
                  "replays.spoilerFreeDesc",
                  "Hide scores on completed matches & replays",
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={spoilerFree}
            aria-label={t("replays.spoilerFree", "Spoiler-Free")}
            onClick={toggleSpoilerFree}
            className={`relative inline-flex h-[32px] w-[58px] shrink-0 cursor-pointer items-center rounded-full p-[3px] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1CA32D] focus-visible:ring-offset-2 ${
              spoilerFree
                ? "bg-[#1CA32D]"
                : isDarkArena
                ? "bg-slate-600"
                : "bg-slate-300"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-[26px] w-[26px] rounded-full bg-white shadow-sm transition-transform duration-200 ${
                spoilerFree ? "translate-x-[26px]" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </section>

      {/* Blocked Users */}
      {blockedUsers.length > 0 && (
        <div
          className={`rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm border ${surface}`}
        >
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <Ban className="w-4 h-4" />
            </span>
            <h2 className="font-display font-bold text-sm sm:text-base">
              Blocked Accounts
              <span className="ml-1.5 text-xs font-semibold text-red-600">
                ({blockedUsers.length})
              </span>
            </h2>
          </div>
          <div className="space-y-2">
            {blockedUsers.map((u) => (
              <div
                key={u.id}
                className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border ${subtleCard}`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{u.name}</p>
                  {u.username && (
                    <p className={`text-[11px] font-mono ${muted}`}>
                      @{u.username}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblock(u.id)}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold transition-all active:scale-[.97] ${
                    isDarkArena
                      ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Archived Teams */}
      {archivedTeams.length > 0 && (
        <div
          className={`rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm border ${surface}`}
        >
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Archive className="w-4 h-4" />
            </span>
            <h2 className="font-display font-bold text-sm sm:text-base">
              Archived Teams
              <span className="ml-1.5 text-xs font-semibold text-slate-500">
                ({archivedTeams.length})
              </span>
            </h2>
          </div>
          <div className="space-y-2">
            {archivedTeams.map((t) => (
              <div
                key={t.id}
                className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border ${subtleCard}`}
              >
                <Link
                  to={`/teams/${t.id}`}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <TeamAvatar
                    name={t.name}
                    logoUrl={t.logoUrl}
                    size="sm"
                    variant="team"
                    fallbackMode="placeholder"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{t.name}</p>
                    <p className={`text-[11px] truncate ${muted}`}>
                      {t.sportType} · {t.myRoleInTeam.replace("_", " ")}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  disabled={teamActionBusyId === t.id}
                  onClick={() => void handleUnarchiveTeam(t.id, t.name)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-bold shrink-0 transition-all active:scale-[.97] disabled:opacity-60 ${
                    isDarkArena
                      ? "bg-white/10 text-white hover:bg-white/15"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {teamActionBusyId === t.id ? "Updating..." : "Unarchive"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Deleted Teams */}
      {deletedTeams.length > 0 && (
        <div
          className={`rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm border ${
            isDarkArena
              ? "bg-[#121927] border-red-500/25"
              : "bg-white border-red-200/80"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </span>
              <h2 className="font-display font-bold text-sm sm:text-base">
                Deleted Teams
                <span className="ml-1.5 text-xs font-semibold text-red-600">
                  ({deletedTeams.length})
                </span>
              </h2>
            </div>
            <span className="text-[10px] text-red-600 font-semibold px-2 py-1 rounded-md bg-red-50 border border-red-200">
              Auto-deletes after 7 days
            </span>
          </div>
          <div className="space-y-2">
            {deletedTeams.map((t) => (
              <div
                key={t.id}
                className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border ${
                  isDarkArena
                    ? "bg-red-500/5 border-red-500/20"
                    : "bg-red-50/60 border-red-200/80"
                }`}
              >
                <Link
                  to={`/teams/${t.id}`}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <TeamAvatar
                    name={t.name}
                    logoUrl={t.logoUrl}
                    size="sm"
                    variant="team"
                    fallbackMode="placeholder"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{t.name}</p>
                    <p className={`text-[11px] truncate ${muted}`}>
                      {t.sportType} · {t.myRoleInTeam.replace("_", " ")} ·{" "}
                      <span className="text-red-600 font-semibold">
                        {t.daysRemaining ?? 7}d left
                      </span>
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  disabled={teamActionBusyId === t.id}
                  onClick={() => void handleRestoreDeletedTeam(t.id, t.name)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-[.97] disabled:opacity-60 shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {teamActionBusyId === t.id ? "Restoring..." : "Restore"}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* App & Device Permissions — collapsible row */}
      <div
        className={`rounded-2xl border shadow-sm overflow-hidden ${surface}`}
      >
        <button
          type="button"
          onClick={() => setPermissionsOpen((v) => !v)}
          aria-expanded={permissionsOpen}
          aria-controls="app-permissions-panel"
          className={`w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-4 text-left transition-colors ${
            isDarkArena ? "hover:bg-white/5" : "hover:bg-slate-50"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight truncate">
                {isHi ? "ऐप अनुमतियाँ" : "App & Device Permissions"}
              </p>
              <p className={`text-[11px] truncate ${muted}`}>
                {isHi
                  ? "नोटिफिकेशन, लोकेशन, कैमरा और माइक्रोफ़ोन"
                  : "Notifications, location, camera & microphone"}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
              permissionsOpen ? "rotate-180" : "rotate-0"
            } ${muted}`}
          />
        </button>

        <div
          id="app-permissions-panel"
          className={`grid transition-all duration-300 ease-out ${
            permissionsOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`px-3 sm:px-5 pb-4 pt-1 border-t ${
                isDarkArena ? "border-white/10" : "border-slate-100"
              }`}
            >
              <AppPermissionsPanel portal="customer" />
            </div>
          </div>
        </div>
      </div>

      {/* Sign Out */}
      <div className="pt-1">
        <button
          type="button"
          onClick={logoutCustomer}
          className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold border rounded-xl transition-all cursor-pointer active:scale-[.98] ${
            isDarkArena
              ? "text-red-300 bg-red-500/10 border-red-500/30 hover:bg-red-500/20"
              : "text-red-600 bg-red-50 border-red-200 hover:bg-red-100"
          }`}
        >
          <LogOut className="w-4 h-4" />
          <span>{isHi ? "साइन आउट" : "Sign Out"}</span>
        </button>
      </div>

      <EditAccountProfileModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSaved={(msg) => {
          setSuccess(msg);
          void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
          void queryClient.invalidateQueries({
            queryKey: queryKeys.communityRoot,
          });
        }}
      />

      <MediaLightboxModal
        open={avatarLightboxOpen && Boolean(customerUser.avatarUrl)}
        items={
          customerUser.avatarUrl
            ? [{ url: customerUser.avatarUrl, caption: customerUser.name }]
            : []
        }
        title={customerUser.name}
        onClose={() => setAvatarLightboxOpen(false)}
      />
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArrowRight,
  BadgeCheck,
  Ban,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Languages,
  Loader2,
  LogOut,
  Moon,
  Pencil,
  RefreshCw,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Trophy,
  User,
  UserCheck,
  UserPlus,
  Users,
  Vibrate,
} from "lucide-react";
import profileStadiumBanner from "../../assets/images/profile_stadium_banner_1797852696116.jpg";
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
import { AlertPreferencesPanel } from "../../components/profile/AlertPreferencesPanel.tsx";
import { SavedItemsModal } from "../../components/profile/SavedItemsModal.tsx";
import { academyService } from "../../services/academies/academyService.ts";
import { CACHE_POLICIES, queryKeys } from "../../cache/queryKeys.ts";
import { platformOpsService } from "../../services/platformOps/platformOpsService.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import { useMyPlayerSummaryQuery } from "../../hooks/queries/usePlayersQueries.ts";
import { useMyAcademySummaryQuery } from "../../hooks/queries/useEngagementQueries.ts";
import { useMyTeamsQuery, useTeamsListQuery } from "../../hooks/queries/useTeamsQueries.ts";
import {
  useBlockedUsersQuery,
  useFollowRequestsQuery,
} from "../../hooks/queries/useUserQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { shareNativeOrWeb } from "../../services/native/fileAndShareService.ts";
import { buildUserProfileUrl } from "../../utils/shareUrl.ts";
import { AppPermissionsPanel } from "../../components/common/AppPermissionsPanel.tsx";
import { StorySettingsModal } from "../../components/community/StorySettingsModal.tsx";
import {
  hapticLight,
  isHapticsEnabled,
  setHapticsEnabled as persistHapticsEnabled,
} from "../../utils/haptics.ts";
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
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [alertPrefsOpen, setAlertPrefsOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [storySettingsOpen, setStorySettingsOpen] = useState(false);
  const [hapticsOn, setHapticsOn] = useState<boolean>(() => isHapticsEnabled());
  const [teamActionBusyId, setTeamActionBusyId] = useState<string | null>(null);
  const [followReqBusy, setFollowReqBusy] = useState<Record<string, "ACCEPT" | "REJECT" | undefined>>({});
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
  const allTeamsQuery = useTeamsListQuery(
    undefined,
    Boolean(customerUser && (customerUser.followedTeamIds?.length ?? 0) > 0),
  );
  const savedPostsCountQuery = useQuery({
    queryKey: ["savedHub", "postsCount", customerScope] as const,
    queryFn: () => communityService.listPosts({ savedOnly: true, limit: 1 }, true),
    enabled: Boolean(customerUser),
    staleTime: 0,
    refetchOnMount: "always",
  });
  const savedAcademiesCountQuery = useQuery({
    queryKey: ["savedHub", "academyIds", customerUser?.id || "guest"] as const,
    queryFn: () => academyService.getMyBookmarks(),
    enabled: Boolean(customerUser),
    staleTime: 0,
    refetchOnMount: "always",
  });
  const validFollowedTeamsCount = (() => {
    const ids = customerUser?.followedTeamIds || [];
    if (ids.length === 0) return 0;
    const idSet = new Set(ids);
    const activeTeams = allTeamsQuery.data;
    if (!activeTeams) return 0;
    return activeTeams.filter((t) => idSet.has(t.id)).length;
  })();
  const totalSavedCount =
    (savedPostsCountQuery.data?.total ?? 0) +
    (savedAcademiesCountQuery.data?.length ?? 0) +
    validFollowedTeamsCount;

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
    if (followReqBusy[followerUserId]) return;
    const queryKey = queryKeys.followRequests(customerScope);
    setFollowReqBusy((prev) => ({ ...prev, [followerUserId]: action }));
    setError(null);
    setSuccess(null);
    try {
      await communityService.respondFollowRequest(followerUserId, action);
      queryClient.setQueryData<FollowRequestItem[]>(queryKey, (prev) =>
        prev ? prev.filter((r) => r.userId !== followerUserId) : prev,
      );
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      refreshCustomer();
      setSuccess(
        action === "ACCEPT"
          ? isHi
            ? "फ़ॉलो अनुरोध स्वीकार किया गया।"
            : "Follow request accepted."
          : isHi
            ? "फ़ॉलो अनुरोध अस्वीकार किया गया।"
            : "Follow request rejected.",
      );
      window.setTimeout(() => setSuccess(null), 2200);
    } catch (err) {
      const status =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      if (status === 409 || status === 404) {
        queryClient.setQueryData<FollowRequestItem[]>(queryKey, (prev) =>
          prev ? prev.filter((r) => r.userId !== followerUserId) : prev,
        );
      } else {
        void queryClient.invalidateQueries({ queryKey });
      }
      setError(extractApiError(err, "Unable to update follow request."));
    } finally {
      setFollowReqBusy((prev) => {
        const next = { ...prev };
        delete next[followerUserId];
        return next;
      });
    }
  }

  async function handleUnblock(userId: string) {
    const queryKey = queryKeys.blockedUsers(customerScope);
    const previous = queryClient.getQueryData<FollowUserItem[]>(queryKey);
    queryClient.setQueryData<FollowUserItem[]>(queryKey, (prev) =>
      prev ? prev.filter((u) => u.id !== userId) : prev,
    );
    setError(null);
    try {
      await communityService.toggleBlockUser(userId);
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    } catch (err) {
      if (previous !== undefined) {
        queryClient.setQueryData<FollowUserItem[]>(queryKey, previous);
      } else {
        void queryClient.invalidateQueries({ queryKey });
      }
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
    <div className="w-full max-w-3xl lg:max-w-4xl mx-auto px-3 sm:px-5 lg:px-6 py-3 sm:py-4 space-y-2.5 sm:space-y-3">
      {/* Profile Hero Card — dark stadium floodlight banner with subtle MAIDANLIVE watermark */}
      <div className="relative overflow-hidden rounded-[22px] sm:rounded-[26px] bg-[#0B162B] shadow-[0_8px_28px_rgba(11,22,43,0.18)]">
        <img
          src={profileStadiumBanner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B162B]/90 via-[#0B162B]/65 to-[#4A1E04]/30"
        />
        {/* Subtle background MAIDANLIVE watermark requested by user */}
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 bottom-1 sm:bottom-0 flex items-center justify-center font-display font-black uppercase tracking-[0.2em] text-white/[0.08] text-[clamp(2.1rem,9.5vw,4.75rem)] leading-none whitespace-nowrap"
        >
          MAIDANLIVE
        </span>

        <div className="relative z-10 p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4">
          {/* Circular orange avatar */}
          {customerUser.avatarUrl ? (
            <button
              type="button"
              onClick={() => setAvatarLightboxOpen(true)}
              aria-label="View profile photo"
              title="View profile photo"
              className="group relative w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-full overflow-hidden border-2 border-white/25 shadow-[0_6px_20px_rgba(0,0,0,0.3)] shrink-0 hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition cursor-pointer"
            >
              <AppImage
                src={customerUser.avatarUrl}
                name={customerUser.name}
                alt={customerUser.name}
                variant="avatar"
                maxWidth={180}
                showSkeleton={false}
                className="w-full h-full rounded-full font-extrabold text-xl"
                fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
              />
            </button>
          ) : (
            <AppImage
              src={null}
              name={customerUser.name}
              alt={customerUser.name}
              variant="avatar"
              showSkeleton={false}
              className="w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-full shadow-[0_6px_22px_rgba(255,107,0,0.38)] shrink-0 font-extrabold text-[28px] tracking-tight"
              fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
            />
          )}

          {/* Middle info & action buttons */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="font-display text-[19px] sm:text-[22px] font-extrabold text-white tracking-tight truncate leading-tight">
                    {customerUser.name}
                  </h1>
                  {playerSummary?.hasVerificationBadge && (
                    <BadgeCheck
                      className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-emerald-400 fill-emerald-500/20 shrink-0"
                      aria-label={isHi ? "सत्यापित खिलाड़ी" : "Verified Player"}
                    />
                  )}
                </div>
                <p className="text-[12.5px] sm:text-[13.5px] text-slate-200/85 mt-0.5 truncate">
                  {customerUser.username
                    ? `@${customerUser.username}`
                    : customerUser.email}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  aria-label="Edit profile"
                  title="Edit profile"
                  className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] border border-white/25 bg-white/10 hover:bg-white/20 backdrop-blur-xs text-white transition-all active:scale-[.95] cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleShareMyProfile}
                  aria-label="Share profile"
                  title="Share profile"
                  className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] border border-white/25 bg-white/10 hover:bg-white/20 backdrop-blur-xs text-white transition-all active:scale-[.95] cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-2.5">
              <Link
                to={publicProfileLink}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF4EA] hover:bg-white text-[#C2410C] text-[12.5px] sm:text-[13px] font-bold shadow-sm transition-all active:scale-[.97] whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5" />
                <span>{isHi ? "मेरी प्रोफ़ाइल" : "My Profile"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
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
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </span>
              <h2 className="font-display font-bold text-sm sm:text-base truncate">
                Pending Follow Requests
                <span className="ml-1.5 text-xs font-semibold text-[#EA580C]">
                  ({followRequests.length})
                </span>
              </h2>
            </div>
            <Link
              to="/follow-requests"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:text-[#C2410C] shrink-0 whitespace-nowrap"
            >
              <span>{isHi ? "सभी देखें" : "View All"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-2">
            {followRequests.slice(0, 5).map((req) => {
              const busy = followReqBusy[req.userId];
              return (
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
                      className="w-9 h-9 rounded-full shrink-0 text-xs font-bold"
                      fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <p className="text-xs font-bold truncate">{req.name}</p>
                        {req.isVerified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        )}
                      </div>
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
                      disabled={Boolean(busy)}
                      onClick={() => void handleRespondFollowReq(req.userId, "ACCEPT")}
                      className="min-h-[36px] px-3 rounded-lg bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1 shadow-md shadow-orange-600/20 disabled:opacity-60 transition-all active:scale-[.97] cursor-pointer"
                    >
                      {busy === "ACCEPT" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => void handleRespondFollowReq(req.userId, "REJECT")}
                      className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60 transition-all active:scale-[.97] cursor-pointer ${
                        isDarkArena
                          ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {busy === "REJECT" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Uniform Stacked Profile Cards */}
      <div className="space-y-2.5 sm:space-y-3">
        {/* 1. Saved */}
        <button
          type="button"
          onClick={() => setSavedModalOpen(true)}
          className={`w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 active:scale-[.99] text-left cursor-pointer ${
            isDarkArena
              ? "bg-[#121927] border-white/10 hover:bg-white/[0.06]"
              : "bg-white border-slate-100/90 hover:bg-slate-50/70 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-[#FF6B00]/15 text-[#FF8A3D]"
                  : "bg-[#FFF0E3] text-[#FF6B00]"
              }`}
            >
              <Bookmark className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "सेव किया गया" : "Saved"}
              </p>
              <p className={`text-[12px] leading-snug truncate mt-0.5 ${muted}`}>
                {isHi
                  ? "आपके सेव किए गए पोस्ट, रील्स, हाइलाइट्स और बहुत कुछ।"
                  : "Your saved posts, reels, highlights and more."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`min-w-[26px] h-[22px] px-2 rounded-full inline-flex items-center justify-center text-[11.5px] font-extrabold tabular-nums ${
                isDarkArena
                  ? "bg-[#FF6B00]/20 text-[#FF8A3D]"
                  : "bg-[#FFF0E3] text-[#FF6B00]"
              }`}
              aria-label={`${totalSavedCount} saved items`}
            >
              {totalSavedCount}
            </span>
            <ChevronRight className={`w-5 h-5 shrink-0 ${muted}`} />
          </div>
        </button>

        {/* 1b. Follow Requests */}
        <Link
          to="/follow-requests"
          className={`w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 active:scale-[.99] text-left ${
            isDarkArena
              ? "bg-[#121927] border-white/10 hover:bg-white/[0.06]"
              : "bg-white border-slate-100/90 hover:bg-slate-50/70 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-indigo-500/15 text-indigo-300"
                  : "bg-[#EEF2FF] text-[#4F46E5]"
              }`}
            >
              <UserPlus className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "फ़ॉलो अनुरोध" : "Follow Requests"}
              </p>
              <p className={`text-[12px] leading-snug truncate mt-0.5 ${muted}`}>
                {customerUser.isPrivateProfile
                  ? isHi
                    ? "प्राइवेट अकाउंट · लंबित और भेजे गए अनुरोध देखें।"
                    : "Private account · Manage pending & sent requests."
                  : isHi
                    ? "पब्लिक अकाउंट · भेजे गए और लंबित अनुरोध देखें।"
                    : "Public account · Review received & sent requests."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {followRequests.length > 0 && (
              <span className="min-w-[26px] h-[22px] px-2 rounded-full inline-flex items-center justify-center text-[11.5px] font-extrabold tabular-nums bg-[#FF6B00] text-white">
                {followRequests.length}
              </span>
            )}
            <ChevronRight className={`w-5 h-5 shrink-0 ${muted}`} />
          </div>
        </Link>

        {/* 2. Tournament Applications */}
        <div
          className={`w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${
            isDarkArena
              ? "bg-[#121927] border-white/10"
              : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-[#FF6B00]/15 text-[#FF8A3D]"
                  : "bg-[#FFF0E3] text-[#FF6B00]"
              }`}
            >
              <Trophy className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "टूर्नामेंट आवेदन" : "Tournament Applications"}
              </p>
              <p className={`text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`}>
                {hasCreatedTournament
                  ? isHi
                    ? `${myTournamentAppsQuery.data?.length} आवेदन · सत्यापन और रिफंड अपडेट।`
                    : `Track, verify and get refund updates (${myTournamentAppsQuery.data?.length}).`
                  : isHi
                    ? "ट्रैक करें, सत्यापित करें और रिफंड अपडेट पाएं।"
                    : "Track, verify and get refund updates."}
              </p>
            </div>
          </div>
          <Link
            to="/tournaments?tab=my-applications"
            aria-label={isHi ? "टूर्नामेंट आवेदन देखें" : "Applications"}
            title={isHi ? "टूर्नामेंट आवेदन देखें" : "Applications"}
            className={`w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] shrink-0 ${
              isDarkArena
                ? "bg-white/10 text-white hover:bg-white/15"
                : "bg-[#EFF3F8] text-[#0B162B] hover:bg-[#E2E8F0]"
            }`}
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 3. My Teams & Squad Invites */}
        <div
          className={`w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${
            isDarkArena
              ? "bg-[#121927] border-white/10"
              : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-[#E7FBEF] text-[#059669]"
              }`}
            >
              <Users className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "मेरी टीम्स और आमंत्रण" : "My Teams & Squad Invites"}
              </p>
              <p className={`text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`}>
                {hasCreatedTeam
                  ? isHi
                    ? `${myTeamsQuery.data?.teams?.length || 1} टीमों और आमंत्रणों को प्रबंधित करें।`
                    : `View and manage ${myTeamsQuery.data?.teams?.length || 1} squad(s) & invites.`
                  : isHi
                    ? "टीम आमंत्रण देखें और प्रबंधित करें।"
                    : "View and manage team invitations."}
              </p>
            </div>
          </div>
          <Link
            to="/teams?tab=my-teams"
            aria-label={isHi ? "मेरी टीम्स" : "My Teams"}
            title={isHi ? "मेरी टीम्स" : "My Teams"}
            className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] shadow-sm shadow-orange-500/20 transition-all active:scale-[.95] bg-gradient-to-r from-[#FF7A1A] to-[#FF5E00] hover:brightness-105 text-white shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 4. Verified Player ID / Register as a Player */}
        <div
          className={`w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${
            isDarkArena
              ? "bg-[#121927] border-white/10"
              : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-[#E7FBEF] text-[#059669]"
              }`}
            >
              {playerSummary?.isApproved ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <UserCheck className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {playerSummary?.isApproved
                  ? playerSummary?.hasVerificationBadge
                    ? isHi
                      ? "सत्यापित खिलाड़ी आईडी"
                      : "Verified Player ID"
                    : isHi
                      ? "प्लेयर आईडी"
                      : "Player ID"
                  : isHi
                    ? "खिलाड़ी के रूप में जुड़ें"
                    : "Register as a Player"}
              </p>
              {playerSummary?.isApproved && playerSummary.uniquePlayerId ? (
                <div
                  className={`mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11.5px] font-semibold tabular-nums max-w-full ${
                    isDarkArena
                      ? "bg-white/10 text-slate-200"
                      : "bg-[#F1F5F9] text-[#334155]"
                  }`}
                >
                  <span className="whitespace-nowrap">{playerSummary.uniquePlayerId}</span>
                  {playerSummary.hasVerificationBadge && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  )}
                </div>
              ) : (
                <p className={`text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`}>
                  {playerSummary?.hasProfile
                    ? `Status: ${playerSummary.approvalStatus?.replace(/_/g, " ")}`
                    : isHi
                      ? "अपना MLP आईडी और QR कार्ड प्राप्त करें।"
                      : "Get your MLP ID & verified QR card."}
                </p>
              )}
            </div>
          </div>

          {playerSummary?.isApproved ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/my-player-id"
                aria-label={isHi ? "मेरी प्लेयर आईडी" : "My Player ID"}
                title={isHi ? "मेरी प्लेयर आईडी" : "My Player ID"}
                className={`w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] ${
                  isDarkArena
                    ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                    : "bg-[#E7FBEF] text-[#15803D] hover:bg-[#D1FAE5]"
                }`}
              >
                <IdCard className="w-4 h-4" />
              </Link>
              <Link
                to="/players/register"
                aria-label={isHi ? "प्लेयर प्रोफ़ाइल संपादित करें" : "Edit Player Profile"}
                title={isHi ? "प्लेयर प्रोफ़ाइल संपादित करें" : "Edit Player Profile"}
                className={`w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] border transition-all active:scale-[.95] ${
                  isDarkArena
                    ? "bg-white/5 border-white/15 text-slate-100 hover:bg-white/10"
                    : "bg-white border-slate-200 text-[#0B162B] hover:bg-slate-50"
                }`}
              >
                <Pencil className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <Link
              to="/players/register"
              aria-label={
                playerSummary?.hasProfile
                  ? isHi
                    ? "प्लेयर प्रोफ़ाइल संपादित करें"
                    : "Edit Player Profile"
                  : isHi
                    ? "रजिस्टर करें"
                    : "Register"
              }
              title={
                playerSummary?.hasProfile
                  ? isHi
                    ? "प्लेयर प्रोफ़ाइल संपादित करें"
                    : "Edit Player Profile"
                  : isHi
                    ? "रजिस्टर करें"
                    : "Register"
              }
              className={`w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] shrink-0 ${
                isDarkArena
                  ? "bg-white/10 text-white hover:bg-white/15"
                  : "bg-[#EFF3F8] text-[#0B162B] hover:bg-[#E2E8F0]"
              }`}
            >
              {playerSummary?.hasProfile ? (
                <Pencil className="w-4 h-4" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
            </Link>
          )}
        </div>

        {/* 5. Sports Academy Portal */}
        <div
          className={`w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${
            isDarkArena
              ? "bg-[#121927] border-white/10"
              : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-indigo-500/15 text-indigo-300"
                  : "bg-[#EEF2FF] text-[#4F46E5]"
              }`}
            >
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "स्पोर्ट्स अकादमी पोर्टल" : "Sports Academy Portal"}
              </p>
              <p className={`text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`}>
                {hasCreatedAcademy
                  ? isHi
                    ? `${academySummary?.ownedCount} लिस्टिंग प्रबंधित${academySummary?.unreadEnquiries ? ` · ${academySummary.unreadEnquiries} नई पूछताछ` : ""}`
                    : `Managing ${academySummary?.ownedCount} listing(s)${
                        academySummary?.unreadEnquiries
                          ? ` · ${academySummary.unreadEnquiries} unread`
                          : ""
                      }.`
                  : isHi
                    ? "सत्यापित अकादमियां देखें और प्रशिक्षण के लिए जुड़ें।"
                    : "Explore verified academies and register for training."}
              </p>
            </div>
          </div>
          {hasCreatedAcademy ? (
            <Link
              to="/my-academy"
              aria-label={isHi ? "मेरी अकादमी" : "My Academy"}
              title={isHi ? "मेरी अकादमी" : "My Academy"}
              className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] shadow-sm shadow-orange-500/20 transition-all active:scale-[.95] bg-gradient-to-r from-[#FF7A1A] to-[#FF5E00] text-white shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              to="/academies"
              aria-label={isHi ? "अकादमी देखें" : "Explore Academies"}
              title={isHi ? "अकादमी देखें" : "Explore Academies"}
              className={`w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] shrink-0 ${
                isDarkArena
                  ? "bg-white/15 text-white hover:bg-white/20"
                  : "bg-[#0B162B] text-white hover:bg-[#162642]"
              }`}
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Alert Preferences — collapsible section (placed directly above Appearance & Language) */}
      <section
        aria-label={isHi ? "अलर्ट प्राथमिकताएँ" : "Alert Preferences"}
        className={`rounded-[20px] border overflow-hidden ${
          isDarkArena
            ? "bg-[#121927] border-white/10 shadow-sm"
            : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
        }`}
      >
        <button
          type="button"
          onClick={() => setAlertPrefsOpen((v) => !v)}
          aria-expanded={alertPrefsOpen}
          aria-controls="alert-preferences-panel"
          className={`w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 text-left transition-colors cursor-pointer ${
            isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-[#FF6B00]/15 text-[#FF8A3D]"
                  : "bg-[#FFF0E3] text-[#FF6B00]"
              }`}
            >
              <Settings className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "अलर्ट प्राथमिकताएँ" : "Alert Preferences"}
              </p>
              <p className={`text-[12px] leading-snug truncate mt-0.5 ${muted}`}>
                {isHi
                  ? "चुनें कि आप कौन-से अपडेट प्राप्त करना चाहते हैं।"
                  : "Choose what updates you want to receive."}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${
              alertPrefsOpen ? "rotate-180" : "rotate-0"
            } ${muted}`}
          />
        </button>

        <div
          id="alert-preferences-panel"
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
            alertPrefsOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`px-3 sm:px-4 pb-3.5 pt-2.5 border-t ${
                isDarkArena ? "border-white/10" : "border-slate-100"
              }`}
            >
              <AlertPreferencesPanel
                isDarkArena={isDarkArena}
                isHi={isHi}
                onError={(msg) => setError(msg)}
                onSuccess={(msg) => {
                  setSuccess(msg);
                  window.setTimeout(() => setSuccess(null), 2000);
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Appearance & Language — collapsible section matching Alert Preferences */}
      <section
        aria-label={isHi ? "थीम और भाषा" : "Appearance and Language"}
        className={`rounded-[20px] border overflow-hidden ${
          isDarkArena
            ? "bg-[#121927] border-white/10 shadow-sm"
            : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
        }`}
      >
        <button
          type="button"
          onClick={() => setAppearanceOpen((v) => !v)}
          aria-expanded={appearanceOpen}
          aria-controls="appearance-language-panel"
          className={`w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 text-left transition-colors cursor-pointer ${
            isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-[#FF6B00]/15 text-[#FF8A3D]"
                  : "bg-[#FFF0E3] text-[#FF6B00]"
              }`}
            >
              <SlidersHorizontal className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "थीम और भाषा" : "Appearance & Language"}
              </p>
              <p className={`text-[12px] leading-snug truncate mt-0.5 ${muted}`}>
                {isHi
                  ? "थीम, भाषा और स्पॉइलर-फ़्री मोड।"
                  : "Theme, language and spoiler-free mode."}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${
              appearanceOpen ? "rotate-180" : "rotate-0"
            } ${muted}`}
          />
        </button>

        <div
          id="appearance-language-panel"
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
            appearanceOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`px-3 sm:px-4 pb-3.5 pt-2.5 space-y-2.5 border-t ${
                isDarkArena ? "border-white/10" : "border-slate-100"
              }`}
            >
              {/* Row 1: Theme */}
              <div
                className={`rounded-[16px] p-3 flex items-center justify-between gap-2.5 ${
                  isDarkArena
                    ? "bg-white/[0.04] border border-white/[0.07]"
                    : "bg-[#F7F9FC]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 ${
                      isDarkArena
                        ? "bg-[#FF6B00]/15 text-[#FF8A3D]"
                        : "bg-[#FFF0E3] text-[#FF6B00]"
                    }`}
                  >
                    {isDarkArena ? (
                      <Moon className="w-5 h-5" />
                    ) : (
                      <Sun className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold tracking-tight truncate">
                      {isHi ? "थीम" : "Theme"}
                    </p>
                    <p className={`text-[11.5px] leading-snug ${muted}`}>
                      {isHi ? "अपना ऐप लुक चुनें" : "Choose your app appearance"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isDarkArena}
                  aria-label={
                    isDarkArena
                      ? isHi
                        ? "लाइट थीम चालू करें"
                        : "Switch to light theme"
                      : isHi
                        ? "डार्क थीम चालू करें"
                        : "Switch to dark theme"
                  }
                  title={
                    isDarkArena
                      ? isHi
                        ? "लाइट थीम"
                        : "Switch to Light"
                      : isHi
                        ? "डार्क थीम"
                        : "Switch to Dark"
                  }
                  onClick={() => setTheme(isDarkArena ? "light" : "dark")}
                  className={`relative inline-flex h-[36px] w-[68px] shrink-0 cursor-pointer items-center rounded-[12px] p-1 transition-colors active:scale-[.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 ${
                    isDarkArena
                      ? "bg-[#080C16] border border-white/10"
                      : "bg-white border border-slate-100/90 shadow-[0_1px_4px_rgba(15,23,42,0.06)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1 left-1 h-[26px] w-[28px] rounded-[8px] bg-[#FF6B00] shadow-sm shadow-orange-500/25 transition-transform duration-200 motion-reduce:transition-none ease-out ${
                      isDarkArena ? "translate-x-[30px]" : "translate-x-0"
                    }`}
                  />
                  <span
                    className={`relative z-10 flex h-full w-1/2 items-center justify-center transition-colors ${
                      !isDarkArena ? "text-white" : "text-slate-400"
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                  </span>
                  <span
                    className={`relative z-10 flex h-full w-1/2 items-center justify-center transition-colors ${
                      isDarkArena ? "text-white" : "text-[#0B162B]/65"
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>

              {/* Row 2: Language */}
              <div
                className={`rounded-[16px] p-3 flex items-center justify-between gap-2.5 ${
                  isDarkArena
                    ? "bg-white/[0.04] border border-white/[0.07]"
                    : "bg-[#F7F9FC]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 ${
                      isDarkArena
                        ? "bg-sky-500/15 text-sky-300"
                        : "bg-[#E8F4FF] text-[#0284C7]"
                    }`}
                  >
                    <Languages className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold tracking-tight truncate">
                      {isHi ? "भाषा" : "Language"}
                    </p>
                    <p className={`text-[11.5px] leading-snug ${muted}`}>
                      {isHi
                        ? "अपनी पसंदीदा भाषा चुनें"
                        : "Select your preferred language"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={language === "hi"}
                  aria-label={
                    language === "en"
                      ? "हिंदी भाषा चुनें"
                      : "Switch language to English"
                  }
                  title={
                    language === "en"
                      ? "Switch to Hindi (हि)"
                      : "Switch to English (EN)"
                  }
                  onClick={() => setLanguage(language === "en" ? "hi" : "en")}
                  className={`relative inline-flex h-[36px] w-[72px] shrink-0 cursor-pointer items-center rounded-[12px] p-1 transition-colors active:scale-[.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 ${
                    isDarkArena
                      ? "bg-[#080C16] border border-white/10"
                      : "bg-white border border-slate-100/90 shadow-[0_1px_4px_rgba(15,23,42,0.06)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1 left-1 h-[26px] w-[30px] rounded-[8px] bg-[#FF6B00] shadow-sm shadow-orange-500/25 transition-transform duration-200 motion-reduce:transition-none ease-out ${
                      language === "hi" ? "translate-x-[32px]" : "translate-x-0"
                    }`}
                  />
                  <span
                    className={`relative z-10 flex h-full w-1/2 items-center justify-center text-[11px] font-bold transition-colors ${
                      language === "en"
                        ? "text-white"
                        : isDarkArena
                          ? "text-slate-400"
                          : "text-[#0B162B]/65"
                    }`}
                  >
                    EN
                  </span>
                  <span
                    className={`relative z-10 flex h-full w-1/2 items-center justify-center text-[11.5px] font-bold transition-colors ${
                      language === "hi"
                        ? "text-white"
                        : isDarkArena
                          ? "text-slate-400"
                          : "text-[#0B162B]/65"
                    }`}
                  >
                    हि
                  </span>
                </button>
              </div>

              {/* Row 3: Spoiler-Free */}
              <div
                className={`rounded-[16px] p-3 flex items-center justify-between gap-2.5 ${
                  isDarkArena
                    ? "bg-white/[0.04] border border-white/[0.07]"
                    : "bg-[#F7F9FC]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 transition-colors ${
                      spoilerFree
                        ? isDarkArena
                          ? "bg-violet-500/25 text-violet-300"
                          : "bg-[#EDE9FE] text-[#6D28D9]"
                        : isDarkArena
                          ? "bg-violet-500/15 text-violet-300"
                          : "bg-[#F2ECFF] text-[#6D28D9]"
                    }`}
                  >
                    {spoilerFree ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold tracking-tight truncate">
                      {t("replays.spoilerFree", "Spoiler-Free")}
                    </p>
                    <p className={`text-[11.5px] leading-snug ${muted}`}>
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
                  className={`relative inline-flex h-[28px] w-[48px] shrink-0 cursor-pointer items-center rounded-full p-[3px] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 ${
                    spoilerFree
                      ? "bg-[#1CA32D]"
                      : isDarkArena
                        ? "bg-slate-600"
                        : "bg-[#CBD5E1]"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${
                      spoilerFree ? "translate-x-[20px]" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Row 4: Haptic Feedback */}
              <div
                className={`rounded-[16px] p-3 flex items-center justify-between gap-2.5 ${
                  isDarkArena
                    ? "bg-white/[0.04] border border-white/[0.07]"
                    : "bg-[#F7F9FC]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 transition-colors ${
                      hapticsOn
                        ? isDarkArena
                          ? "bg-sky-500/25 text-sky-300"
                          : "bg-sky-100 text-sky-700"
                        : isDarkArena
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-sky-50 text-sky-600"
                    }`}
                  >
                    <Vibrate className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold tracking-tight truncate">
                      {isHi ? "हैप्टिक फ़ीडबैक" : "Haptic Feedback"}
                    </p>
                    <p className={`text-[11.5px] leading-snug ${muted}`}>
                      {isHi
                        ? "टैप और एक्शन पर हल्का वाइब्रेशन"
                        : "Vibration feedback on taps and actions"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={hapticsOn}
                  aria-label={isHi ? "हैप्टिक फ़ीडबैक" : "Haptic Feedback"}
                  onClick={() => {
                    const next = !hapticsOn;
                    setHapticsOn(next);
                    persistHapticsEnabled(next);
                    if (next) hapticLight();
                  }}
                  className={`relative inline-flex h-[28px] w-[48px] shrink-0 cursor-pointer items-center rounded-full p-[3px] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 ${
                    hapticsOn
                      ? "bg-[#1CA32D]"
                      : isDarkArena
                        ? "bg-slate-600"
                        : "bg-[#CBD5E1]"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${
                      hapticsOn ? "translate-x-[20px]" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Row 5: Story Settings */}
              <button
                type="button"
                onClick={() => {
                  hapticLight();
                  setStorySettingsOpen(true);
                }}
                className={`w-full rounded-[16px] p-3 flex items-center justify-between gap-2.5 text-left cursor-pointer transition active:scale-[0.99] ${
                  isDarkArena
                    ? "bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07]"
                    : "bg-[#F7F9FC] hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 ${
                      isDarkArena
                        ? "bg-orange-500/20 text-orange-300"
                        : "bg-orange-50 text-[#EA580C]"
                    }`}
                  >
                    <Settings className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold tracking-tight truncate">
                      {isHi ? "स्टोरी सेटिंग्स" : "Story Settings"}
                    </p>
                    <p className={`text-[11.5px] leading-snug ${muted}`}>
                      {isHi
                        ? "हडल प्राइवेसी, रिप्लाई, आर्काइव और म्यूट"
                        : "Huddle privacy, replies, archive & mute"}
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 shrink-0 ${muted}`} />
              </button>
            </div>
          </div>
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
        className={`rounded-[20px] border overflow-hidden ${
          isDarkArena
            ? "bg-[#121927] border-white/10 shadow-sm"
            : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
        }`}
      >
        <button
          type="button"
          onClick={() => setPermissionsOpen((v) => !v)}
          aria-expanded={permissionsOpen}
          aria-controls="app-permissions-panel"
          className={`w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 text-left transition-colors cursor-pointer ${
            isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                isDarkArena
                  ? "bg-violet-500/15 text-violet-300"
                  : "bg-[#F2ECFF] text-[#6D28D9]"
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${
                  isDarkArena ? "text-white" : "text-[#0B162B]"
                }`}
              >
                {isHi ? "ऐप और डिवाइस अनुमतियाँ" : "App & Device Permissions"}
              </p>
              <p className={`text-[12px] leading-snug truncate mt-0.5 ${muted}`}>
                {isHi
                  ? "नोटिफिकेशन, लोकेशन, कैमरा और माइक्रोफ़ोन"
                  : "Notifications, location, camera & microphone"}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${
              permissionsOpen ? "rotate-180" : "rotate-0"
            } ${muted}`}
          />
        </button>

        <div
          id="app-permissions-panel"
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
            permissionsOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`px-3 sm:px-4 pb-3.5 pt-2 border-t ${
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
          className={`w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-[15px] font-bold border rounded-[18px] transition-all cursor-pointer active:scale-[.98] ${
            isDarkArena
              ? "text-red-300 bg-red-500/10 border-red-500/30 hover:bg-red-500/20"
              : "text-[#DC2626] bg-[#FFF5F5] border-[#FECACA] hover:bg-[#FEE2E2] shadow-[0_2px_10px_rgba(220,38,38,0.06)]"
          }`}
        >
          <LogOut className="w-[18px] h-[18px]" />
          <span>{isHi ? "साइन आउट" : "Sign Out"}</span>
        </button>
      </div>

      <SavedItemsModal
        open={savedModalOpen}
        isDarkArena={isDarkArena}
        isHi={isHi}
        onClose={() => setSavedModalOpen(false)}
      />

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

      <StorySettingsModal
        open={storySettingsOpen}
        onClose={() => setStorySettingsOpen(false)}
      />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowRight,
  Ban,
  Building2,
  Check,
  ExternalLink,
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
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { extractApiError } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import {
  communityService,
  type FollowRequestItem,
  type FollowUserItem,
} from '../../services/community/communityService.ts';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
import { EditAccountProfileModal } from '../../components/profile/EditAccountProfileModal.tsx';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useMyAcademySummaryQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useMyTeamsQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useBlockedUsersQuery, useFollowRequestsQuery } from '../../hooks/queries/useUserQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import { buildUserProfileUrl } from '../../utils/shareUrl.ts';
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
} from '../../utils/playerIdGate.ts';
import { AppPermissionsPanel } from '../../components/common/AppPermissionsPanel.tsx';

export function ProfilePage() {
  const { customerUser, customerLoading, refreshCustomer, logoutCustomer } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { isDarkArena, setTheme } = useCustomerTheme();
  const isHi = language === 'hi';
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [teamActionBusyId, setTeamActionBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const academySummaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
  const myTournamentAppsQuery = useQuery({
    queryKey: ['userPrivate', 'tournamentApplications', customerScope] as const,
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
    Boolean(t.isCreator || t.joinedVia === 'CREATOR')
  );
  const hasCreatedAcademy = (academySummary?.ownedCount || 0) > 0;
  const followRequests: FollowRequestItem[] = followRequestsQuery.data || [];
  const blockedUsers: FollowUserItem[] = blockedUsersQuery.data || [];
  const archivedTeams = (myTeamsQuery.data?.archivedTeams || []).filter(
    (t) =>
      t.myPermissions?.editTeam ||
      ['CAPTAIN', 'MANAGER', 'COACH'].includes(String(t.myRoleInTeam || ''))
  );
  const deletedTeams = (myTeamsQuery.data?.deletedTeams || []).filter(
    (t) =>
      t.myPermissions?.editTeam ||
      ['CAPTAIN', 'MANAGER', 'COACH'].includes(String(t.myRoleInTeam || ''))
  );

  useScrollRestoration('profile', { ready: !customerLoading });

  useEffect(() => {
    if (searchParams.get('edit') === '1' && customerUser) {
      setEditModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, customerUser]);

  if (customerLoading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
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
    if (outcome === 'copied') {
      setSuccess('Profile link copied to clipboard.');
    }
  }

  async function handleRespondFollowReq(followerUserId: string, action: 'ACCEPT' | 'REJECT') {
    try {
      await communityService.respondFollowRequest(followerUserId, action);
      queryClient.setQueryData<FollowRequestItem[]>(
        queryKeys.followRequests(customerScope),
        (prev) => (prev ? prev.filter((r) => r.userId !== followerUserId) : prev)
      );
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      refreshCustomer();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update follow request.'));
    }
  }

  async function handleUnblock(userId: string) {
    try {
      await communityService.toggleBlockUser(userId);
      queryClient.setQueryData<FollowUserItem[]>(
        queryKeys.blockedUsers(customerScope),
        (prev) => (prev ? prev.filter((u) => u.id !== userId) : prev)
      );
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
    } catch (err) {
      setError(extractApiError(err, 'Unable to unblock user.'));
    }
  }

  async function handleUnarchiveTeam(teamId: string, teamName: string) {
    try {
      setTeamActionBusyId(teamId);
      setError(null);
      await communityService.unarchiveTeam(teamId);
      setSuccess(`${teamName} unarchived and restored to active teams.`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      void queryClient.invalidateQueries({ queryKey: ['teamsList'] });
      void queryClient.invalidateQueries({ queryKey: ['teamDetail'] });
    } catch (err) {
      setError(extractApiError(err, 'Unable to unarchive team.'));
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      void queryClient.invalidateQueries({ queryKey: ['teamsList'] });
      void queryClient.invalidateQueries({ queryKey: ['teamDetail'] });
    } catch (err) {
      setError(extractApiError(err, 'Unable to restore team.'));
    } finally {
      setTeamActionBusyId(null);
    }
  }

  const publicProfileLink = customerUser.username
    ? `/u/${encodeURIComponent(customerUser.username)}`
    : `/users/${customerUser.id}`;

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-5">
      {/* Profile Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {customerUser.avatarUrl ? (
              <button
                type="button"
                onClick={() => setAvatarLightboxOpen(true)}
                aria-label="View profile photo"
                title="View profile photo"
                className="w-14 h-14 rounded-full overflow-hidden border border-slate-200 shrink-0 hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              >
                <AppImage
                  src={customerUser.avatarUrl}
                  name={customerUser.name}
                  alt={customerUser.name}
                  variant="avatar"
                  maxWidth={160}
                  showSkeleton={false}
                  className="w-full h-full rounded-full font-bold text-lg"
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
                className="w-14 h-14 rounded-full border border-slate-200 shrink-0 font-bold text-lg"
                fallbackClassName="bg-slate-900 text-white"
              />
            )}

            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 truncate">
                {customerUser.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
                {customerUser.username ? `@${customerUser.username} · ` : ''}
                {customerUser.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              aria-label="Edit profile"
              title="Edit profile"
              className="w-10 h-10 inline-flex items-center justify-center text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleShareMyProfile}
              aria-label="Share profile"
              title="Share profile"
              className="w-10 h-10 inline-flex items-center justify-center text-[#EA580C] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={publicProfileLink}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold border rounded-lg transition ${
              isDarkArena
                ? 'text-[#FF8A33] bg-[#FF6B00]/15 border-[#FF6B00]/35 hover:bg-[#FF6B00]/25'
                : 'text-[#EA580C] bg-orange-50 border-orange-200 hover:bg-orange-100'
            }`}
          >
            <span>My Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {/* Pending Follow Requests */}
      {followRequests.length > 0 && (
        <div className="bg-white border border-amber-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#EA580C]" />
            <h2 className="font-display font-bold text-slate-900 text-base">
              Pending Follow Requests ({followRequests.length})
            </h2>
          </div>
          <div className="space-y-2">
            {followRequests.map((req) => (
              <div
                key={req.userId}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
              >
                <Link
                  to={req.username ? `/u/${encodeURIComponent(req.username)}` : `/users/${req.userId}`}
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
                    fallbackClassName="bg-slate-900 text-white"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{req.name}</p>
                    {req.username && (
                      <p className="text-[11px] font-mono text-slate-500 truncate">@{req.username}</p>
                    )}
                  </div>
                </Link>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRespondFollowReq(req.userId, 'ACCEPT')}
                    className="min-h-[34px] px-3 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespondFollowReq(req.userId, 'REJECT')}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Core Hub Cards (Always Visible) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Host a Tournament & Track Applications */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                Host a Tournament &amp; Track Applications
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasCreatedTournament
                  ? `Submit a tournament or check verification & refund updates (${myTournamentAppsQuery.data?.length} submitted).`
                  : 'Submit a tournament or check verification & refund updates.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!playerSummaryQuery.isPending && !hasCompletedPlayerId(playerSummary)) {
                  navigate(
                    buildPlayerRegistrationRedirectPath('/tournaments?apply=1', 'tournament-create')
                  );
                  return;
                }
                navigate('/tournaments?apply=1');
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 whitespace-nowrap"
            >
              <span>Host Tournament</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <Link
              to="/tournaments?tab=my-applications"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Applications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* My Teams & Squad Invites */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">My Teams &amp; Squad Invites</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasCreatedTeam
                  ? `View all teams you joined or manage your ${myTeamsQuery.data?.teams?.length || 1} squad(s).`
                  : 'View all teams you joined or manage team invitations.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!playerSummaryQuery.isPending && !hasCompletedPlayerId(playerSummary)) {
                  navigate(buildPlayerRegistrationRedirectPath('/teams?create=1', 'team-create'));
                  return;
                }
                navigate('/teams?create=1');
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Create Team</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <Link
              to="/teams?tab=my-teams"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 whitespace-nowrap"
            >
              <span>My Teams</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Verified Player ID / Register as a Player */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              {playerSummary?.isApproved ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <UserCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {playerSummary?.isApproved ? 'Verified Player ID Active' : 'Register as a Player'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {playerSummary?.isApproved && playerSummary.uniquePlayerId
                  ? `Official ID: ${playerSummary.uniquePlayerId}`
                  : playerSummary?.hasProfile
                    ? `Registration status: ${playerSummary.approvalStatus?.replace(/_/g, ' ')}`
                    : 'Get your official MLP ID, verified sport profile, and shareable QR card.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {playerSummary?.isApproved && (
              <Link
                to="/my-player-id"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 whitespace-nowrap"
              >
                <span>My Player ID</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <Link
              to="/players/register"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>{playerSummary?.hasProfile ? 'Manage Player Profile' : 'Register as a Player'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Sports Academy Portal */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Sports Academy Portal</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasCreatedAcademy
                  ? `Managing ${academySummary?.ownedCount} academy listing(s)${
                      academySummary?.unreadEnquiries
                        ? ` · ${academySummary.unreadEnquiries} unread enquiry`
                        : ''
                    } (published after Admin approval).`
                  : 'Register your sports academy in the verified directory or explore nearby coaching.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/academies/register"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Register Academy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            {hasCreatedAcademy && (
              <Link
                to="/my-academy"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 whitespace-nowrap"
              >
                <span>My Academy</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Appearance & Language Settings */}
      <section
        aria-label={isHi ? 'थीम और भाषा' : 'Appearance and Language'}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#EA580C]" />
          <h2 className="font-display font-bold text-slate-900 text-base">
            {isHi ? 'थीम और भाषा' : 'Appearance & Language'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Dark / Light Theme Toggle */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                  isDarkArena
                    ? 'bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF6B00]'
                    : 'bg-orange-50 border-orange-200 text-[#EA580C]'
                }`}
              >
                {isDarkArena ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {isHi ? 'थीम मोड' : 'Theme'}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {isDarkArena
                    ? isHi
                      ? 'डार्क अरीना चालू'
                      : 'Dark Arena'
                    : isHi
                      ? 'लाइट मोड चालू'
                      : 'Light Mode'}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label={isHi ? 'थीम चुनें' : 'Select theme'}
              className={`inline-flex items-center p-1 rounded-xl border shrink-0 gap-1 ${
                isDarkArena
                  ? 'bg-[#080C16] border-white/10'
                  : 'bg-white border-slate-200'
              }`}
            >
              <button
                type="button"
                aria-pressed={!isDarkArena}
                onClick={() => setTheme('light')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  !isDarkArena
                    ? 'bg-[#FF6B00] text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{isHi ? 'लाइट' : 'Light'}</span>
              </button>
              <button
                type="button"
                aria-pressed={isDarkArena}
                onClick={() => setTheme('dark')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  isDarkArena
                    ? 'bg-[#FF6B00] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{isHi ? 'डार्क' : 'Dark'}</span>
              </button>
            </div>
          </div>

          {/* Hindi / English Language Toggle */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                  isDarkArena
                    ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                    : 'bg-sky-50 border-sky-200 text-sky-700'
                }`}
              >
                <Languages className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {isHi ? 'भाषा' : 'Language'}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {language === 'hi' ? 'हिन्दी (Hindi)' : 'English'}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label={isHi ? 'भाषा चुनें' : 'Select language'}
              className={`inline-flex items-center p-1 rounded-xl border shrink-0 gap-1 ${
                isDarkArena
                  ? 'bg-[#080C16] border-white/10'
                  : 'bg-white border-slate-200'
              }`}
            >
              <button
                type="button"
                aria-pressed={language === 'en'}
                onClick={() => setLanguage('en')}
                className={`min-h-[38px] inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#FF6B00] text-white shadow-xs'
                    : isDarkArena
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={language === 'hi'}
                onClick={() => setLanguage('hi')}
                className={`min-h-[38px] inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  language === 'hi'
                    ? 'bg-[#FF6B00] text-white shadow-xs'
                    : isDarkArena
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Blocked Users */}
      {blockedUsers.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
            <Ban className="w-4 h-4 text-red-600" />
            <span>Blocked Accounts ({blockedUsers.length})</span>
          </h2>
          <div className="space-y-2">
            {blockedUsers.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{u.name}</p>
                  {u.username && (
                    <p className="text-[11px] font-mono text-slate-500">@{u.username}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblock(u.id)}
                  className="min-h-[34px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
            <Archive className="w-4 h-4 text-slate-700" />
            <span>Archived Teams ({archivedTeams.length})</span>
          </h2>
          <div className="space-y-2">
            {archivedTeams.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
              >
                <Link to={`/teams/${t.id}`} className="flex items-center gap-3 min-w-0">
                  <TeamAvatar
                    name={t.name}
                    logoUrl={t.logoUrl}
                    size="sm"
                    variant="team"
                    fallbackMode="placeholder"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{t.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {t.sportType} · {t.myRoleInTeam.replace('_', ' ')}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  disabled={teamActionBusyId === t.id}
                  onClick={() => void handleUnarchiveTeam(t.id, t.name)}
                  className="min-h-[34px] px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 shrink-0"
                >
                  {teamActionBusyId === t.id ? 'Updating...' : 'Unarchive'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Deleted Teams (7-Day Auto Purge + Restore) */}
      {deletedTeams.length > 0 && (
        <div className="bg-white border border-red-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-600" />
              <span>Deleted Teams ({deletedTeams.length})</span>
            </h2>
            <span className="text-[11px] text-red-600 font-medium">
              Auto-deletes permanently after 7 days
            </span>
          </div>
          <div className="space-y-2">
            {deletedTeams.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-red-50/50 border border-red-200"
              >
                <Link to={`/teams/${t.id}`} className="flex items-center gap-3 min-w-0">
                  <TeamAvatar
                    name={t.name}
                    logoUrl={t.logoUrl}
                    size="sm"
                    variant="team"
                    fallbackMode="placeholder"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{t.name}</p>
                    <p className="text-[11px] text-slate-600 truncate">
                      {t.sportType} · {t.myRoleInTeam.replace('_', ' ')} ·{' '}
                      <span className="text-red-700 font-semibold">
                        {t.daysRemaining ?? 7} day{(t.daysRemaining ?? 7) === 1 ? '' : 's'} left
                      </span>
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  disabled={teamActionBusyId === t.id}
                  onClick={() => void handleRestoreDeletedTeam(t.id, t.name)}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{teamActionBusyId === t.id ? 'Restoring...' : 'Restore'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* App & Device Permissions */}
      <AppPermissionsPanel portal="customer" />

      {/* Full-width Sign Out Button at Bottom */}
      <div className="pt-2">
        <button
          type="button"
          onClick={logoutCustomer}
          className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold border rounded-xl transition cursor-pointer ${
            isDarkArena
              ? 'text-red-300 bg-red-500/15 border-red-500/30 hover:bg-red-500/25'
              : 'text-red-600 bg-red-50 border-red-200 hover:bg-red-100'
          }`}
        >
          <LogOut className="w-4 h-4" />
          <span>{isHi ? 'साइन आउट' : 'Sign Out'}</span>
        </button>
      </div>

      <EditAccountProfileModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSaved={(msg) => {
          setSuccess(msg);
          void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
          void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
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

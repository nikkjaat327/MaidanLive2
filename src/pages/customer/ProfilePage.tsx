import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Ban,
  Building2,
  Check,
  ExternalLink,
  LogOut,
  Pencil,
  Share2,
  ShieldCheck,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import {
  communityService,
  type FollowRequestItem,
  type FollowUserItem,
} from '../../services/community/communityService.ts';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
import { EditAccountProfileModal } from '../../components/profile/EditAccountProfileModal.tsx';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useMyAcademySummaryQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useBlockedUsersQuery, useFollowRequestsQuery } from '../../hooks/queries/useUserQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import { AppPermissionsPanel } from '../../components/common/AppPermissionsPanel.tsx';

export function ProfilePage() {
  const { customerUser, customerLoading, refreshCustomer, logoutCustomer } = useAuth();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const academySummaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
  const followRequestsQuery = useFollowRequestsQuery(Boolean(customerUser));
  const blockedUsersQuery = useBlockedUsersQuery(Boolean(customerUser));

  const playerSummary = playerSummaryQuery.data ?? null;
  const academySummary = academySummaryQuery.data
    ? {
        ownedCount: academySummaryQuery.data.ownedCount,
        unreadEnquiries: academySummaryQuery.data.unreadEnquiries,
      }
    : null;
  const followRequests: FollowRequestItem[] = followRequestsQuery.data || [];
  const blockedUsers: FollowUserItem[] = blockedUsersQuery.data || [];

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
    const path = customerUser.username
      ? `/u/${encodeURIComponent(customerUser.username)}`
      : `/users/${customerUser.id}`;
    const url = `${window.location.origin}${path}`;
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
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition"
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Host a Tournament &amp; Track Applications</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Submit a tournament or check verification &amp; refund updates.
              </p>
            </div>
          </div>
          <Link
            to="/tournaments?tab=my-applications"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <span>Applications</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">My Teams &amp; Squad Invites</p>
              <p className="text-xs text-slate-500 mt-0.5">
                View all teams you joined or manage team invitations.
              </p>
            </div>
          </div>
          <Link
            to="/teams?tab=my-teams"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 whitespace-nowrap shrink-0"
          >
            <span>My Teams</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Player Registration / Verified Player ID + Academy Portal Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    : 'Get your official ML-PLY ID, verified sport profile, and shareable QR card.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {playerSummary?.isApproved && (
              <Link
                to="/my-player-id"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 whitespace-nowrap"
              >
                <span>My Player ID</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <Link
              to="/players/register"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>{playerSummary?.hasProfile ? 'Manage Player Profile' : 'Register as a Player'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Sports Academy Portal</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {(academySummary?.ownedCount || 0) > 0
                  ? `Managing ${academySummary?.ownedCount} academy listing(s)${
                      academySummary?.unreadEnquiries
                        ? ` · ${academySummary.unreadEnquiries} unread enquiry`
                        : ''
                    }`
                  : 'Register your sports academy in the verified directory or explore nearby coaching.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(academySummary?.ownedCount || 0) > 0 && (
              <Link
                to="/my-academy"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 whitespace-nowrap"
              >
                <span>My Academy</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <Link
              to="/academies/register"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Register Academy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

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

      {/* App & Device Permissions */}
      <AppPermissionsPanel portal="customer" />

      {/* Full-width Sign Out Button at Bottom */}
      <div className="pt-2">
        <button
          type="button"
          onClick={logoutCustomer}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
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

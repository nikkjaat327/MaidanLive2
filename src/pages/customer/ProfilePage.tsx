import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  Building2,
  Camera,
  Check,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Share2,
  ShieldCheck,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { authService } from '../../services/auth/authService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { academyService } from '../../services/academies/academyService.ts';
import {
  communityService,
  type FollowRequestItem,
  type FollowUserItem,
} from '../../services/community/communityService.ts';
import { normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';
import { ImageCropEditModal } from '../../components/community/ImageCropEditModal.tsx';
import type { PlayerProfileSummary } from '../../types/index.ts';

export function ProfilePage() {
  const { customerUser, customerLoading, refreshCustomer, logoutCustomer } = useAuth();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [favoriteSport, setFavoriteSport] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isPrivateProfile, setIsPrivateProfile] = useState(false);
  const [chatPrivacy, setChatPrivacy] = useState<'everyone' | 'followers' | 'mutuals'>('everyone');

  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [playerSummary, setPlayerSummary] = useState<PlayerProfileSummary | null>(null);
  const [academySummary, setAcademySummary] = useState<{
    ownedCount: number;
    unreadEnquiries: number;
  } | null>(null);
  const [followRequests, setFollowRequests] = useState<FollowRequestItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<FollowUserItem[]>([]);

  useEffect(() => {
    if (customerUser) {
      setName(customerUser.name || '');
      setUsername(customerUser.username || '');
      setPhone(customerUser.phone || '');
      setFavoriteSport(customerUser.favoriteSport || '');
      setBio(customerUser.bio || '');
      setCity(customerUser.city || '');
      setAvatarUrl(customerUser.avatarUrl || '');
      setIsPrivateProfile(Boolean(customerUser.isPrivateProfile));
      setChatPrivacy(customerUser.chatPrivacy || 'everyone');
      playerProfileService.getMySummary().then(setPlayerSummary).catch(() => {});
      academyService
        .getMySummary()
        .then((s) => setAcademySummary({ ownedCount: s.ownedCount, unreadEnquiries: s.unreadEnquiries }))
        .catch(() => {});
      communityService.listFollowRequests().then(setFollowRequests).catch(() => {});
      communityService.listBlockedUsers().then(setBlockedUsers).catch(() => {});
    }
  }, [customerUser]);

  if (customerLoading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-12 text-sm text-slate-500">
        Loading your profile...
      </div>
    );
  }

  if (!customerUser) {
    return <Navigate to="/login" replace />;
  }

  async function uploadCroppedAvatar(file: File) {
    setUploadingAvatar(true);
    setError(null);
    try {
      const normalized = await normalizeImageFileForUpload(file, 900, 0.9);
      const uploaded = await communityService.uploadMedia(normalized, 'avatar');
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload avatar photo.'));
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleAvatarPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setPendingAvatarFile(file);
  }

  async function handleShareMyProfile() {
    if (!customerUser) return;
    const path = customerUser.username
      ? `/u/${encodeURIComponent(customerUser.username)}`
      : `/users/${customerUser.id}`;
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${customerUser.name} on MaidanLive`,
          text: `Check out ${customerUser.name}'s sports profile on MaidanLive`,
          url,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setSuccess('Profile link copied to clipboard.');
      }
    } catch {
      // cancelled share
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      await authService.updateCustomerProfile({
        name,
        username: username.trim().toLowerCase(),
        phone,
        favoriteSport,
        bio,
        city,
        avatarUrl,
        isPrivateProfile,
        chatPrivacy,
      });
      await refreshCustomer();
      setSuccess('Profile & social privacy settings saved.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleRespondFollowReq(followerUserId: string, action: 'ACCEPT' | 'REJECT') {
    try {
      await communityService.respondFollowRequest(followerUserId, action);
      setFollowRequests((prev) => prev.filter((r) => r.userId !== followerUserId));
      refreshCustomer();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update follow request.'));
    }
  }

  async function handleUnblock(userId: string) {
    try {
      await communityService.toggleBlockUser(userId);
      setBlockedUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch (err) {
      setError(extractApiError(err, 'Unable to unblock user.'));
    }
  }

  const publicProfileLink = customerUser.username
    ? `/u/${encodeURIComponent(customerUser.username)}`
    : `/users/${customerUser.id}`;

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-slate-900 text-white font-display font-extrabold text-xl flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">
            {avatarUrl ? (
              <img
                src={resolveApiMediaUrl(avatarUrl)}
                alt={customerUser.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              customerUser.name.charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Your Profile</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {customerUser.username ? `@${customerUser.username} · ` : ''}
              {customerUser.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShareMyProfile}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Share2 className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>Share Profile</span>
          </button>
          <Link
            to={publicProfileLink}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100"
          >
            <span>Public Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={logoutCustomer}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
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
                  <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
                    {req.avatarUrl ? (
                      <img src={req.avatarUrl} alt={req.name} className="w-full h-full object-cover" />
                    ) : (
                      req.name.charAt(0).toUpperCase()
                    )}
                  </div>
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

      {/* Edit Profile & Social Privacy Settings */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h2 className="font-display font-bold text-slate-900 text-base">
          Account &amp; Community Profile
        </h2>

        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-slate-900 text-white font-bold text-lg flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">
            {avatarUrl ? (
              <img
                src={resolveApiMediaUrl(avatarUrl)}
                alt={name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              (name || 'M').charAt(0).toUpperCase()
            )}
          </div>
          <label className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-2 cursor-pointer">
            {uploadingAvatar ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
            ) : (
              <Camera className="w-4 h-4 text-[#EA580C]" />
            )}
            <span>{uploadingAvatar ? 'Uploading...' : 'Change Profile Photo'}</span>
            <input
              type="file"
              accept="image/*"
              disabled={uploadingAvatar}
              onChange={handleAvatarPick}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-sm">
                @
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9._]/g, '').toLowerCase())}
                className="w-full min-h-[44px] pl-8 pr-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Jaipur, Pune"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone (Optional)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98..."
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Favorite Sport</label>
            <select
              value={favoriteSport}
              onChange={(e) => setFavoriteSport(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Select sport</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1 inline-flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>Who Can Message Me</span>
            </label>
            <select
              value={chatPrivacy}
              onChange={(e) => setChatPrivacy(e.target.value as 'everyone' | 'followers' | 'mutuals')}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="everyone">Everyone (non-followers go to Requests)</option>
              <option value="followers">Followers &amp; People I Follow</option>
              <option value="mutuals">Mutual Followers Only</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Sports Bio</label>
          <textarea
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your position, club, achievements, or tournament highlights..."
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={isPrivateProfile}
            onChange={(e) => setIsPrivateProfile(e.target.checked)}
            className="w-4 h-4 accent-[#EA580C]"
          />
          <div>
            <p className="text-xs font-bold text-slate-900">Private Community Profile</p>
            <p className="text-[11px] text-slate-500">
              Approve new followers before they can see your updates and follower lists.
            </p>
          </div>
        </label>

        <button
          type="submit"
          disabled={saving || uploadingAvatar}
          className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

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
      <ImageCropEditModal
        open={Boolean(pendingAvatarFile)}
        file={pendingAvatarFile}
        title="Crop & Edit Profile Photo"
        defaultAspect="1:1"
        allowAspectSwitch={false}
        onCancel={() => setPendingAvatarFile(null)}
        onSkipOriginal={(orig) => {
          setPendingAvatarFile(null);
          uploadCroppedAvatar(orig);
        }}
        onApply={(edited) => {
          setPendingAvatarFile(null);
          uploadCroppedAvatar(edited);
        }}
      />
    </div>
  );
}

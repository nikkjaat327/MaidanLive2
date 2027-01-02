import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  BadgeCheck,
  Ban,
  Check,
  Clock,
  Eye,
  Film,
  Flag,
  Heart,
  Layers,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Play,
  Share2,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { extractApiError, resolveApiMediaUrl } from '../../src/api/client';
import { getSocketClient, retainCommunityRoom } from '../../src/socket/client';
import {
  communityApi,
  REPORT_REASONS,
  type FollowRequestItem,
  type FollowUserItem,
  type PublicUserProfile,
  type SocialPostData,
} from '../../src/services/communityApi';
import { reelsApi } from '../../src/services/reelsApi';
import { type ReelItem } from '../../src/types/models';
import { CommunityPostCard } from '../../src/components/community/CommunityPostCard';
import { StoryHighlightsRow } from '../../src/components/community/StoryHighlightsRow';
import { EditProfileModal } from '../../src/components/profile/EditProfileModal';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import { openLocationInMaps } from '../../src/utils/mapLink';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  return /^https?:\/\//i.test(raw.trim());
}

export default function UserProfileScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const identifier = typeof id === 'string' ? id.trim() : '';
  const { user: currentUser, setUser, refreshProfile } = useAuth();

  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [posts, setPosts] = useState<SocialPostData[]>([]);
  const [skills, setSkills] = useState<ReelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [tab, setTab] = useState<'posts' | 'skills'>('posts');
  const [followBusy, setFollowBusy] = useState(false);
  const [unfollowOpen, setUnfollowOpen] = useState(false);
  const [cancelRequestOpen, setCancelRequestOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // Follow list modal
  const [listMode, setListMode] = useState<'followers' | 'following' | null>(null);
  const [listUsers, setListUsers] = useState<FollowUserItem[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listBusyId, setListBusyId] = useState<string | null>(null);
  const [listRemoveId, setListRemoveId] = useState<string | null>(null);

  // Follow requests modal (self)
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [requests, setRequests] = useState<FollowRequestItem[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestBusyId, setRequestBusyId] = useState<string | null>(null);

  // Delete confirmation
  const [deletePostTarget, setDeletePostTarget] = useState<SocialPostData | null>(null);
  const [deleteReelTarget, setDeleteReelTarget] = useState<ReelItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Report modal
  const [reportTarget, setReportTarget] = useState<{
    type: 'user' | 'post';
    id: string;
    label: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!identifier) {
        setLoading(false);
        setError('Profile could not be found.');
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const fetched = await communityApi.getPublicProfile(identifier);
        setProfile(fetched);

        if (fetched.canViewContent && fetched.id) {
          const [postsRes, reelsRes] = await Promise.all([
            communityApi.listPosts({ authorId: fetched.id, limit: 36 }).catch(() => ({
              posts: [] as SocialPostData[],
              total: 0,
              page: 1,
              hasMore: false,
            })),
            reelsApi.listReels({ authorId: fetched.id, limit: 36 }).catch(() => ({
              reels: [] as ReelItem[],
              page: 1,
              limit: 36,
              nextCursor: null,
              hasMore: false,
            })),
          ]);
          setPosts(postsRes.posts);
          setSkills(reelsRes.reels);
        } else {
          setPosts([]);
          setSkills([]);
        }

        if (fetched.isSelf) {
          communityApi
            .listFollowRequests()
            .then((reqs) => setRequests(reqs))
            .catch(() => {});
        }
      } catch (err) {
        setError(extractApiError(err, 'Profile could not be found.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [identifier]
  );

  useEffect(() => {
    setTab('posts');
    void loadData(false);
  }, [loadData]);

  // Real-time community follow updates
  useEffect(() => retainCommunityRoom(), []);

  useEffect(() => {
    const socket = getSocketClient();
    const onFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
      following?: boolean;
      targetFollowersCount?: number;
      followerFollowingCount?: number;
    }) => {
      if (!payload) return;
      const targetId = payload.targetUserId || payload.followingUserId || '';
      const followerId = payload.followerUserId || '';
      const nextStatus: 'NONE' | 'PENDING' | 'ACCEPTED' =
        payload.followStatus || (payload.following ? 'ACCEPTED' : 'NONE');
      const isAccepted = nextStatus === 'ACCEPTED';

      setProfile((prev) => {
        if (!prev) return prev;
        let next = prev;
        if (targetId === prev.id) {
          const updatedCount =
            typeof payload.targetFollowersCount === 'number'
              ? payload.targetFollowersCount
              : prev.followersCount;
          if (currentUser && followerId === currentUser.id) {
            next = {
              ...next,
              followStatus: nextStatus,
              isMutual: isAccepted && next.followsMe,
              followersCount: updatedCount,
            };
          } else {
            next = { ...next, followersCount: updatedCount };
          }
        }
        if (followerId === prev.id) {
          const updatedFollowingCount =
            typeof payload.followerFollowingCount === 'number'
              ? payload.followerFollowingCount
              : prev.followingCount;
          if (currentUser && targetId === currentUser.id) {
            next = {
              ...next,
              followsMe: isAccepted,
              isMutual: next.followStatus === 'ACCEPTED' && isAccepted,
              followingCount: updatedFollowingCount,
            };
          } else {
            next = { ...next, followingCount: updatedFollowingCount };
          }
        }
        return next;
      });
    };

    socket.on('community:follow-changed', onFollowChanged);
    return () => {
      socket.off('community:follow-changed', onFollowChanged);
    };
  }, [currentUser]);

  const handleFollowToggle = async (skipConfirm = false) => {
    if (!profile) return;
    if (!currentUser) {
      router.push('/login');
      return;
    }
    if (!skipConfirm && profile.followStatus === 'ACCEPTED') {
      void Haptics.selectionAsync();
      setUnfollowOpen(true);
      return;
    }
    if (!skipConfirm && profile.followStatus === 'PENDING') {
      void Haptics.selectionAsync();
      setCancelRequestOpen(true);
      return;
    }
    const mode: 'follow' | 'unfollow' | 'cancel' =
      profile.followStatus === 'ACCEPTED'
        ? 'unfollow'
        : profile.followStatus === 'PENDING'
          ? 'cancel'
          : 'follow';
    setUnfollowOpen(false);
    setCancelRequestOpen(false);
    setFollowBusy(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await communityApi.toggleFollowUser(profile.id, mode);
      const isFollowingNow = res.followStatus === 'ACCEPTED';
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              followStatus: res.followStatus,
              followsMe: res.followsMe ?? prev.followsMe,
              isMutual: res.isMutual ?? false,
              followersCount: res.followersCount,
            }
          : prev
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.author ? { ...p, author: { ...p.author, isFollowedByMe: isFollowingNow } } : p
        )
      );
      void refreshProfile();
      if (isFollowingNow && !profile.canViewContent) {
        void loadData(true);
      }
      if (res.followStatus === 'NONE') {
        void Haptics.selectionAsync();
        showToast(
          mode === 'cancel'
            ? 'Follow request cancelled.'
            : `Unfollowed ${profile.username ? `@${profile.username}` : profile.name}.`
        );
      } else if (res.followStatus === 'PENDING') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast('Follow request sent.');
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(`Following ${profile.username ? `@${profile.username}` : profile.name}.`);
      }
    } catch (err) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(extractApiError(err, 'Unable to update follow status.'));
    } finally {
      setFollowBusy(false);
    }
  };

  const openFollowList = async (mode: 'followers' | 'following') => {
    if (!profile || !profile.canViewContent) return;
    setListMode(mode);
    setListLoading(true);
    setListUsers([]);
    try {
      const users =
        mode === 'followers'
          ? await communityApi.listFollowers(profile.id)
          : await communityApi.listFollowing(profile.id);
      setListUsers(users);
    } catch {
      setListUsers([]);
      showToast(`Unable to load ${mode}.`);
    } finally {
      setListLoading(false);
    }
  };

  const handleToggleListFollow = async (target: FollowUserItem) => {
    if (!currentUser) {
      setListMode(null);
      router.push('/login');
      return;
    }
    const wasAccepted = target.followStatus === 'ACCEPTED' || Boolean(target.isFollowedByMe);
    setListBusyId(target.id);
    try {
      const res = await communityApi.toggleFollowUser(target.id);
      const isNowFollowing = res.followStatus === 'ACCEPTED';
      setListUsers((prev) =>
        prev.map((u) =>
          u.id === target.id
            ? {
                ...u,
                followStatus: res.followStatus,
                isFollowedByMe: isNowFollowing,
                followsMe: res.followsMe ?? u.followsMe,
                isMutual: isNowFollowing && Boolean(res.followsMe ?? u.followsMe),
              }
            : u
        )
      );
      if (profile?.isSelf && listMode === 'following' && wasAccepted !== isNowFollowing) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                followingCount: Math.max(0, prev.followingCount + (isNowFollowing ? 1 : -1)),
              }
            : prev
        );
      }
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update follow status.'));
    } finally {
      setListBusyId(null);
    }
  };

  const handleRemoveFollower = async (target: FollowUserItem) => {
    if (!profile?.isSelf) return;
    setListRemoveId(target.id);
    try {
      const res = await communityApi.removeFollower(target.id);
      setListUsers((prev) => prev.filter((u) => u.id !== target.id));
      setProfile((prev) => (prev ? { ...prev, followersCount: res.followersCount } : prev));
      showToast(`Removed ${target.username ? `@${target.username}` : target.name}.`);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to remove follower.'));
    } finally {
      setListRemoveId(null);
    }
  };

  const openRequestsModal = async () => {
    setRequestsOpen(true);
    setRequestsLoading(true);
    try {
      const list = await communityApi.listFollowRequests();
      setRequests(list);
    } catch {
      showToast('Unable to load follow requests.');
    } finally {
      setRequestsLoading(false);
    }
  };

  const handleRespondRequest = async (req: FollowRequestItem, action: 'ACCEPT' | 'REJECT') => {
    setRequestBusyId(req.userId);
    try {
      await communityApi.respondFollowRequest(req.userId, action);
      setRequests((prev) => prev.filter((item) => item.userId !== req.userId));
      if (action === 'ACCEPT') {
        setProfile((prev) => (prev ? { ...prev, followersCount: prev.followersCount + 1 } : prev));
        showToast(`Accepted ${req.name}.`);
      } else {
        showToast('Follow request declined.');
      }
    } catch (err) {
      showToast(extractApiError(err, 'Could not respond to follow request.'));
    } finally {
      setRequestBusyId(null);
    }
  };

  const handleMuteToggle = async () => {
    if (!profile || !currentUser) return;
    setMenuOpen(false);
    try {
      const res = await communityApi.toggleMuteUser(profile.id);
      setProfile((prev) => (prev ? { ...prev, isMutedByMe: res.muted } : prev));
      showToast(res.muted ? 'Updates muted.' : 'Updates unmuted.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update mute setting.'));
    }
  };

  const handleBlockToggle = async () => {
    if (!profile || !currentUser) return;
    setMenuOpen(false);
    try {
      const res = await communityApi.toggleBlockUser(profile.id);
      showToast(res.blocked ? 'User blocked.' : 'User unblocked.');
      void loadData(true);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update block setting.'));
    }
  };

  const handleShareProfile = async () => {
    if (!profile) return;
    const handle = profile.username || profile.id;
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/u/${handle}` : '';
    try {
      await Share.share({
        title: `${profile.name} on MaidanLive`,
        message: url
          ? `Follow ${profile.name} on MaidanLive\n${url}`
          : `Follow ${profile.name} on MaidanLive`,
      });
    } catch {
      // Dismissed
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!currentUser) {
      showToast('Sign in to like updates.');
      return;
    }
    try {
      const res = await communityApi.toggleLike(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p
        )
      );
    } catch (err) {
      showToast(extractApiError(err, 'Could not update like.'));
    }
  };

  const handleToggleBookmark = async (postId: string) => {
    if (!currentUser) {
      showToast('Sign in to save updates.');
      return;
    }
    try {
      const res = await communityApi.toggleBookmark(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, bookmarkedByMe: res.bookmarked, bookmarksCount: res.bookmarksCount }
            : p
        )
      );
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update bookmark.'));
    }
  };

  const handleSharePost = async (post: SocialPostData) => {
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/updates/${post.id}` : '';
    try {
      await Share.share({
        title: post.author?.name || 'MaidanLive Update',
        message: url
          ? `${post.caption ? `${post.caption}\n` : ''}${url}`
          : post.caption || 'Check out this update on MaidanLive',
      });
      const res = await communityApi.recordShare(post.id).catch(() => null);
      if (res) {
        setPosts((prev) =>
          prev.map((p) => (p.id === post.id ? { ...p, sharesCount: res.sharesCount } : p))
        );
      }
    } catch {
      // Dismissed
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!deletePostTarget) return;
    setDeleting(true);
    try {
      await communityApi.deletePost(deletePostTarget.id);
      const removedId = deletePostTarget.id;
      setPosts((prev) => prev.filter((p) => p.id !== removedId));
      setProfile((prev) =>
        prev ? { ...prev, postsCount: Math.max(0, prev.postsCount - 1) } : prev
      );
      setDeletePostTarget(null);
      showToast('Post deleted.');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete post.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmDeleteReel = async () => {
    if (!deleteReelTarget) return;
    setDeleting(true);
    try {
      await reelsApi.deleteReel(deleteReelTarget.id);
      const removedId = deleteReelTarget.id;
      setSkills((prev) => prev.filter((r) => r.id !== removedId));
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              skillsCount: Math.max(0, (prev.skillsCount ?? skills.length) - 1),
            }
          : prev
      );
      setDeleteReelTarget(null);
      showToast('Skill video deleted.');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete skill video.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    if (!currentUser) {
      setReportTarget(null);
      router.push('/login');
      return;
    }
    setReportBusy(true);
    try {
      await communityApi.submitContentReport({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportTarget(null);
      setReportDetails('');
      showToast('Report submitted. Thank you for helping keep MaidanLive safe.');
    } catch (err) {
      showToast(extractApiError(err, 'Could not submit report.'));
    } finally {
      setReportBusy(false);
    }
  };

  const openSkillVideo = (reel: ReelItem) => {
    const rid = String(reel?.id || '').trim();
    const creatorId = String(profile?.id || reel?.authorUserId || '').trim();
    if (rid) {
      router.push({
        pathname: '/skills/[id]',
        params: creatorId ? { id: rid, authorId: creatorId } : { id: rid },
      } as never);
    } else {
      router.push('/(tabs)/reels' as never);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={COLORS.brand} />
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={styles.center}>
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>{error || 'Member Not Found'}</Text>
          <Pressable onPress={() => void loadData(false)} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{tr('Retry', 'पुनः प्रयास')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const coverUri = profile.coverPhotoUrl
    ? resolveApiMediaUrl(profile.coverPhotoUrl) || profile.coverPhotoUrl
    : '';
  const displaySport =
    profile.favoriteSport ||
    profile.linkedPlayerProfile?.sportType ||
    profile.teams?.[0]?.sportType ||
    '';
  const postsCount = Math.max(profile.postsCount || 0, posts.length);
  const skillsCount = profile.skillsCount ?? skills.length;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: profile.username ? `@${profile.username}` : profile.name,
        }}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {toast ? (
          <View style={styles.toast}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}

        {/* Hero Profile Card */}
        <View style={styles.heroCard}>
          {/* Cover Banner */}
          <View style={styles.coverBox}>
            {coverUri ? (
              <Image
                source={{ uri: coverUri }}
                style={styles.coverImg}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.coverFallback} />
            )}
            <View style={styles.coverScrim} />
          </View>

          {/* Avatar + Status + Name */}
          <View style={styles.heroBody}>
            <View style={styles.avatarRow}>
              <View style={styles.avatarFrame}>
                <TeamAvatar
                  name={profile.name}
                  logoUrl={profile.avatarUrl}
                  size={74}
                />
              </View>

              <View style={styles.heroActions}>
                {profile.isSelf ? (
                  <>
                    <Pressable
                      onPress={() => setEditOpen(true)}
                      style={styles.outlineBtn}
                    >
                      <Pencil size={14} color={COLORS.brand} />
                      <Text style={styles.outlineBtnText}>Edit</Text>
                    </Pressable>
                    {requests.length > 0 ? (
                      <Pressable
                        onPress={() => void openRequestsModal()}
                        style={styles.requestsBtn}
                      >
                        <UserPlus size={14} color={COLORS.white} />
                        <Text style={styles.requestsBtnText}>{requests.length}</Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => void handleShareProfile()}
                      style={styles.iconSquareBtn}
                    >
                      <Share2 size={16} color={COLORS.textPrimary} />
                    </Pressable>
                  </>
                ) : profile.isBlockedByMe ? (
                  <Pressable
                    onPress={() => void handleBlockToggle()}
                    style={styles.outlineBtn}
                  >
                    <Text style={styles.outlineBtnText}>Unblock</Text>
                  </Pressable>
                ) : !profile.hasBlockedMe ? (
                  <>
                    <Pressable
                      disabled={followBusy}
                      onPress={() => void handleFollowToggle(false)}
                      style={[
                        styles.followBtn,
                        profile.followStatus === 'ACCEPTED' && styles.followingBtn,
                        profile.followStatus === 'PENDING' && styles.pendingBtn,
                        followBusy && { opacity: 0.6 },
                      ]}
                    >
                      {profile.followStatus === 'ACCEPTED' ? (
                        <>
                          <UserCheck size={14} color={COLORS.emerald} />
                          <Text style={styles.followingBtnText}>Following</Text>
                        </>
                      ) : profile.followStatus === 'PENDING' ? (
                        <>
                          <Clock size={14} color={COLORS.amber} />
                          <Text style={styles.pendingBtnText}>Requested</Text>
                        </>
                      ) : (
                        <>
                          <UserPlus size={14} color={COLORS.white} />
                          <Text style={styles.followBtnText}>
                            {profile.followsMe ? 'Follow Back' : 'Follow'}
                          </Text>
                        </>
                      )}
                    </Pressable>

                    {currentUser ? (
                      <Pressable
                        onPress={() =>
                          router.push(`/messages?userId=${encodeURIComponent(profile.id)}`)
                        }
                        style={styles.iconSquareBtn}
                      >
                        <MessageCircle size={16} color={COLORS.brand} />
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={() => void handleShareProfile()}
                      style={styles.iconSquareBtn}
                    >
                      <Share2 size={16} color={COLORS.textPrimary} />
                    </Pressable>

                    {currentUser ? (
                      <Pressable
                        onPress={() => setMenuOpen(true)}
                        style={styles.iconSquareBtn}
                      >
                        <MoreHorizontal size={16} color={COLORS.textSecondary} />
                      </Pressable>
                    ) : null}
                  </>
                ) : null}
              </View>
            </View>

            <View style={styles.nameBlock}>
              <View style={styles.nameLine}>
                <Text style={styles.displayName}>{profile.name}</Text>
                {profile.isPrivateProfile ? (
                  <Lock size={14} color={COLORS.textMuted} />
                ) : null}
                {profile.linkedPlayerProfile?.uniquePlayerId ? (
                  <BadgeCheck size={16} color={COLORS.emerald} />
                ) : null}
              </View>
              {profile.username ? (
                <Text style={styles.handle}>@{profile.username}</Text>
              ) : null}

              <View style={styles.chipRow}>
                {profile.isSelf ? (
                  <View style={styles.statusChipBrand}>
                    <Text style={styles.statusChipBrandText}>My Profile</Text>
                  </View>
                ) : profile.isMutual ? (
                  <View style={styles.statusChipEmerald}>
                    <Text style={styles.statusChipEmeraldText}>Mutual</Text>
                  </View>
                ) : profile.followsMe ? (
                  <View style={styles.statusChipMuted}>
                    <Text style={styles.statusChipMutedText}>Follows you</Text>
                  </View>
                ) : null}

                {displaySport ? (
                  <View style={styles.statusChipMuted}>
                    <Text style={styles.statusChipMutedText}>{displaySport}</Text>
                  </View>
                ) : null}

                {profile.city ? (
                  <Pressable
                    onPress={() => void openLocationInMaps(profile.city)}
                    style={styles.cityChip}
                    hitSlop={6}
                  >
                    <MapPin size={11} color={COLORS.textMuted} />
                    <Text style={[styles.statusChipMutedText, { textDecorationLine: 'underline' }]}>
                      {profile.city}
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
            </View>

            {/* Stats Row */}
            <View style={styles.statsRow}>
              <View style={styles.statCell}>
                <Text style={styles.statVal}>{postsCount}</Text>
                <Text style={styles.statLbl}>{tr('Updates', 'अपडेट्स')}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCell}>
                <Text style={styles.statVal}>{skillsCount}</Text>
                <Text style={styles.statLbl}>{tr('Skills', 'स्किल्स')}</Text>
              </View>
              <View style={styles.statDivider} />
              <Pressable
                disabled={!profile.canViewContent}
                onPress={() => void openFollowList('followers')}
                style={styles.statCell}
              >
                <Text style={styles.statVal}>{profile.followersCount}</Text>
                <Text style={styles.statLbl}>{tr('Followers', 'फ़ॉलोअर्स')}</Text>
              </Pressable>
              <View style={styles.statDivider} />
              <Pressable
                disabled={!profile.canViewContent}
                onPress={() => void openFollowList('following')}
                style={styles.statCell}
              >
                <Text style={styles.statVal}>{profile.followingCount}</Text>
                <Text style={styles.statLbl}>{tr('Following', 'फ़ॉलोइंग')}</Text>
              </Pressable>
            </View>

            {/* Linked Verified Player ID */}
            {profile.linkedPlayerProfile?.uniquePlayerId ? (
              <Pressable
                onPress={() =>
                  router.push(
                    `/verified-player/${encodeURIComponent(
                      profile.linkedPlayerProfile!.uniquePlayerId!
                    )}`
                  )
                }
                style={styles.playerIdCard}
              >
                <BadgeCheck size={18} color={COLORS.emerald} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerIdEyebrow}>VERIFIED PLAYER ID</Text>
                  <Text style={styles.playerIdValue}>
                    {profile.linkedPlayerProfile.uniquePlayerId}
                  </Text>
                </View>
                <Text style={styles.playerIdLink}>View Card</Text>
              </Pressable>
            ) : null}

            {/* Teams Strip */}
            {profile.teams && profile.teams.length > 0 ? (
              <View style={styles.teamsSection}>
                <Text style={styles.teamsLabel}>{tr('Teams', 'टीमें')}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.teamsRow}
                >
                  {profile.teams.map((tm) => (
                    <Pressable
                      key={tm.id}
                      onPress={() => router.push(`/teams/${encodeURIComponent(tm.id)}`)}
                      style={styles.teamChip}
                    >
                      <TeamAvatar name={tm.name} logoUrl={tm.logoUrl} size={24} />
                      <Text style={styles.teamChipText} numberOfLines={1}>
                        {tm.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {profile.canViewContent && !profile.hasBlockedMe && !profile.isBlockedByMe ? (
              <StoryHighlightsRow
                userId={profile.id}
                isOwner={Boolean(profile.isSelf)}
                onAddNew={profile.isSelf ? () => router.push('/story-settings' as never) : undefined}
              />
            ) : null}
          </View>
        </View>

        {/* Blocked / Private Gates */}
        {profile.hasBlockedMe ? (
          <View style={styles.gateCard}>
            <Ban size={24} color={COLORS.textMuted} />
            <Text style={styles.gateTitle}>Profile unavailable</Text>
            <Text style={styles.gateDesc}>
              You cannot view this profile or its content.
            </Text>
          </View>
        ) : profile.isBlockedByMe ? (
          <View style={styles.gateCard}>
            <Ban size={24} color={COLORS.live} />
            <Text style={styles.gateTitle}>You blocked this user</Text>
            <Text style={styles.gateDesc}>
              Unblock {profile.name} to view their updates, skills, and teams.
            </Text>
            <Pressable
              onPress={() => void handleBlockToggle()}
              style={styles.outlineBtn}
            >
              <Text style={styles.outlineBtnText}>Unblock User</Text>
            </Pressable>
          </View>
        ) : !profile.canViewContent ? (
          <View style={styles.gateCard}>
            <Lock size={26} color={COLORS.brand} />
            <Text style={styles.gateTitle}>This account is private</Text>
            <Text style={styles.gateDesc}>
              Follow {profile.username ? `@${profile.username}` : profile.name} to see
              their updates and skill videos.
            </Text>
            <Pressable
              disabled={followBusy}
              onPress={() => void handleFollowToggle(false)}
              style={[styles.primaryBtn, { marginTop: 4 }]}
            >
              <Text style={styles.primaryBtnText}>
                {profile.followStatus === 'PENDING' ? 'Requested' : 'Follow'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Content Tabs */}
            <View style={styles.tabBar}>
              <Pressable
                onPress={() => setTab('posts')}
                style={[styles.tabBtn, tab === 'posts' && styles.tabBtnActive]}
              >
                <Layers
                  size={15}
                  color={tab === 'posts' ? COLORS.brand : COLORS.textSecondary}
                />
                <Text
                  style={[styles.tabText, tab === 'posts' && styles.tabTextActive]}
                >
                  Updates ({posts.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTab('skills')}
                style={[styles.tabBtn, tab === 'skills' && styles.tabBtnActive]}
              >
                <Film
                  size={15}
                  color={tab === 'skills' ? COLORS.brand : COLORS.textSecondary}
                />
                <Text
                  style={[styles.tabText, tab === 'skills' && styles.tabTextActive]}
                >
                  Skills ({skills.length})
                </Text>
              </Pressable>
            </View>

            {tab === 'posts' ? (
              posts.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Layers size={22} color={COLORS.textMuted} />
                  <Text style={styles.emptyTitle}>No updates yet</Text>
                  <Text style={styles.emptyDesc}>
                    {profile.isSelf
                      ? 'Share your first update from the Community Updates feed.'
                      : `${profile.name} hasn't posted any updates yet.`}
                  </Text>
                </View>
              ) : (
                <View style={styles.postsList}>
                  {posts.map((post) => (
                    <CommunityPostCard
                      key={post.id}
                      post={post}
                      currentUserId={currentUser?.id}
                      onOpenDetail={(p) =>
                        router.push(`/updates/${encodeURIComponent(p.id)}`)
                      }
                      onOpenAuthor={(uid) => {
                        if (uid !== profile.id) {
                          router.push(`/users/${encodeURIComponent(uid)}`);
                        }
                      }}
                      onToggleLike={(pid) => void handleToggleLike(pid)}
                      onToggleBookmark={(pid) => void handleToggleBookmark(pid)}
                      onOpenComments={(p) =>
                        router.push(`/updates/${encodeURIComponent(p.id)}`)
                      }
                      onShare={(p) => void handleSharePost(p)}
                      onDelete={
                        profile.isSelf ? (p) => setDeletePostTarget(p) : undefined
                      }
                      onReport={
                        !profile.isSelf
                          ? (p) => {
                              setReportReason(REPORT_REASONS[0]);
                              setReportDetails('');
                              setReportTarget({
                                type: 'post',
                                id: p.id,
                                label: 'Report update',
                              });
                            }
                          : undefined
                      }
                      onOpenEntity={(route) => router.push(route as never)}
                    />
                  ))}
                </View>
              )
            ) : skills.length === 0 ? (
              <View style={styles.emptyCard}>
                <Film size={22} color={COLORS.textMuted} />
                <Text style={styles.emptyTitle}>No skill videos yet</Text>
                <Text style={styles.emptyDesc}>
                  {profile.isSelf
                    ? 'Your uploaded skill clips will appear here.'
                    : `${profile.name} hasn't uploaded any skill clips yet.`}
                </Text>
              </View>
            ) : (
              <View style={styles.skillsGrid}>
                {skills.map((reel) => {
                  const thumb = reel.thumbnailUrl
                    ? resolveApiMediaUrl(reel.thumbnailUrl) || reel.thumbnailUrl
                    : '';
                  return (
                    <Pressable
                      key={reel.id}
                      onPress={() => openSkillVideo(reel)}
                      style={styles.skillCard}
                    >
                      <View style={styles.skillThumbWrap}>
                        {thumb ? (
                          <Image
                            source={{ uri: thumb }}
                            style={styles.skillThumb}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={[styles.skillThumb, styles.skillPlaceholder]}>
                            <Film size={24} color={COLORS.textMuted} />
                          </View>
                        )}
                        <View style={styles.skillPlayBadge}>
                          <Play size={14} color={COLORS.white} />
                        </View>
                        {profile.isSelf ? (
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              setDeleteReelTarget(reel);
                            }}
                            style={styles.skillDeleteBtn}
                            hitSlop={6}
                          >
                            <Trash2 size={13} color={COLORS.white} />
                          </Pressable>
                        ) : null}
                      </View>
                      <View style={styles.skillMeta}>
                        <Text style={styles.skillCaption} numberOfLines={2}>
                          {reel.caption || reel.skillTag || reel.sportType || 'Skill clip'}
                        </Text>
                        <View style={styles.skillStats}>
                          <View style={styles.skillStatItem}>
                            <Eye size={11} color={COLORS.textMuted} />
                            <Text style={styles.skillStatText}>{reel.viewsCount || 0}</Text>
                          </View>
                          <View style={styles.skillStatItem}>
                            <Heart size={11} color={COLORS.textMuted} />
                            <Text style={styles.skillStatText}>{reel.likesCount || 0}</Text>
                          </View>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Followers / Following Modal */}
      <Modal
        visible={Boolean(listMode)}
        transparent
        animationType="slide"
        onRequestClose={() => setListMode(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setListMode(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {listMode === 'followers' ? 'Followers' : 'Following'}
              </Text>
              <Pressable onPress={() => setListMode(null)} hitSlop={8}>
                <X size={19} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            {listLoading ? (
              <View style={styles.modalCenter}>
                <ActivityIndicator size="small" color={COLORS.brand} />
              </View>
            ) : listUsers.length === 0 ? (
              <View style={styles.modalCenter}>
                <Users size={22} color={COLORS.textMuted} />
                <Text style={styles.emptyDesc}>
                  {listMode === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 380 }}>
                {listUsers.map((item) => {
                  const isSelfItem = currentUser?.id === item.id;
                  const isFollowingItem =
                    item.followStatus === 'ACCEPTED' || Boolean(item.isFollowedByMe);
                  const isPendingItem = item.followStatus === 'PENDING';
                  return (
                    <View key={item.id} style={styles.userRow}>
                      <Pressable
                        onPress={() => {
                          setListMode(null);
                          router.push(`/users/${encodeURIComponent(item.username || item.id)}`);
                        }}
                        style={styles.userRowLeft}
                      >
                        <TeamAvatar name={item.name} logoUrl={item.avatarUrl} size={40} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.userRowName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          <Text style={styles.userRowSub} numberOfLines={1}>
                            {item.username ? `@${item.username}` : item.city || item.favoriteSport || ''}
                          </Text>
                        </View>
                      </Pressable>

                      <View style={styles.userRowActions}>
                        {profile.isSelf && listMode === 'followers' ? (
                          <Pressable
                            disabled={listRemoveId === item.id}
                            onPress={() => void handleRemoveFollower(item)}
                            style={styles.smallDangerBtn}
                          >
                            <UserMinus size={13} color={COLORS.live} />
                          </Pressable>
                        ) : null}

                        {!isSelfItem ? (
                          <Pressable
                            disabled={listBusyId === item.id}
                            onPress={() => void handleToggleListFollow(item)}
                            style={[
                              styles.smallFollowBtn,
                              isFollowingItem && styles.smallFollowingBtn,
                              isPendingItem && styles.smallPendingBtn,
                            ]}
                          >
                            <Text
                              style={[
                                styles.smallFollowText,
                                isFollowingItem && { color: COLORS.textPrimary },
                                isPendingItem && { color: COLORS.amber },
                              ]}
                            >
                              {isFollowingItem
                                ? 'Following'
                                : isPendingItem
                                  ? 'Requested'
                                  : 'Follow'}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Follow Requests Modal */}
      <Modal
        visible={requestsOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRequestsOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setRequestsOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Follow Requests</Text>
              <Pressable onPress={() => setRequestsOpen(false)} hitSlop={8}>
                <X size={19} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            {requestsLoading ? (
              <View style={styles.modalCenter}>
                <ActivityIndicator size="small" color={COLORS.brand} />
              </View>
            ) : requests.length === 0 ? (
              <View style={styles.modalCenter}>
                <Text style={styles.emptyDesc}>No pending follow requests.</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 360 }}>
                {requests.map((req) => (
                  <View key={req.userId} style={styles.userRow}>
                    <Pressable
                      onPress={() => {
                        setRequestsOpen(false);
                        router.push(`/users/${encodeURIComponent(req.username || req.userId)}`);
                      }}
                      style={styles.userRowLeft}
                    >
                      <TeamAvatar name={req.name} logoUrl={req.avatarUrl} size={40} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.userRowName} numberOfLines={1}>
                          {req.name}
                        </Text>
                        <Text style={styles.userRowSub} numberOfLines={1}>
                          {req.username ? `@${req.username}` : req.city || req.favoriteSport || ''}
                        </Text>
                      </View>
                    </Pressable>
                    <View style={styles.userRowActions}>
                      <Pressable
                        disabled={requestBusyId === req.userId}
                        onPress={() => void handleRespondRequest(req, 'ACCEPT')}
                        style={styles.acceptBtn}
                      >
                        <Check size={14} color={COLORS.white} />
                      </Pressable>
                      <Pressable
                        disabled={requestBusyId === req.userId}
                        onPress={() => void handleRespondRequest(req, 'REJECT')}
                        style={styles.smallDangerBtn}
                      >
                        <X size={14} color={COLORS.live} />
                      </Pressable>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Unfollow confirmation */}
      <Modal
        visible={unfollowOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUnfollowOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setUnfollowOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetHeading}>
              Unfollow {profile.username ? `@${profile.username}` : profile.name}?
            </Text>
            <Pressable
              onPress={() => void handleFollowToggle(true)}
              style={styles.sheetRow}
            >
              <UserMinus size={18} color={COLORS.live} />
              <Text style={[styles.sheetRowText, { color: COLORS.live }]}>Unfollow</Text>
            </Pressable>
            <Pressable
              onPress={() => setUnfollowOpen(false)}
              style={[styles.sheetRow, { borderBottomWidth: 0 }]}
            >
              <Text style={styles.sheetRowText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Cancel Follow Request confirmation */}
      <Modal
        visible={cancelRequestOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelRequestOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setCancelRequestOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetHeading}>
              Cancel request to {profile.username ? `@${profile.username}` : profile.name}?
            </Text>
            <Pressable
              onPress={() => void handleFollowToggle(true)}
              style={[styles.sheetRow, { minHeight: 48 }]}
            >
              <UserMinus size={18} color={COLORS.live} />
              <Text style={[styles.sheetRowText, { color: COLORS.live }]}>Cancel Request</Text>
            </Pressable>
            <Pressable
              onPress={() => setCancelRequestOpen(false)}
              style={[styles.sheetRow, { borderBottomWidth: 0, minHeight: 48 }]}
            >
              <Text style={styles.sheetRowText}>Keep Request</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* More Options Menu */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Pressable onPress={() => void handleMuteToggle()} style={styles.sheetRow}>
              {profile.isMutedByMe ? (
                <Volume2 size={18} color={COLORS.emerald} />
              ) : (
                <VolumeX size={18} color={COLORS.textSecondary} />
              )}
              <Text style={styles.sheetRowText}>
                {profile.isMutedByMe ? 'Unmute Updates' : 'Mute Updates'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                setReportReason(REPORT_REASONS[0]);
                setReportDetails('');
                setReportTarget({
                  type: 'user',
                  id: profile.id,
                  label: `Report ${profile.name}`,
                });
              }}
              style={styles.sheetRow}
            >
              <Flag size={18} color={COLORS.amber} />
              <Text style={styles.sheetRowText}>Report User</Text>
            </Pressable>
            <Pressable
              onPress={() => void handleBlockToggle()}
              style={[styles.sheetRow, { borderBottomWidth: 0 }]}
            >
              <Ban size={18} color={COLORS.live} />
              <Text style={[styles.sheetRowText, { color: COLORS.live }]}>
                {profile.isBlockedByMe ? 'Unblock User' : 'Block User'}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        visible={Boolean(deletePostTarget || deleteReelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setDeletePostTarget(null);
          setDeleteReelTarget(null);
        }}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => {
            setDeletePostTarget(null);
            setDeleteReelTarget(null);
          }}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>
              {deletePostTarget ? 'Delete this update?' : 'Delete this skill video?'}
            </Text>
            <Text style={styles.emptyDesc}>This action cannot be undone.</Text>
            <View style={styles.modalBtnRow}>
              <Pressable
                onPress={() => {
                  setDeletePostTarget(null);
                  setDeleteReelTarget(null);
                }}
                style={[styles.outlineBtn, { flex: 1 }]}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deleting}
                onPress={() =>
                  deletePostTarget
                    ? void handleConfirmDeletePost()
                    : void handleConfirmDeleteReel()
                }
                style={[styles.dangerBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryBtnText}>
                  {deleting ? 'Deleting...' : 'Delete'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Report Modal */}
      <Modal
        visible={Boolean(reportTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setReportTarget(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setReportTarget(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {reportTarget?.label || 'Submit Report'}
              </Text>
              <Pressable onPress={() => setReportTarget(null)} hitSlop={8}>
                <X size={19} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.reasonList}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReportReason(r)}
                  style={[
                    styles.reasonChip,
                    reportReason === r && styles.reasonChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.reasonText,
                      reportReason === r && { color: COLORS.brand },
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Optional details..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              style={styles.reportInput}
            />
            <Pressable
              disabled={reportBusy}
              onPress={() => void handleSubmitReport()}
              style={[styles.primaryBtn, reportBusy && { opacity: 0.6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {reportBusy ? 'Submitting...' : 'Submit Report'}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Reuse EditProfileModal on own profile */}
      {profile.isSelf && currentUser ? (
        <EditProfileModal
          visible={editOpen}
          user={currentUser}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            setUser(updated);
            setProfile((prev) =>
              prev
                ? {
                    ...prev,
                    name: updated.name,
                    username: updated.username || prev.username,
                    bio: updated.bio || '',
                    city: updated.city || '',
                    favoriteSport: updated.favoriteSport || '',
                    isPrivateProfile: Boolean(updated.isPrivateProfile),
                  }
                : prev
            );
            showToast('Profile updated.');
          }}
        />
      ) : null}
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 40,
    gap: 12,
  },
  errorCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  errorTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  toast: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.brand,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  toastText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 20,
    overflow: 'hidden',
  },
  coverBox: {
    height: 118,
    width: '100%',
    position: 'relative',
    backgroundColor: '#0A1633',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    flex: 1,
    backgroundColor: '#102046',
  },
  coverScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(6,14,34,0.38)',
  },
  heroBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 12,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: -36,
    gap: 8,
  },
  avatarFrame: {
    borderRadius: 42,
    borderWidth: 3,
    borderColor: COLORS.surface,
    backgroundColor: COLORS.surface,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  followBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  followingBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  pendingBtn: {
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.45)',
  },
  followBtnText: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '800',
  },
  followingBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  pendingBtnText: {
    color: COLORS.amber,
    fontSize: 12.5,
    fontWeight: '700',
  },
  outlineBtn: {
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  outlineBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  requestsBtn: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  requestsBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  iconSquareBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBlock: {
    gap: 4,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  displayName: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    flexShrink: 1,
  },
  handle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  statusChipBrand: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.brandSoft,
  },
  statusChipBrandText: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '800',
  },
  statusChipEmerald: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.emeraldSoft,
  },
  statusChipEmeraldText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '800',
  },
  statusChipMuted: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
  },
  statusChipMutedText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
  },
  bio: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingVertical: 10,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    backgroundColor: COLORS.borderStrong,
  },
  playerIdCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  playerIdEyebrow: {
    color: COLORS.emerald,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  playerIdValue: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  playerIdLink: {
    color: COLORS.emerald,
    fontSize: 12,
    fontWeight: '800',
  },
  teamsSection: {
    gap: 6,
  },
  teamsLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  teamsRow: {
    gap: 8,
  },
  teamChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  teamChipText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
    maxWidth: 150,
  },
  gateCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 26,
    alignItems: 'center',
    gap: 8,
  },
  gateTitle: {
    color: COLORS.textPrimary,
    fontSize: 15.5,
    fontWeight: '800',
  },
  gateDesc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  tabBar: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: 'rgba(255,107,0,0.55)',
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.brand,
  },
  postsList: {
    gap: 12,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 26,
    alignItems: 'center',
    gap: 7,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  skillCard: {
    width: '48.4%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    overflow: 'hidden',
  },
  skillThumbWrap: {
    position: 'relative',
    aspectRatio: 3 / 4,
    backgroundColor: COLORS.surfaceMuted,
  },
  skillThumb: {
    width: '100%',
    height: '100%',
  },
  skillPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  skillPlayBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skillDeleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(239,68,68,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skillMeta: {
    padding: 9,
    gap: 5,
  },
  skillCaption: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  skillStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  skillStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  skillStatText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  primaryBtn: {
    height: 42,
    paddingHorizontal: 20,
    borderRadius: 11,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtn: {
    height: 42,
    paddingHorizontal: 20,
    borderRadius: 11,
    backgroundColor: COLORS.live,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  modalCenter: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  userRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userRowName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  userRowSub: {
    color: COLORS.textMuted,
    fontSize: 11.5,
  },
  userRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallFollowBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
  },
  smallFollowingBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  smallPendingBtn: {
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.45)',
  },
  smallFollowText: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: '700',
  },
  smallDangerBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.liveSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    overflow: 'hidden',
  },
  sheetHeading: {
    color: COLORS.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  sheetRowText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  reasonList: {
    gap: 7,
  },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reasonChipActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  reasonText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  reportInput: {
    minHeight: 72,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13,
    textAlignVertical: 'top',
  },
});

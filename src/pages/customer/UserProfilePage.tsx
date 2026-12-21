import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import {
  ArrowLeft,
  Ban,
  Check,
  Clock,
  Eye,
  Film,
  Flag,
  Grid,
  Heart,
  Layers,
  LayoutList,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Share2,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import {
  communityService,
  type FollowUserItem,
  type PublicUserProfile,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import {
  reelService,
  type ReelItem,
  type ReelsFeedPage,
} from '../../services/community/reelService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';
import { PostCard } from '../../components/community/PostCard.tsx';
import { CommentsSheetModal } from '../../components/community/CommentsSheetModal.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import { shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import { buildUserProfileUrl } from '../../utils/shareUrl.ts';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';
import { CreatePostModal } from '../../components/community/CreatePostModal.tsx';
import { PostViewerModal } from '../../components/community/PostViewerModal.tsx';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
import { EditAccountProfileModal } from '../../components/profile/EditAccountProfileModal.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import { VideoThumbnail } from '../../components/common/VideoThumbnail.tsx';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { usePostsFeedInfiniteQuery } from '../../hooks/queries/useCommunityQueries.ts';
import { useUserProfileQuery } from '../../hooks/queries/useUserQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useUndoToast } from '../../context/UndoToastContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

type PostsFeedPage = Awaited<ReturnType<typeof communityService.listPosts>>;

export function UserProfilePage() {
  const { username, id } = useParams<{ username?: string; id?: string }>();
  const identifier = username || id || '';
  const navigate = useNavigate();
  const { customerUser, refreshCustomer } = useAuth();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const { t } = useLanguage();
  const isLoggedIn = Boolean(customerUser);

  const profileQuery = useUserProfileQuery(identifier, Boolean(identifier));
  const profile = profileQuery.data ?? null;

  const userPostsFilters = useMemo(
    () => ({ authorId: profile?.id, limit: 36 }),
    [profile?.id]
  );
  const postsQuery = usePostsFeedInfiniteQuery(
    userPostsFilters,
    Boolean(profile?.canViewContent && profile?.id)
  );

  const userReelsFilters = useMemo(
    () => ({ authorId: profile?.id || '', limit: 36 }),
    [profile?.id]
  );
  const skillsQuery = useInfiniteQuery({
    queryKey: queryKeys.reelsFeed(customerScope, userReelsFilters),
    initialPageParam: null as string | null,
    enabled: Boolean(profile?.canViewContent && profile?.id),
    queryFn: ({ pageParam }) =>
      reelService.listReels(
        {
          cursor: pageParam,
          limit: 36,
          authorId: profile!.id,
        },
        isLoggedIn
      ),
    getNextPageParam: (lastPage) => (lastPage?.hasMore ? lastPage.nextCursor : undefined),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  const posts = useMemo(() => {
    if (!profile?.canViewContent) return [];
    const pages = postsQuery.data?.pages ?? [];
    const seen = new Set<string>();
    const list: SocialPostData[] = [];
    for (const pg of pages) {
      for (const p of pg.posts || []) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        list.push(p);
      }
    }
    return list;
  }, [profile?.canViewContent, postsQuery.data]);

  const skills = useMemo(() => {
    if (!profile?.canViewContent) return [];
    const pages = skillsQuery.data?.pages ?? [];
    const seen = new Set<string>();
    const list: ReelItem[] = [];
    for (const pg of pages) {
      for (const r of pg.reels || []) {
        if (seen.has(r.id)) continue;
        seen.add(r.id);
        list.push(r);
      }
    }
    return list;
  }, [profile?.canViewContent, skillsQuery.data]);

  const loading =
    (profileQuery.isLoading && !profile) ||
    (Boolean(profile?.canViewContent && profile?.id) &&
      postsQuery.isLoading &&
      !postsQuery.data);
  const error = profileQuery.isError
    ? extractApiError(profileQuery.error, 'Profile could not be found.')
    : null;

  const [followBusy, setFollowBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unfollowSheetOpen, setUnfollowSheetOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick(menuRef, menuOpen, () => setMenuOpen(false));

  const [listModal, setListModal] = useState<'followers' | 'following' | null>(null);
  const [listUsers, setListUsers] = useState<FollowUserItem[]>([]);
  const [listTargetFollowsMe, setListTargetFollowsMe] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [listFollowBusyId, setListFollowBusyId] = useState<string | null>(null);
  const [listRemoveBusyId, setListRemoveBusyId] = useState<string | null>(null);

  const [profileTab, setProfileTab] = useState<'posts' | 'skills'>('posts');
  const [viewMode, setViewMode] = useState<'grid' | 'feed'>('grid');
  const [creatingPostOpen, setCreatingPostOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SocialPostData | null>(null);
  const [viewingPostId, setViewingPostId] = useState<string | null>(null);
  const [deleteConfirmPost, setDeleteConfirmPost] = useState<SocialPostData | null>(null);
  const [deletingPost, setDeletingPost] = useState(false);
  const [deleteConfirmReel, setDeleteConfirmReel] = useState<ReelItem | null>(null);
  const [deletingReel, setDeletingReel] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);

  const [commentsPost, setCommentsPost] = useState<SocialPostData | null>(null);
  const [sharingPost, setSharingPost] = useState<SocialPostData | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setProfileTab('posts');
  }, [identifier]);

  useScrollRestoration(`user-profile-${identifier}-${profileTab}-${viewMode}`, { ready: !loading });

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((c) => (c === msg ? null : c)), 2500);
  }

  const setProfile = useCallback(
    (updater: (prev: PublicUserProfile | null) => PublicUserProfile | null) => {
      if (!identifier) return;
      queryClient.setQueryData<PublicUserProfile | undefined>(
        queryKeys.userProfile(identifier, customerScope),
        (curr) => updater(curr ?? null) ?? undefined
      );
    },
    [queryClient, identifier, customerScope]
  );

  const setPosts = useCallback(
    (updater: (prev: SocialPostData[]) => SocialPostData[]) => {
      if (!profile?.id) return;
      const key = queryKeys.postsFeed(customerScope, userPostsFilters);
      queryClient.setQueryData<InfiniteData<PostsFeedPage>>(key, (curr) => {
        if (!curr?.pages || curr.pages.length === 0) return curr;
        const nextPosts = updater(curr.pages.flatMap((pg) => pg.posts || []));
        const [first, ...rest] = curr.pages;
        return {
          ...curr,
          pages: [
            { ...first, posts: nextPosts },
            ...rest.map((pg) => ({ ...pg, posts: [] })),
          ],
        };
      });
    },
    [queryClient, customerScope, userPostsFilters, profile?.id]
  );

  const loadProfile = useCallback(async () => {
    if (!identifier) return;
    await queryClient.invalidateQueries({
      queryKey: queryKeys.userProfile(identifier, customerScope),
    });
    if (profile?.id) {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.postsFeed(customerScope, { authorId: profile.id, limit: 36 }),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.reelsFeed(customerScope, { authorId: profile.id, limit: 36 }),
        }),
      ]);
    }
  }, [identifier, customerScope, queryClient, profile?.id]);

  useEffect(() => retainCommunityRoom(), []);

  const invalidateFollowCaches = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
    void queryClient.invalidateQueries({ queryKey: queryKeys.reelsRoot });
    void queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
    refreshCustomer();
  }, [queryClient, customerScope, refreshCustomer]);

  useEffect(() => {
    const socket = getSocketClient();
    const onFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
      following?: boolean;
      removedByTarget?: boolean;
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
          if (customerUser && followerId === customerUser.id) {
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
          if (customerUser && targetId === customerUser.id) {
            next = {
              ...next,
              followsMe: isAccepted,
              isMutual: next.followStatus === 'ACCEPTED' && isAccepted,
              followingCount: updatedFollowingCount,
            };
            setListTargetFollowsMe(isAccepted);
          } else {
            next = { ...next, followingCount: updatedFollowingCount };
          }
        }
        return next;
      });

      if (customerUser && followerId === customerUser.id && targetId) {
        setPosts((prev) =>
          prev.map((p) =>
            p.authorUserId === targetId && p.author
              ? { ...p, author: { ...p.author, isFollowedByMe: isAccepted } }
              : p
          )
        );
        setListUsers((prev) =>
          prev.map((u) =>
            u.id === targetId
              ? {
                  ...u,
                  followStatus: nextStatus,
                  isFollowedByMe: isAccepted,
                  isMutual: isAccepted && Boolean(u.followsMe),
                }
              : u
          )
        );
      }

      if (
        profile?.isSelf &&
        listModal === 'followers' &&
        targetId === profile.id &&
        followerId &&
        !isAccepted
      ) {
        setListUsers((prev) => prev.filter((u) => u.id !== followerId));
      }

      if (
        profile &&
        targetId === profile.id &&
        customerUser?.id === followerId &&
        ((isAccepted && !profile.canViewContent) || (!isAccepted && profile.isPrivateProfile && !profile.isSelf))
      ) {
        loadProfile();
      }
    };

    socket.on('community:follow-changed', onFollowChanged);
    return () => {
      socket.off('community:follow-changed', onFollowChanged);
    };
  }, [
    customerUser?.id,
    profile?.id,
    profile?.isSelf,
    profile?.isPrivateProfile,
    profile?.canViewContent,
    listModal,
    loadProfile,
    setProfile,
    setPosts,
  ]);

  async function handleFollowToggle(skipConfirm = false) {
    if (!profile) return;
    if (!customerUser) {
      navigate('/login');
      return;
    }
    if (!skipConfirm && profile.followStatus === 'ACCEPTED') {
      setUnfollowSheetOpen(true);
      return;
    }
    setUnfollowSheetOpen(false);
    setFollowBusy(true);
    try {
      const res = await communityService.toggleFollowUser(profile.id);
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
      invalidateFollowCaches();
      if (res.followStatus === 'ACCEPTED' && !profile.canViewContent) {
        loadProfile();
      }
      if (res.followStatus === 'NONE') {
        showToast(`Unfollowed ${profile.username ? `@${profile.username}` : profile.name}.`);
      } else if (res.followStatus === 'PENDING') {
        showToast('Follow request sent.');
      } else {
        showToast(`Following ${profile.username ? `@${profile.username}` : profile.name}.`);
      }
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update follow status.'));
    } finally {
      setFollowBusy(false);
    }
  }

  async function handleToggleListUserFollow(targetUser: FollowUserItem) {
    if (!customerUser) {
      navigate('/login');
      return;
    }
    const wasAccepted = targetUser.followStatus === 'ACCEPTED' || Boolean(targetUser.isFollowedByMe);
    setListFollowBusyId(targetUser.id);
    try {
      const res = await communityService.toggleFollowUser(targetUser.id);
      const isNowFollowing = res.followStatus === 'ACCEPTED';
      setListUsers((prev) => {
        const nextList = prev.map((u) =>
          u.id === targetUser.id
            ? {
                ...u,
                followStatus: res.followStatus,
                isFollowedByMe: isNowFollowing,
                followsMe: res.followsMe ?? u.followsMe,
                isMutual: isNowFollowing && Boolean(res.followsMe ?? u.followsMe),
              }
            : u
        );
        if (profile?.id && listModal) {
          queryClient.setQueryData(
            queryKeys.followList(listModal, profile.id, customerScope),
            listModal === 'following'
              ? { users: nextList, targetFollowsMe: listTargetFollowsMe }
              : nextList
          );
        }
        return nextList;
      });
      if (profile?.isSelf && listModal === 'following' && wasAccepted !== isNowFollowing) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                followingCount: Math.max(0, prev.followingCount + (isNowFollowing ? 1 : -1)),
              }
            : prev
        );
      }
      invalidateFollowCaches();
      if (res.followStatus === 'NONE') {
        showToast(`Unfollowed ${targetUser.username ? `@${targetUser.username}` : targetUser.name}.`);
      } else if (res.followStatus === 'PENDING') {
        showToast('Follow request sent.');
      }
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update follow status.'));
    } finally {
      setListFollowBusyId(null);
    }
  }

  async function handleRemoveFollower(followerUser: FollowUserItem) {
    if (!customerUser || !profile?.isSelf) return;
    setListRemoveBusyId(followerUser.id);
    try {
      const res = await communityService.removeFollower(followerUser.id);
      setListUsers((prev) => {
        const nextList = prev.filter((u) => u.id !== followerUser.id);
        queryClient.setQueryData(
          queryKeys.followList('followers', profile.id, customerScope),
          nextList
        );
        return nextList;
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              followersCount: res.followersCount,
            }
          : prev
      );
      invalidateFollowCaches();
      showToast(
        `Removed ${followerUser.username ? `@${followerUser.username}` : followerUser.name} from followers.`
      );
    } catch (err) {
      showToast(extractApiError(err, 'Unable to remove follower.'));
    } finally {
      setListRemoveBusyId(null);
    }
  }

  async function handleBlockToggle() {
    if (!profile || !customerUser) return;
    setMenuOpen(false);
    try {
      const res = await communityService.toggleBlockUser(profile.id);
      showToast(res.blocked ? 'User blocked.' : 'User unblocked.');
      loadProfile();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update block setting.'));
    }
  }

  async function handleMuteToggle() {
    if (!profile || !customerUser) return;
    setMenuOpen(false);
    try {
      const res = await communityService.toggleMuteUser(profile.id);
      setProfile((prev) => (prev ? { ...prev, isMutedByMe: res.muted } : prev));
      showToast(res.muted ? 'Updates muted.' : 'Updates unmuted.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update mute setting.'));
    }
  }

  async function openFollowList(kind: 'followers' | 'following') {
    if (!profile || !profile.canViewContent) return;
    setListModal(kind);
    const cacheKey = queryKeys.followList(kind, profile.id, customerScope);
    if (kind === 'followers') {
      const cached = queryClient.getQueryData<FollowUserItem[]>(cacheKey);
      if (Array.isArray(cached)) {
        setListUsers(cached);
      }
      setListTargetFollowsMe(false);
      setLoadingList(!Array.isArray(cached));
      try {
        const list = await queryClient.fetchQuery({
          queryKey: cacheKey,
          queryFn: () => communityService.listFollowers(profile.id, isLoggedIn),
          staleTime: 0,
          gcTime: CACHE_POLICIES.userProfile.gcTime,
        });
        setListUsers(list);
      } catch {
        if (!Array.isArray(cached)) setListUsers([]);
      } finally {
        setLoadingList(false);
      }
      return;
    }

    const cached = queryClient.getQueryData<{ users: FollowUserItem[]; targetFollowsMe: boolean }>(
      cacheKey
    );
    if (cached && Array.isArray(cached.users)) {
      setListUsers(cached.users);
      setListTargetFollowsMe(Boolean(cached.targetFollowsMe));
    } else {
      setListTargetFollowsMe(Boolean(!profile.isSelf && profile.followsMe));
    }
    setLoadingList(!(cached && Array.isArray(cached.users)));
    try {
      const result = await queryClient.fetchQuery({
        queryKey: cacheKey,
        queryFn: () => communityService.listFollowingWithMeta(profile.id, isLoggedIn),
        staleTime: 0,
        gcTime: CACHE_POLICIES.userProfile.gcTime,
      });
      setListUsers(result.users);
      setListTargetFollowsMe(result.targetFollowsMe);
    } catch {
      if (!(cached && Array.isArray(cached.users))) setListUsers([]);
    } finally {
      setLoadingList(false);
    }
  }

  async function handleToggleLike(postId: string) {
    if (!customerUser) {
      showToast('Please sign in to like updates.');
      return;
    }
    const res = await communityService.toggleLike(postId).catch(() => null);
    if (res) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p
        )
      );
    }
  }

  async function handleToggleBookmark(postId: string) {
    if (!customerUser) {
      showToast('Please sign in to save updates.');
      return;
    }
    const res = await communityService.toggleBookmark(postId).catch(() => null);
    if (res) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, bookmarkedByMe: res.bookmarked, bookmarksCount: res.bookmarksCount }
            : p
        )
      );
      void queryClient.invalidateQueries({ queryKey: ['savedHub'] });
      if (!res.bookmarked) {
        showUndoToast({
          message: 'Removed from bookmarks.',
          onUndo: async () => {
            await handleToggleBookmark(postId);
          },
        });
      }
    }
  }

  function handleShare(post: SocialPostData) {
    setSharingPost(post);
  }

  async function handleConfirmDeletePost() {
    if (!deleteConfirmPost) return;
    setDeletingPost(true);
    try {
      await communityService.deletePost(deleteConfirmPost.id);
      const deletedId = deleteConfirmPost.id;
      setPosts((prev) => prev.filter((p) => p.id !== deletedId));
      setProfile((prev) =>
        prev ? { ...prev, postsCount: Math.max(0, prev.postsCount - 1) } : prev
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
      if (viewingPostId === deletedId) setViewingPostId(null);
      setDeleteConfirmPost(null);
      showToast('Post deleted.');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete post.'));
    } finally {
      setDeletingPost(false);
    }
  }

  async function handleConfirmDeleteReel() {
    if (!deleteConfirmReel) return;
    setDeletingReel(true);
    try {
      const deletedId = deleteConfirmReel.id;
      await reelService.deleteReel(deletedId);
      if (profile?.id) {
        const key = queryKeys.reelsFeed(customerScope, userReelsFilters);
        queryClient.setQueryData<InfiniteData<ReelsFeedPage>>(key, (curr) => {
          if (!curr?.pages) return curr;
          return {
            ...curr,
            pages: curr.pages.map((pg) => ({
              ...pg,
              reels: (pg.reels || []).filter((r) => r.id !== deletedId),
            })),
          };
        });
      }
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              skillsCount: Math.max(0, (prev.skillsCount ?? skills.length) - 1),
            }
          : prev
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.reelsRoot });
      setDeleteConfirmReel(null);
      showToast('Skill video deleted.');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete Skill video.'));
    } finally {
      setDeletingReel(false);
    }
  }

  async function handleShareProfile() {
    if (!profile) return;
    const url = buildUserProfileUrl(profile.username, profile.id);
    const outcome = await shareNativeOrWeb({
      title: `${profile.name} on MaidanLive`,
      text: `Follow ${profile.name} on MaidanLive`,
      url,
    });
    if (outcome === 'copied') {
      showToast('Profile link copied.');
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 flex justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#FF6B00]" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-3 shadow-sm">
          <h1 className="font-display text-lg font-bold text-slate-900">
            {error || 'Member Not Found'}
          </h1>
          <Link
            to="/updates"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-md shadow-orange-600/20 active:scale-[.97] transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Updates</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-3xl mx-auto px-3.5 sm:px-5 py-4 sm:py-6 space-y-4 sm:space-y-5 pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-60 bg-gradient-to-b from-[#FF6B00]/10 via-transparent to-transparent"
      />

      {/* Top navigation row */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to={profile.isSelf ? '/profile' : '/updates'}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{profile.isSelf ? 'Account & Portals' : 'Updates'}</span>
        </Link>
        {profile.isSelf && (
          <span className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[11px] font-bold text-[#EA580C]">
            My Profile
          </span>
        )}
      </div>

      {/* Profile Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            {profile.avatarUrl ? (
              <button
                type="button"
                onClick={() => setAvatarLightboxOpen(true)}
                aria-label="View profile photo"
                title="View profile photo"
                className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden shrink-0 border-2 border-white shadow-md hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition"
              >
                <AppImage
                  src={profile.avatarUrl}
                  name={profile.name}
                  alt={profile.name}
                  variant="avatar"
                  maxWidth={200}
                  showSkeleton={false}
                  loading="eager"
                  className="w-full h-full rounded-2xl font-display text-xl font-extrabold"
                  fallbackClassName="bg-slate-900 text-white"
                />
              </button>
            ) : (
              <AppImage
                src={null}
                name={profile.name}
                alt={profile.name}
                variant="avatar"
                showSkeleton={false}
                className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl shrink-0 border-2 border-white shadow-md font-display text-xl font-extrabold"
                fallbackClassName="bg-slate-900 text-white"
              />
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 truncate">
                  {profile.name}
                </h1>
                {profile.isMutual && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                    {t('follow.mutual', 'Mutual')}
                  </span>
                )}
                {!profile.isMutual && profile.followsMe && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-semibold text-slate-600">
                    {t('follow.followsYou', 'Follows you')}
                  </span>
                )}
                {isLoggedIn &&
                  !profile.isSelf &&
                  !profile.followsMe &&
                  !profile.isBlockedByMe &&
                  !profile.hasBlockedMe && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-500">
                      {t('follow.notFollowingYou', 'Not following you')}
                    </span>
                  )}
              </div>
              {profile.username && (
                <p className="font-mono text-xs font-semibold text-slate-500">
                  @{profile.username}
                </p>
              )}
              <div className="flex items-center gap-2.5 text-[11px] text-slate-600 flex-wrap pt-0.5">
                {profile.favoriteSport && (
                  <span className="font-bold text-[#FF6B00]">{profile.favoriteSport}</span>
                )}
                {profile.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {profile.city}
                  </span>
                )}
                {profile.isPrivateProfile && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Lock className="w-3 h-3" />
                    Private
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
            {profile.isSelf ? (
              <>
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(true)}
                  aria-label="Edit profile"
                  title="Edit profile"
                  className="w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center shrink-0 active:scale-[.95] transition-all"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleShareProfile}
                  aria-label="Share profile"
                  title="Share profile"
                  className="w-10 h-10 rounded-xl border border-orange-200 bg-white text-[#EA580C] hover:bg-orange-50 inline-flex items-center justify-center shrink-0 active:scale-[.95] transition-all"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </>
            ) : profile.isBlockedByMe ? (
              <button
                type="button"
                onClick={handleBlockToggle}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold whitespace-nowrap active:scale-[.97] transition-all"
              >
                Unblock User
              </button>
            ) : !profile.hasBlockedMe ? (
              <>
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={() => handleFollowToggle(false)}
                  className={`min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-[.97] ${
                    profile.followStatus === 'ACCEPTED'
                      ? 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      : profile.followStatus === 'PENDING'
                        ? 'border border-amber-300 bg-amber-50 text-amber-800'
                        : 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20'
                  }`}
                >
                  {profile.followStatus === 'ACCEPTED' ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{t('follow.following', 'Following')}</span>
                    </>
                  ) : profile.followStatus === 'PENDING' ? (
                    <>
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('follow.requested', 'Requested')}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {profile.followsMe
                          ? t('follow.followBack', 'Follow Back')
                          : t('follow.follow', 'Follow')}
                      </span>
                    </>
                  )}
                </button>

                {customerUser && (
                  <button
                    type="button"
                    aria-label="Message"
                    title="Message"
                    onClick={() => navigate(`/messages?userId=${encodeURIComponent(profile.id)}`)}
                    className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center shrink-0 active:scale-[.97] transition-all"
                  >
                    <MessageCircle className="w-4 h-4 text-[#FF6B00] shrink-0" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleShareProfile}
                  aria-label="Share profile"
                  title="Share profile"
                  className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center shrink-0 active:scale-[.97] transition-all"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                </button>

                {customerUser && (
                  <div ref={menuRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setMenuOpen((p) => !p)}
                      aria-label="More user actions"
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 active:scale-[.97] transition-all"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {menuOpen && (
                      <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-40 text-xs font-semibold">
                        {profile.followStatus === 'ACCEPTED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              setUnfollowSheetOpen(true);
                            }}
                            className="w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                            <span>Unfollow</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleMuteToggle}
                          className="w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>{profile.isMutedByMe ? 'Unmute Updates' : 'Mute Updates'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleBlockToggle}
                          className="w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Block Account</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            setReportTarget({
                              targetType: 'user',
                              targetId: profile.id,
                              label: 'Account',
                            });
                          }}
                          className="w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Report Account</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>

        {profile.bio && !profile.hasBlockedMe && !profile.isBlockedByMe && (
          <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
            {profile.bio}
          </p>
        )}

        {/* Counters */}
        {!profile.hasBlockedMe && !profile.isBlockedByMe && (
          <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-center">
            <button
              type="button"
              disabled={!profile.canViewContent}
              onClick={() => setProfileTab('posts')}
              className={`py-2 rounded-xl border transition-all active:scale-[.97] disabled:opacity-70 ${
                profileTab === 'posts'
                  ? 'bg-orange-50 border-orange-200 ring-1 ring-[#FF6B00]/30'
                  : 'bg-slate-50 border-slate-100 hover:bg-slate-100'
              }`}
            >
              <p className="font-mono text-base font-extrabold text-slate-900 leading-tight">
                {profile.postsCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Posts</p>
            </button>
            <button
              type="button"
              disabled={!profile.canViewContent}
              onClick={() => setProfileTab('skills')}
              className={`py-2 rounded-xl border transition-all active:scale-[.97] disabled:opacity-70 ${
                profileTab === 'skills'
                  ? 'bg-orange-50 border-orange-200 ring-1 ring-[#FF6B00]/30'
                  : 'bg-slate-50 border-slate-100 hover:bg-slate-100'
              }`}
            >
              <p className="font-mono text-base font-extrabold text-slate-900 leading-tight">
                {profile.skillsCount ?? skills.length}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Skills</p>
            </button>
            <button
              type="button"
              disabled={!profile.canViewContent}
              onClick={() => openFollowList('followers')}
              className="py-2 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 transition-all active:scale-[.97] disabled:opacity-70"
            >
              <p className="font-mono text-base font-extrabold text-slate-900 leading-tight">
                {profile.followersCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Followers</p>
            </button>
            <button
              type="button"
              disabled={!profile.canViewContent}
              onClick={() => openFollowList('following')}
              className="py-2 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 transition-all active:scale-[.97] disabled:opacity-70"
            >
              <p className="font-mono text-base font-extrabold text-slate-900 leading-tight">
                {profile.followingCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Following</p>
            </button>
          </div>
        )}

        {/* Linked Player ID & Teams */}
        {profile.canViewContent && profile.linkedPlayerProfile && (
          <Link
            to={
              profile.linkedPlayerProfile.uniquePlayerId
                ? `/players/id/${encodeURIComponent(profile.linkedPlayerProfile.uniquePlayerId)}`
                : `/players/${profile.linkedPlayerProfile.id}`
            }
            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 hover:bg-emerald-50 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-900 truncate">
                  Verified Player · {profile.linkedPlayerProfile.fullName}
                </p>
                {profile.linkedPlayerProfile.uniquePlayerId && (
                  <p className="text-[11px] font-mono font-semibold text-emerald-700">
                    ID: {profile.linkedPlayerProfile.uniquePlayerId}
                  </p>
                )}
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-700 shrink-0">View →</span>
          </Link>
        )}

        {profile.canViewContent && profile.teams.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Teams
            </p>
            <div className="flex flex-wrap gap-1.5">
              {profile.teams.map((tm) => (
                <Link
                  key={tm.id}
                  to={`/teams/${tm.id}`}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:border-[#FF6B00] text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Users className="w-3 h-3 text-[#FF6B00]" />
                  <span>{tm.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Posts Section */}
      {!profile.canViewContent ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2 shadow-sm">
          <Lock className="w-7 h-7 text-slate-400 mx-auto" />
          <h2 className="font-display font-bold text-slate-900 text-base">
            {profile.isBlockedByMe || profile.hasBlockedMe
              ? 'Content Unavailable'
              : 'This Account is Private'}
          </h2>
          <p className="text-xs text-slate-500">
            {profile.isBlockedByMe
              ? 'You have blocked this account.'
              : profile.hasBlockedMe
                ? 'You cannot view this user’s updates.'
                : 'Follow this user to see their sports updates and teams.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Toolbar: Posts vs Skills tabs + Grid/Feed switcher + icon-only New Post */}
          <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl px-2.5 py-2 shadow-sm">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl">
                <button
                  type="button"
                  onClick={() => setProfileTab('posts')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-all active:scale-[.97] ${
                    profileTab === 'posts'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Posts</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProfileTab('skills')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-all active:scale-[.97] ${
                    profileTab === 'skills'
                      ? 'bg-white text-[#FF6B00] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Skills ({profile.skillsCount ?? skills.length})</span>
                </button>
              </div>

              {profileTab === 'posts' && (
                <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`min-h-[34px] px-2 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-all active:scale-[.97] ${
                      viewMode === 'grid'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('feed')}
                    aria-label="Feed view"
                    className={`min-h-[34px] px-2 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-all active:scale-[.97] ${
                      viewMode === 'feed'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutList className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {profile.isSelf && (
              <button
                type="button"
                onClick={() => {
                  if (profileTab === 'skills') {
                    navigate('/skills');
                    return;
                  }
                  setEditingPost(null);
                  setCreatingPostOpen(true);
                }}
                aria-label={profileTab === 'skills' ? 'Open Skills' : 'New Post'}
                title={profileTab === 'skills' ? 'Open Skills' : 'New Post'}
                className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white hover:opacity-95 inline-flex items-center justify-center shrink-0 shadow-md shadow-orange-600/20 active:scale-[.95] transition-all"
              >
                {profileTab === 'skills' ? (
                  <Film className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {profileTab === 'skills' ? (
            skillsQuery.isLoading && skills.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 flex justify-center shadow-sm">
                <Loader2 className="w-6 h-6 animate-spin text-[#FF6B00]" />
              </div>
            ) : skills.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-sm">
                <Film className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-500">
                  {profile.isSelf
                    ? 'You have not uploaded any Skill videos yet. Tap the + button in the bottom bar to upload your first Skill.'
                    : 'No Skill videos uploaded yet.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {skills.map((reel) => (
                      <div
                        key={reel.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/skills/${encodeURIComponent(reel.id)}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/skills/${encodeURIComponent(reel.id)}`);
                          }
                        }}
                        className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-slate-900 border border-slate-200/90 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition-all"
                      >
                        <VideoThumbnail
                          videoUrl={reel.playbackUrl || reel.dataSaverUrl}
                          thumbnailUrl={reel.thumbnailUrl}
                          alt={reel.caption || `${reel.sportType} skill`}
                          maxWidth={480}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          fallbackClassName="bg-slate-900 text-slate-400"
                        />

                        <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-white flex items-center gap-1 pointer-events-none">
                          <Play className="w-3 h-3 fill-white" />
                        </div>

                        {profile.isSelf && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute top-1.5 left-1.5 flex items-center gap-1 z-10"
                          >
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmReel(reel)}
                              aria-label="Delete skill video"
                              title="Delete skill video"
                              className="w-7 h-7 rounded-lg bg-black/70 hover:bg-red-600 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-2 py-1.5 flex items-center justify-between gap-2 text-white text-[10px] font-bold">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {reel.viewsCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3 h-3 fill-white" />
                            {reel.likesCount}
                          </span>
                        </div>
                      </div>
                  ))}
                </div>

                {skillsQuery.hasNextPage && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      disabled={skillsQuery.isFetchingNextPage}
                      onClick={() => void skillsQuery.fetchNextPage()}
                      className="min-h-[38px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center gap-2 disabled:opacity-60 active:scale-[.97] transition-all shadow-sm"
                    >
                      {skillsQuery.isFetchingNextPage && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B00]" />
                      )}
                      <span>Load More Skills</span>
                    </button>
                  </div>
                )}
              </div>
            )
          ) : posts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-sm">
              <p className="text-xs text-slate-500">
                {profile.isSelf
                  ? 'You have not shared any posts yet.'
                  : 'No sports updates shared yet.'}
              </p>
              {profile.isSelf && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(null);
                    setCreatingPostOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold hover:opacity-95 shadow-md shadow-orange-600/20 active:scale-[.97] transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Share Your First Post</span>
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {posts.map((post) => {
                const firstMedia = post.mediaItems?.[0];
                const hasMultiple = (post.mediaItems?.length || 0) > 1;
                return (
                  <div
                    key={post.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setViewingPostId(post.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setViewingPostId(post.id);
                      }
                    }}
                    className="group relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-200/90 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition-all"
                  >
                    {firstMedia ? (
                      firstMedia.type === 'video' ? (
                        <VideoThumbnail
                          videoUrl={firstMedia.url}
                          thumbnailUrl={firstMedia.thumbnailUrl}
                          alt={post.caption || 'Video update thumbnail'}
                          maxWidth={480}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          fallbackClassName="bg-slate-900 text-slate-400"
                        />
                      ) : (
                        <AppImage
                          src={firstMedia.url}
                          alt={post.caption || 'Post media'}
                          variant="post"
                          maxWidth={480}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          fallbackClassName="bg-slate-900 text-slate-400"
                        />
                      )
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950 p-2.5 flex flex-col justify-between text-left">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-orange-400 truncate">
                          {post.sportType || post.category.replace(/_/g, ' ')}
                        </span>
                        <p className="text-[11px] font-medium text-white line-clamp-4 leading-snug">
                          {post.caption ||
                            post.linkedTournament?.name ||
                            post.linkedAcademy?.name ||
                            post.linkedTeam?.name ||
                            'Sports Update'}
                        </p>
                      </div>
                    )}

                    {(firstMedia?.type === 'video' || hasMultiple) && (
                      <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-white flex items-center gap-1 pointer-events-none">
                        {firstMedia?.type === 'video' ? (
                          <Film className="w-3 h-3" />
                        ) : (
                          <Layers className="w-3 h-3" />
                        )}
                      </div>
                    )}

                    {profile.isSelf && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-1.5 left-1.5 flex items-center gap-1 z-10"
                      >
                        <button
                          type="button"
                          onClick={() => setEditingPost(post)}
                          aria-label="Edit post"
                          title="Edit post"
                          className="w-7 h-7 rounded-lg bg-black/70 hover:bg-black text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmPost(post)}
                          aria-label="Delete post"
                          title="Delete post"
                          className="w-7 h-7 rounded-lg bg-black/70 hover:bg-red-600 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2 py-1.5 flex items-center gap-2.5 text-white text-[10px] font-bold opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3 h-3 fill-white" />
                        {post.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="w-3 h-3 fill-white" />
                        {post.commentsCount}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onToggleLike={handleToggleLike}
                  onToggleBookmark={handleToggleBookmark}
                  onOpenComments={(p) => setCommentsPost(p)}
                  onShare={handleShare}
                  onFollowAuthor={() => handleFollowToggle(true)}
                  onEdit={profile.isSelf ? (p) => setEditingPost(p) : undefined}
                  onDelete={profile.isSelf ? (p) => setDeleteConfirmPost(p) : undefined}
                  onReport={(p) =>
                    setReportTarget({
                      targetType: 'post',
                      targetId: p.id,
                      label: 'Update',
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Unfollow / Mute Action Sheet */}
      {unfollowSheetOpen && profile && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setUnfollowSheetOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 text-center space-y-2 border-b border-slate-100">
              <AppImage
                src={profile.avatarUrl}
                name={profile.name}
                alt={profile.name}
                variant="avatar"
                maxWidth={128}
                showSkeleton={false}
                className="w-12 h-12 rounded-2xl mx-auto font-bold text-base"
                fallbackClassName="bg-slate-900 text-white"
              />
              <p className="text-sm font-bold text-slate-900">
                {profile.username ? `@${profile.username}` : profile.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setUnfollowSheetOpen(false);
                handleMuteToggle();
              }}
              className="w-full min-h-[46px] px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center justify-center gap-2 transition-colors"
            >
              <VolumeX className="w-4 h-4 text-slate-500" />
              <span>{profile.isMutedByMe ? 'Unmute Updates' : 'Mute Updates'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleFollowToggle(true)}
              className="w-full min-h-[46px] px-4 text-sm font-bold text-red-600 hover:bg-red-50 border-b border-slate-100 flex items-center justify-center gap-2 transition-colors"
            >
              <UserMinus className="w-4 h-4" />
              <span>{t('follow.unfollow', 'Unfollow')}</span>
            </button>
            <button
              type="button"
              onClick={() => setUnfollowSheetOpen(false)}
              className="w-full min-h-[46px] px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              {t('common.cancel', 'Cancel')}
            </button>
          </div>
        </div>
      )}

      {/* Followers / Following Modal */}
      {listModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setListModal(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[75vh] flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-base text-slate-900">
                  {listModal === 'followers'
                    ? t('follow.followers', 'Followers')
                    : t('follow.following', 'Following')}
                </h3>
                {profile && (
                  <span className="text-xs font-semibold text-slate-500">
                    ({listModal === 'followers' ? profile.followersCount : profile.followingCount})
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label={t('common.cancel', 'Close')}
                onClick={() => setListModal(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isLoggedIn && profile && !profile.isSelf && listModal === 'following' && !loadingList && (
              <div
                className={`px-4 py-2 border-b text-xs font-semibold flex items-center justify-between gap-2 ${
                  listTargetFollowsMe
                    ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
                    : 'bg-amber-50/80 border-amber-100 text-amber-800'
                }`}
              >
                <span>
                  {listTargetFollowsMe
                    ? `${profile.username ? `@${profile.username}` : profile.name} · ${t('follow.followsYou', 'Follows you')}`
                    : t('follow.notFollowingYou', 'Not following you')}
                </span>
                <span className="text-[11px] font-medium opacity-80">
                  {listTargetFollowsMe
                    ? t('follow.pinnedAtTop', 'Pinned at top')
                    : `${profile.username ? `@${profile.username}` : profile.name} · ${t('follow.notFollowingYou', 'Not following you')}`}
                </span>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {loadingList ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-[#FF6B00]" />
                </div>
              ) : listUsers.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  {t('follow.noUsersYet', 'No users yet.')}
                </p>
              ) : (
                listUsers.map((u) => {
                  const isSelfRow = customerUser?.id === u.id;
                  const followStatus: 'NONE' | 'PENDING' | 'ACCEPTED' =
                    u.followStatus || (u.isFollowedByMe ? 'ACCEPTED' : 'NONE');
                  const isAcceptedFollow = followStatus === 'ACCEPTED';
                  const isPendingFollow = followStatus === 'PENDING';
                  const busyFollow = listFollowBusyId === u.id;
                  const busyRemove = listRemoveBusyId === u.id;
                  const isOwnFollowersModal = Boolean(profile?.isSelf && listModal === 'followers');
                  const isPinnedSelfRow = Boolean(
                    profile && !profile.isSelf && listModal === 'following' && isSelfRow && listTargetFollowsMe
                  );
                  return (
                    <div
                      key={u.id}
                      className={`flex items-center justify-between gap-2.5 p-2 rounded-xl transition-colors ${
                        isPinnedSelfRow
                          ? 'bg-emerald-50/75 border border-emerald-200'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <Link
                        to={u.username ? `/u/${encodeURIComponent(u.username)}` : `/users/${u.id}`}
                        onClick={() => setListModal(null)}
                        className="flex items-center gap-3 min-w-0 flex-1"
                      >
                        <AppImage
                          src={u.avatarUrl}
                          name={u.name}
                          alt={u.name}
                          variant="avatar"
                          maxWidth={96}
                          showSkeleton={false}
                          className="w-9 h-9 rounded-xl shrink-0 text-xs font-bold"
                          fallbackClassName="bg-slate-900 text-white"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-bold text-slate-900 truncate">{u.name}</p>
                            {isPinnedSelfRow && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-[10px] font-bold text-emerald-700 shrink-0">
                                {t('follow.youFollowsYou', 'You · Follows you')}
                              </span>
                            )}
                            {!isSelfRow && !isOwnFollowersModal && u.followsMe && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600 shrink-0">
                                {t('follow.followsYou', 'Follows you')}
                              </span>
                            )}
                          </div>
                          {u.username && (
                            <p className="text-xs font-mono text-slate-500 truncate">
                              @{u.username}
                            </p>
                          )}
                        </div>
                      </Link>
                      {isOwnFollowersModal && !isSelfRow ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isAcceptedFollow && (
                            <button
                              type="button"
                              disabled={busyFollow || busyRemove}
                              onClick={() => handleToggleListUserFollow(u)}
                              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-all active:scale-[.97] ${
                                isPendingFollow
                                  ? 'border border-amber-300 bg-amber-50 text-amber-800'
                                  : 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm'
                              }`}
                            >
                              {busyFollow
                                ? '...'
                                : isPendingFollow
                                  ? t('follow.requested', 'Requested')
                                  : t('follow.followBack', 'Follow Back')}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyRemove || busyFollow}
                            onClick={() => handleRemoveFollower(u)}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold border border-red-200 bg-red-50/70 text-red-600 hover:bg-red-100 shrink-0 transition-all active:scale-[.97] disabled:opacity-50"
                          >
                            {busyRemove ? '...' : t('follow.remove', 'Remove')}
                          </button>
                        </div>
                      ) : customerUser && !isSelfRow ? (
                        <button
                          type="button"
                          disabled={busyFollow}
                          onClick={() => handleToggleListUserFollow(u)}
                          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold shrink-0 transition-all active:scale-[.97] ${
                            isAcceptedFollow
                              ? 'border border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                              : isPendingFollow
                                ? 'border border-amber-300 bg-amber-50 text-amber-800'
                                : 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm'
                          }`}
                        >
                          {busyFollow
                            ? '...'
                            : isAcceptedFollow
                              ? t('follow.unfollow', 'Unfollow')
                              : isPendingFollow
                                ? t('follow.requested', 'Requested')
                                : u.followsMe
                                  ? t('follow.followBack', 'Follow Back')
                                  : t('follow.follow', 'Follow')}
                        </button>
                      ) : u.favoriteSport ? (
                        <span className="text-[11px] font-semibold text-[#FF6B00] shrink-0">
                          {u.favoriteSport}
                        </span>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Post Confirmation Modal */}
      {deleteConfirmPost && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingPost) setDeleteConfirmPost(null);
          }}
          className="fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">Delete Post?</h3>
              <p className="text-xs text-slate-500 mt-1">
                This will permanently remove the post and its uploaded media.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingPost}
                onClick={() => setDeleteConfirmPost(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all active:scale-[.97]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingPost}
                onClick={handleConfirmDeletePost}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-1.5 transition-all active:scale-[.97]"
              >
                {deletingPost && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Skill Confirmation Modal */}
      {deleteConfirmReel && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingReel) setDeleteConfirmReel(null);
          }}
          className="fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">
                Delete Skill Video?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                This will permanently remove the Skill video from your profile and feed.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingReel}
                onClick={() => setDeleteConfirmReel(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all active:scale-[.97]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingReel}
                onClick={() => void handleConfirmDeleteReel()}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-1.5 transition-all active:scale-[.97]"
              >
                {deletingReel && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <CreatePostModal
        open={creatingPostOpen || Boolean(editingPost)}
        editingPost={editingPost}
        onClose={() => {
          setCreatingPostOpen(false);
          setEditingPost(null);
        }}
        onSaved={(saved, mode) => {
          if (mode === 'create') {
            setPosts((prev) => [saved, ...prev]);
            setProfile((prev) =>
              prev ? { ...prev, postsCount: prev.postsCount + 1 } : prev
            );
            showToast('Post published.');
          } else {
            setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
            showToast('Post updated.');
          }
        }}
      />

      <PostViewerModal
        open={Boolean(viewingPostId)}
        postId={viewingPostId}
        onEditPost={profile.isSelf ? (p) => setEditingPost(p) : undefined}
        onDeletePost={profile.isSelf ? (p) => setDeleteConfirmPost(p) : undefined}
        onClose={() => setViewingPostId(null)}
      />

      <EditAccountProfileModal
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        onSaved={async (msg, savedUsername) => {
          showToast(msg);
          await refreshCustomer();
          if (savedUsername && username && savedUsername !== username.toLowerCase()) {
            navigate(`/u/${encodeURIComponent(savedUsername)}`, { replace: true });
          } else {
            await loadProfile();
          }
        }}
      />

      <MediaLightboxModal
        open={avatarLightboxOpen && Boolean(profile.avatarUrl)}
        items={
          profile.avatarUrl ? [{ url: profile.avatarUrl, caption: profile.name }] : []
        }
        title={profile.name}
        onClose={() => setAvatarLightboxOpen(false)}
      />

      <CommentsSheetModal
        open={Boolean(commentsPost)}
        postId={commentsPost?.id || ''}
        postAuthorId={commentsPost?.authorUserId || ''}
        onClose={() => setCommentsPost(null)}
        onCommentsCountChange={(count) => {
          if (!commentsPost) return;
          setPosts((prev) =>
            prev.map((p) => (p.id === commentsPost.id ? { ...p, commentsCount: count } : p))
          );
        }}
      />

      <ShareContentModal
        open={Boolean(sharingPost)}
        payload={sharingPost ? { mode: 'post', post: sharingPost } : null}
        onClose={() => setSharingPost(null)}
        onShared={(info) => {
          if (typeof info?.sharesCount === 'number' && sharingPost) {
            setPosts((prev) =>
              prev.map((p) =>
                p.id === sharingPost.id ? { ...p, sharesCount: info.sharesCount! } : p
              )
            );
          }
        }}
      />

      <ReportContentModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitted={(msg) => showToast(msg)}
      />

      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-slate-700 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import {
  Ban,
  Camera,
  Check,
  Clock,
  Eye,
  Film,
  Flag,
  Heart,
  ImagePlus,
  Layers,
  LayoutGrid,
  LayoutList,
  Loader2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  PlusCircle,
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
import { Capacitor } from '@capacitor/core';
import {
  communityService,
  type FollowUserItem,
  type PublicUserProfile,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { authService } from '../../services/auth/authService.ts';
import {
  reelService,
  type ReelItem,
  type ReelsFeedPage,
} from '../../services/community/reelService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';
import { PostCard } from '../../components/community/PostCard.tsx';
import { CommentsSheetModal } from '../../components/community/CommentsSheetModal.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import { StoryHighlightsRow } from '../../components/community/StoryHighlightsRow.tsx';
import { StorySettingsModal } from '../../components/community/StorySettingsModal.tsx';
import { shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import { buildUserProfileUrl } from '../../utils/shareUrl.ts';
import { normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';
import { invalidateCachedImageUrl } from '../../utils/imageCache.ts';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';
import { CreatePostModal } from '../../components/community/CreatePostModal.tsx';
import { PostViewerModal } from '../../components/community/PostViewerModal.tsx';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
import { ImageCropEditModal } from '../../components/community/ImageCropEditModal.tsx';
import { InAppGalleryPickerModal } from '../../components/mediaPicker/InAppGalleryPickerModal.tsx';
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
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import kabaddiBannerImg from '../../assets/images/player_card_kabaddi_1797860701866.jpg';
import cricketBannerImg from '../../assets/images/player_card_cricket_1797860700148.jpg';
import footballBannerImg from '../../assets/images/player_card_football_clean_1797860812873.jpg';
import volleyballBannerImg from '../../assets/images/player_card_volleyball_clean_1797860811151.jpg';
import defaultStadiumBannerImg from '../../assets/images/profile_stadium_banner_1797852696116.jpg';

function getDefaultSportBanner(sport?: string): string {
  const s = String(sport || '').trim().toLowerCase();
  if (s.includes('kabaddi')) return kabaddiBannerImg;
  if (s.includes('cricket')) return cricketBannerImg;
  if (s.includes('football') || s.includes('soccer')) return footballBannerImg;
  if (s.includes('volleyball')) return volleyballBannerImg;
  return defaultStadiumBannerImg;
}

type PostsFeedPage = Awaited<ReturnType<typeof communityService.listPosts>>;

export function UserProfilePage() {
  const { username, id } = useParams<{ username?: string; id?: string }>();
  const identifier = username || id || '';
  const navigate = useNavigate();
  const { customerUser, refreshCustomer, updateCustomerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isLoggedIn = Boolean(customerUser);

  const profileQuery = useUserProfileQuery(identifier, Boolean(identifier));
  const profile = profileQuery.data ?? null;
  const [coverGalleryOpen, setCoverGalleryOpen] = useState(false);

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
  const [cancelRequestSheetOpen, setCancelRequestSheetOpen] = useState(false);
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
  const [coverLightboxOpen, setCoverLightboxOpen] = useState(false);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverMenuOpen, setCoverMenuOpen] = useState(false);
  const coverMenuRef = useRef<HTMLDivElement>(null);
  useOutsideClick(coverMenuRef, coverMenuOpen, () => setCoverMenuOpen(false));

  const [commentsPost, setCommentsPost] = useState<SocialPostData | null>(null);
  const [sharingPost, setSharingPost] = useState<SocialPostData | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [storySettingsOpen, setStorySettingsOpen] = useState(false);
  const [highlightsRefreshKey, setHighlightsRefreshKey] = useState(0);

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
    if (!skipConfirm && profile.followStatus === 'PENDING') {
      setCancelRequestSheetOpen(true);
      return;
    }
    const mode: 'follow' | 'unfollow' | 'cancel' =
      profile.followStatus === 'ACCEPTED'
        ? 'unfollow'
        : profile.followStatus === 'PENDING'
          ? 'cancel'
          : 'follow';
    setUnfollowSheetOpen(false);
    setCancelRequestSheetOpen(false);
    setFollowBusy(true);
    try {
      const res = await communityService.toggleFollowUser(profile.id, mode);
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
        showToast(
          mode === 'cancel'
            ? 'Follow request cancelled.'
            : `Unfollowed ${profile.username ? `@${profile.username}` : profile.name}.`
        );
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

  function handleCoverFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    setCoverMenuOpen(false);
    if (!file) return;
    setPendingCoverFile(file);
  }

  async function handleNativeCoverPick(source: 'CAMERA' | 'PHOTOS') {
    setCoverMenuOpen(false);
    if (source === 'PHOTOS') {
      setCoverGalleryOpen(true);
      return;
    }
    try {
      const file = await pickNativeImageAsFile({
        source: 'CAMERA',
        quality: 90,
        fileNamePrefix: 'cover',
      });
      if (file) setPendingCoverFile(file);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  async function handleSaveCroppedCover(file: File) {
    if (!profile?.isSelf) return;
    setUploadingCover(true);
    try {
      const prevCoverUrl = profile.coverPhotoUrl || '';
      const normalized = await normalizeImageFileForUpload(file, 1600, 0.9);
      const uploaded = await communityService.uploadMedia(normalized, 'avatar');
      const updatedUser = await authService.updateCustomerProfile({
        coverPhotoUrl: uploaded.url,
      });
      if (prevCoverUrl && prevCoverUrl !== updatedUser.coverPhotoUrl) {
        invalidateCachedImageUrl(prevCoverUrl);
      }
      updateCustomerUser(updatedUser);
      setProfile((prev) =>
        prev ? { ...prev, coverPhotoUrl: updatedUser.coverPhotoUrl || uploaded.url } : prev
      );
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      showToast('Cover photo updated.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to upload cover photo.'));
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleRemoveCoverPhoto() {
    if (!profile?.isSelf) return;
    setCoverMenuOpen(false);
    setUploadingCover(true);
    try {
      const prevCoverUrl = profile.coverPhotoUrl || '';
      const updatedUser = await authService.updateCustomerProfile({
        coverPhotoUrl: '',
      });
      if (prevCoverUrl) {
        invalidateCachedImageUrl(prevCoverUrl);
      }
      updateCustomerUser(updatedUser);
      setProfile((prev) => (prev ? { ...prev, coverPhotoUrl: '' } : prev));
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      showToast('Cover photo reset.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to remove cover photo.'));
    } finally {
      setUploadingCover(false);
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
        </div>
      </div>
    );
  }

  const hasCustomCover = Boolean(profile.coverPhotoUrl);
  const displaySport =
    profile.favoriteSport ||
    profile.linkedPlayerProfile?.sportType ||
    profile.teams?.[0]?.sportType ||
    '';
  const bannerImageSrc = hasCustomCover
    ? profile.coverPhotoUrl!
    : getDefaultSportBanner(displaySport);

  return (
    <div className="relative w-full max-w-3xl mx-auto px-3 sm:px-5 py-3 sm:py-5 space-y-3.5 sm:space-y-4 pb-24">
      {/* Unified Profile Hero Card */}
      <div
        className={`rounded-[24px] overflow-hidden border shadow-[0_10px_30px_rgba(15,23,42,0.08)] ${
          isDarkArena
            ? 'bg-[#0F172A] border-slate-800'
            : 'bg-white border-slate-200/80'
        }`}
      >
        {/* Dark Athletic Cover Banner */}
        <div className="relative">
          <div className="relative h-[168px] sm:h-[205px] w-full overflow-hidden bg-[#0A1633]">
            {hasCustomCover ? (
              <AppImage
                src={bannerImageSrc}
                alt={`${profile.name} cover`}
                variant="generic"
                maxWidth={1280}
                showSkeleton={false}
                loading="eager"
                className="w-full h-full"
                imgClassName="w-full h-full object-cover object-center"
                fallbackClassName="bg-[#0A1633]"
              />
            ) : (
              <img
                src={bannerImageSrc}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover object-center opacity-85"
              />
            )}

            {/* Navy Athletic Scrim + Diagonal Orange Swoosh Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071127]/90 via-[#0C1B3D]/55 to-[#071127]/40"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060E22]/95 via-transparent to-[#060E22]/25"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 right-6 w-56 h-24 rotate-[-16deg] bg-gradient-to-r from-transparent via-[#FF6B00]/30 to-[#FF8A1F]/45 blur-xl"
            />

            {/* Name + @username + Sport Pill inside banner */}
            <div className="absolute left-[112px] sm:left-[132px] right-4 bottom-3.5 sm:bottom-4 z-10 min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-display text-lg sm:text-2xl font-extrabold text-white tracking-tight truncate drop-shadow-sm leading-tight">
                  {profile.name}
                </h1>
                {profile.isPrivateProfile && (
                  <Lock className="w-3.5 h-3.5 text-white/80 shrink-0" aria-label="Private profile" />
                )}
              </div>
              {profile.username && (
                <p className="text-xs sm:text-sm font-medium text-slate-200/90 truncate leading-none">
                  @{profile.username}
                </p>
              )}
              {displaySport && (
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF4E8] text-[#EA580C] text-[11px] font-bold shadow-xs">
                    <Users className="w-3 h-3 shrink-0" />
                    <span>{displaySport}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Own Profile Cover Upload / Crop Button */}
            {profile.isSelf && (
              <div ref={coverMenuRef} className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20">
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => setCoverMenuOpen((v) => !v)}
                  aria-label="Edit cover photo"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/55 hover:bg-slate-950/75 text-white text-[11px] font-bold border border-white/25 backdrop-blur-md transition-all active:scale-[.96] disabled:opacity-60 cursor-pointer"
                >
                  {uploadingCover ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{hasCustomCover ? 'Edit Cover' : 'Add Cover'}</span>
                </button>

                {coverMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-white border border-slate-200 shadow-2xl py-1 text-xs font-semibold text-slate-800 overflow-hidden z-30">
                    {Capacitor.isNativePlatform() ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleNativeCoverPick('CAMERA')}
                          className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#FF6B00]" />
                          <span>Take Cover Photo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleNativeCoverPick('PHOTOS')}
                          className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-[#FF6B00]" />
                          <span>Choose from Gallery</span>
                        </button>
                      </>
                    ) : (
                      <label className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5 text-[#FF6B00]" />
                        <span>{hasCustomCover ? 'Upload New Cover' : 'Upload Cover Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCoverFileInput}
                          className="hidden"
                        />
                      </label>
                    )}
                    {hasCustomCover && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setCoverMenuOpen(false);
                            setCoverLightboxOpen(true);
                          }}
                          className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>View Cover</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveCoverPhoto()}
                          className="w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Reset to Default</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Square-rounded Overlapping Avatar matching reference */}
          <div className="absolute left-4 sm:left-5 -bottom-7 sm:-bottom-8 z-20">
            <div className="relative">
              {profile.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setAvatarLightboxOpen(true)}
                  aria-label="View profile photo"
                  title="View profile photo"
                  className={`w-[84px] h-[84px] sm:w-[98px] sm:h-[98px] rounded-[20px] overflow-hidden border-[3.5px] shadow-[0_8px_22px_rgba(15,23,42,0.22)] hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition ${
                    isDarkArena ? 'border-[#0F172A] bg-[#0A1428]' : 'border-white bg-[#0A1428]'
                  }`}
                >
                  <AppImage
                    src={profile.avatarUrl}
                    name={profile.name}
                    alt={profile.name}
                    variant="avatar"
                    maxWidth={240}
                    showSkeleton={false}
                    loading="eager"
                    className="w-full h-full font-display text-3xl font-extrabold"
                    fallbackClassName="bg-[#0A1428] text-white"
                  />
                </button>
              ) : (
                <div
                  className={`w-[84px] h-[84px] sm:w-[98px] sm:h-[98px] rounded-[20px] border-[3.5px] shadow-[0_8px_22px_rgba(15,23,42,0.22)] flex items-center justify-center bg-[#0A1428] ${
                    isDarkArena ? 'border-[#0F172A]' : 'border-white'
                  }`}
                >
                  <span className="font-display text-3xl sm:text-4xl font-extrabold text-white select-none">
                    {(profile.name || 'M').trim().charAt(0).toUpperCase()}
                  </span>
                </div>
              )}

              {profile.isSelf && (
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(true)}
                  aria-label="Change profile photo"
                  className={`w-7 h-7 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white border-2 flex items-center justify-center shadow-md absolute -bottom-1 -right-1 transition-all active:scale-[.94] cursor-pointer ${
                    isDarkArena ? 'border-[#0F172A]' : 'border-white'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Profile Details Body */}
        <div className="px-4 sm:px-5 pt-10 sm:pt-11 pb-4 sm:pb-5 space-y-3.5">
          {/* Action Row: Left status pill + Right action buttons */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              {profile.isSelf ? (
                <span className="px-3 py-1 rounded-full bg-[#FFF4E8] border border-orange-200/80 text-[11px] font-bold text-[#EA580C]">
                  My Profile
                </span>
              ) : profile.isMutual ? (
                <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700">
                  {t('follow.mutual', 'Mutual')}
                </span>
              ) : profile.followsMe ? (
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                    isDarkArena
                      ? 'bg-slate-800 border-slate-700 text-slate-200'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  {t('follow.followsYou', 'Follows you')}
                </span>
              ) : isLoggedIn && !profile.isBlockedByMe && !profile.hasBlockedMe ? (
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                    isDarkArena
                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                      : 'bg-slate-100 border-slate-200 text-slate-500'
                  }`}
                >
                  {t('follow.notFollowingYou', 'Not following you')}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-nowrap ml-auto">
              {profile.isSelf ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditProfileOpen(true)}
                    className={`min-h-[38px] px-3.5 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 active:scale-[.96] transition-all cursor-pointer ${
                      isDarkArena
                        ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareProfile}
                    aria-label="Share profile"
                    title="Share profile"
                    className={`w-[38px] h-[38px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-[.95] transition-all cursor-pointer ${
                      isDarkArena
                        ? 'border-slate-700 bg-slate-800 text-[#FF8A1F] hover:bg-slate-700'
                        : 'border-orange-200 bg-white text-[#EA580C] hover:bg-orange-50'
                    }`}
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </>
              ) : profile.isBlockedByMe ? (
                <button
                  type="button"
                  onClick={handleBlockToggle}
                  className="min-h-[38px] px-4 rounded-full bg-slate-900 text-white text-xs font-bold whitespace-nowrap active:scale-[.97] transition-all"
                >
                  Unblock User
                </button>
              ) : !profile.hasBlockedMe ? (
                <>
                  <button
                    type="button"
                    disabled={followBusy}
                    onClick={() => handleFollowToggle(false)}
                    className={`min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-[.97] cursor-pointer ${
                      profile.followStatus === 'ACCEPTED'
                        ? isDarkArena
                          ? 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                          : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                        : profile.followStatus === 'PENDING'
                          ? 'border border-amber-300 bg-amber-50 text-amber-800'
                          : 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/25'
                    }`}
                  >
                    {followBusy ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>
                          {profile.followStatus === 'ACCEPTED'
                            ? t('follow.following', 'Following')
                            : profile.followStatus === 'PENDING'
                              ? t('follow.requested', 'Requested')
                              : profile.followsMe
                                ? t('follow.followBack', 'Follow Back')
                                : t('follow.follow', 'Follow')}
                        </span>
                      </>
                    ) : profile.followStatus === 'ACCEPTED' ? (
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
                      className={`w-[38px] h-[38px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-[.96] transition-all cursor-pointer ${
                        isDarkArena
                          ? 'border-slate-700 bg-slate-800 hover:bg-slate-700'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4 text-[#FF6B00]" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleShareProfile}
                    aria-label="Share profile"
                    title="Share profile"
                    className={`w-[38px] h-[38px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-[.96] transition-all cursor-pointer ${
                      isDarkArena
                        ? 'border-slate-700 bg-slate-800 hover:bg-slate-700'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <Share2 className="w-4 h-4 text-[#FF6B00]" />
                  </button>

                  {customerUser && (
                    <div ref={menuRef} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setMenuOpen((p) => !p)}
                        aria-label="More user actions"
                        className={`w-[38px] h-[38px] rounded-xl border flex items-center justify-center active:scale-[.96] transition-all cursor-pointer ${
                          isDarkArena
                            ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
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
            <p
              className={`text-xs sm:text-sm whitespace-pre-line leading-relaxed ${
                isDarkArena ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {profile.bio}
            </p>
          )}

          {/* 4-Column Tinted Stats Bar matching reference */}
          {!profile.hasBlockedMe && !profile.isBlockedByMe && (
            <div className="grid grid-cols-4 gap-2 text-center">
              <button
                type="button"
                disabled={!profile.canViewContent}
                onClick={() => setProfileTab('posts')}
                className={`py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${
                  profileTab === 'posts'
                    ? isDarkArena
                      ? 'bg-orange-500/15 border-orange-500/40'
                      : 'bg-[#FFF5EC] border-[#FCD9BC]'
                    : isDarkArena
                      ? 'bg-slate-800/70 border-slate-700/80 hover:bg-slate-800'
                      : 'bg-[#F8FAFC] border-slate-100 hover:bg-slate-100'
                }`}
              >
                <p
                  className={`font-display text-lg font-extrabold leading-tight tabular-nums ${
                    isDarkArena ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {profile.postsCount}
                </p>
                <p
                  className={`text-[11px] font-semibold mt-0.5 ${
                    profileTab === 'posts'
                      ? 'text-[#EA580C]'
                      : isDarkArena
                        ? 'text-slate-400'
                        : 'text-slate-500'
                  }`}
                >
                  Posts
                </p>
              </button>
              <button
                type="button"
                disabled={!profile.canViewContent}
                onClick={() => setProfileTab('skills')}
                className={`py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${
                  profileTab === 'skills'
                    ? isDarkArena
                      ? 'bg-orange-500/15 border-orange-500/40'
                      : 'bg-[#FFF5EC] border-[#FCD9BC]'
                    : isDarkArena
                      ? 'bg-slate-800/70 border-slate-700/80 hover:bg-slate-800'
                      : 'bg-[#F8FAFC] border-slate-100 hover:bg-slate-100'
                }`}
              >
                <p
                  className={`font-display text-lg font-extrabold leading-tight tabular-nums ${
                    isDarkArena ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {profile.skillsCount ?? skills.length}
                </p>
                <p
                  className={`text-[11px] font-semibold mt-0.5 ${
                    profileTab === 'skills'
                      ? 'text-[#EA580C]'
                      : isDarkArena
                        ? 'text-slate-400'
                        : 'text-slate-500'
                  }`}
                >
                  Skills
                </p>
              </button>
              <button
                type="button"
                disabled={!profile.canViewContent}
                onClick={() => openFollowList('followers')}
                className={`py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${
                  isDarkArena
                    ? 'bg-slate-800/70 border-slate-700/80 hover:bg-slate-800'
                    : 'bg-[#F8FAFC] border-slate-100 hover:bg-slate-100'
                }`}
              >
                <p
                  className={`font-display text-lg font-extrabold leading-tight tabular-nums ${
                    isDarkArena ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {profile.followersCount}
                </p>
                <p
                  className={`text-[11px] font-semibold mt-0.5 ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Followers
                </p>
              </button>
              <button
                type="button"
                disabled={!profile.canViewContent}
                onClick={() => openFollowList('following')}
                className={`py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${
                  isDarkArena
                    ? 'bg-slate-800/70 border-slate-700/80 hover:bg-slate-800'
                    : 'bg-[#F8FAFC] border-slate-100 hover:bg-slate-100'
                }`}
              >
                <p
                  className={`font-display text-lg font-extrabold leading-tight tabular-nums ${
                    isDarkArena ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {profile.followingCount}
                </p>
                <p
                  className={`text-[11px] font-semibold mt-0.5 ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Following
                </p>
              </button>
            </div>
          )}

          {/* Soft Mint Verified Player Banner */}
          {profile.canViewContent && profile.linkedPlayerProfile && (
            <Link
              to={
                profile.linkedPlayerProfile.uniquePlayerId
                  ? `/players/id/${encodeURIComponent(profile.linkedPlayerProfile.uniquePlayerId)}`
                  : `/players/${profile.linkedPlayerProfile.id}`
              }
              className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border transition-colors ${
                isDarkArena
                  ? 'bg-emerald-950/50 border-emerald-700/60 hover:bg-emerald-950/70'
                  : 'bg-[#ECFDF5] border-[#BBEFD7] hover:bg-[#E1FAEE]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs sm:text-sm font-extrabold truncate ${
                      isDarkArena ? 'text-emerald-200' : 'text-[#065F46]'
                    }`}
                  >
                    Verified Player · {profile.linkedPlayerProfile.fullName}
                  </p>
                  {profile.linkedPlayerProfile.uniquePlayerId && (
                    <p
                      className={`text-[11px] font-mono font-semibold ${
                        isDarkArena ? 'text-emerald-400' : 'text-[#047857]'
                      }`}
                    >
                      ID: {profile.linkedPlayerProfile.uniquePlayerId}
                    </p>
                  )}
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0 shadow-xs">
                View →
              </span>
            </Link>
          )}

          {/* Teams Section */}
          {profile.canViewContent && profile.teams.length > 0 && (
            <div className="space-y-2 pt-0.5">
              <p
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-400'
                }`}
              >
                Teams
              </p>
              <div className="flex flex-wrap gap-1.5">
                {profile.teams.map((tm) => (
                  <Link
                    key={tm.id}
                    to={`/teams/${tm.id}`}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      isDarkArena
                        ? 'border-slate-700 bg-slate-800 text-slate-100 hover:border-[#FF6B00]'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#FF6B00]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    <span>{tm.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Story Highlights Strip */}
          {!profile.hasBlockedMe && !profile.isBlockedByMe && profile.canViewContent && (
            <StoryHighlightsRow
              userId={profile.id}
              isOwner={Boolean(profile.isSelf)}
              isLoggedIn={Boolean(customerUser)}
              refreshKey={highlightsRefreshKey}
              onAddNew={() => setStorySettingsOpen(true)}
            />
          )}
        </div>
      </div>

      {/* Posts / Skills Content */}
      {!profile.canViewContent ? (
        <div
          className={`border rounded-[24px] p-8 text-center space-y-2 shadow-sm ${
            isDarkArena ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200/80'
          }`}
        >
          <Lock className="w-7 h-7 text-slate-400 mx-auto" />
          <h2
            className={`font-display font-bold text-base ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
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
        <div className="space-y-3.5">
          {/* Floating Tabs Bar matching reference */}
          <div
            className={`flex items-center justify-between gap-2 border rounded-[20px] px-3 py-2.5 shadow-[0_4px_16px_rgba(15,23,42,0.05)] ${
              isDarkArena ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200/80'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setProfileTab('posts')}
                className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all active:scale-[.97] cursor-pointer ${
                  profileTab === 'posts'
                    ? 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/25'
                    : isDarkArena
                      ? 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Posts</span>
              </button>
              <button
                type="button"
                onClick={() => setProfileTab('skills')}
                className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all active:scale-[.97] cursor-pointer whitespace-nowrap ${
                  profileTab === 'skills'
                    ? 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/25'
                    : isDarkArena
                      ? 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Skills ({profile.skillsCount ?? skills.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {profileTab === 'posts' && (
                <div
                  className={`inline-flex items-center gap-0.5 p-0.5 rounded-xl border ${
                    isDarkArena
                      ? 'bg-slate-800 border-slate-700'
                      : 'bg-slate-100 border-slate-200/80'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`min-h-[32px] min-w-[32px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center transition-all active:scale-[.97] cursor-pointer ${
                      viewMode === 'grid'
                        ? isDarkArena
                          ? 'bg-slate-700 text-white shadow-xs'
                          : 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('feed')}
                    aria-label="Feed view"
                    className={`min-h-[32px] min-w-[32px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center transition-all active:scale-[.97] cursor-pointer ${
                      viewMode === 'feed'
                        ? isDarkArena
                          ? 'bg-slate-700 text-white shadow-xs'
                          : 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <LayoutList className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {profile.isSelf && ((profileTab === 'posts' && posts.length > 0) || (profileTab === 'skills' && skills.length > 0)) && (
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
                  className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white hover:opacity-95 inline-flex items-center justify-center shrink-0 shadow-sm shadow-orange-600/20 active:scale-[.95] transition-all cursor-pointer"
                >
                  {profileTab === 'skills' ? <Film className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </button>
              )}
            </div>
          </div>

          {profileTab === 'skills' ? (
            skillsQuery.isLoading && skills.length === 0 ? (
              <div
                className={`border rounded-[24px] p-12 flex justify-center shadow-sm ${
                  isDarkArena ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200/80'
                }`}
              >
                <Loader2 className="w-6 h-6 animate-spin text-[#FF6B00]" />
              </div>
            ) : skills.length === 0 ? (
              <div
                className={`border rounded-[24px] px-6 py-12 text-center space-y-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.04)] ${
                  isDarkArena ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200/80'
                }`}
              >
                <div className="w-16 h-16 rounded-[22px] bg-[#FFF2E5] mx-auto flex items-center justify-center">
                  <Film className="w-8 h-8 text-[#FF6B00]" />
                </div>
                <div className="space-y-1">
                  <h3
                    className={`font-display text-base font-extrabold ${
                      isDarkArena ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    No skill videos yet
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto">
                    {profile.isSelf
                      ? 'Showcase your best highlights and drills to build your athlete profile.'
                      : 'No skill videos uploaded yet.'}
                  </p>
                </div>
                {profile.isSelf && (
                  <button
                    type="button"
                    onClick={() => navigate('/skills')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border-2 border-[#FF6B00] text-[#EA580C] hover:bg-orange-50 text-xs sm:text-sm font-bold active:scale-[.97] transition-all cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Upload Your First Skill</span>
                  </button>
                )}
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
            <div
              className={`border rounded-[24px] px-6 py-9 sm:py-11 text-center shadow-[0_4px_18px_rgba(15,23,42,0.05)] ${
                isDarkArena ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="mx-auto w-[132px] h-[92px] flex items-center justify-center mb-2.5 select-none">
                <svg
                  viewBox="0 0 140 96"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <clipPath id="empty-posts-inner-photo">
                      <rect x="46" y="30" width="46" height="36" rx="4" />
                    </clipPath>
                  </defs>
                  {/* Soft warm peach oval backdrop */}
                  <ellipse
                    cx="63"
                    cy="52"
                    rx="48"
                    ry="33"
                    transform="rotate(-11 63 52)"
                    fill={isDarkArena ? 'rgba(255, 107, 0, 0.14)' : '#FBEFE4'}
                  />
                  {/* Back tilted photo frame */}
                  <g transform="translate(53 51) rotate(-20)">
                    <rect
                      x="-22"
                      y="-20"
                      width="44"
                      height="38"
                      rx="6"
                      fill={isDarkArena ? '#1E293B' : '#FFFFFF'}
                      stroke={isDarkArena ? '#94A3B8' : '#5E6C80'}
                      strokeWidth="2.1"
                    />
                    <rect
                      x="-17"
                      y="-15"
                      width="34"
                      height="28"
                      rx="3"
                      fill={isDarkArena ? '#0F172A' : '#E8EDF3'}
                    />
                  </g>
                  {/* Front photo frame with mountains and orange sun */}
                  <g transform="translate(69 48) rotate(-5)">
                    <rect
                      x="-29"
                      y="-24"
                      width="58"
                      height="48"
                      rx="7"
                      fill={isDarkArena ? '#1E293B' : '#FFFFFF'}
                      stroke={isDarkArena ? '#CBD5E1' : '#526074'}
                      strokeWidth="2.4"
                    />
                    <g transform="translate(-69 -48)">
                      <rect
                        x="46"
                        y="30"
                        width="46"
                        height="36"
                        rx="4"
                        fill={isDarkArena ? '#0F172A' : '#F4F6FA'}
                      />
                      <g clipPath="url(#empty-posts-inner-photo)">
                        {/* Bright orange sun dot */}
                        <circle cx="80" cy="41" r="4.5" fill="#FF6B00" />
                        {/* Layered slate mountains */}
                        <path
                          d="M44 68L61 44C62.2 42.3 64.8 42.3 66 44L76 58L82 50C83.2 48.5 85.4 48.6 86.5 50.1L95 68H44Z"
                          fill={isDarkArena ? '#64748B' : '#6A788C'}
                        />
                      </g>
                    </g>
                  </g>
                  {/* Three orange burst lines at top-right */}
                  <path
                    d="M99 17L102 8"
                    stroke="#FF6B00"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M106 23L114 16"
                    stroke="#FF6B00"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M111 32L120 30"
                    stroke="#FF6B00"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <h3
                className={`font-display text-[19px] sm:text-[20px] font-extrabold tracking-tight ${
                  isDarkArena ? 'text-white' : 'text-[#0F172A]'
                }`}
              >
                No sports updates yet
              </h3>
              <p
                className={`mt-1 text-[13.5px] sm:text-sm max-w-xs mx-auto ${
                  isDarkArena ? 'text-slate-400' : 'text-[#64748B]'
                }`}
              >
                {profile.isSelf
                  ? "You haven't shared any posts yet."
                  : `${profile.name} hasn't shared any posts yet.`}
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => {
                    if (!customerUser) {
                      navigate('/login');
                      return;
                    }
                    setEditingPost(null);
                    setCreatingPostOpen(true);
                  }}
                  className={`inline-flex items-center justify-center gap-2 min-w-[235px] px-6 py-2.5 rounded-full border-[1.5px] text-[14px] font-bold tracking-tight active:scale-[.97] transition-all cursor-pointer ${
                    isDarkArena
                      ? 'border-[#FF6B00] bg-transparent hover:bg-[#FF6B00]/10 text-[#FF8A3D]'
                      : 'border-[#F97316] bg-white hover:bg-orange-50 text-[#EA580C]'
                  }`}
                >
                  <PlusCircle
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isDarkArena ? 'text-[#FF8A3D]' : 'text-[#F97316]'
                    }`}
                    strokeWidth={2}
                  />
                  <span>Create Your First Post</span>
                </button>
              </div>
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

      {/* Cancel Pending Follow Request Sheet */}
      {cancelRequestSheetOpen && profile && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCancelRequestSheetOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 text-center space-y-1.5 border-b border-slate-100">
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
                Cancel follow request to {profile.username ? `@${profile.username}` : profile.name}?
              </p>
              <p className="text-xs text-slate-500">
                If you change your mind later, you will need to request to follow again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleFollowToggle(true)}
              className="w-full min-h-[46px] px-4 text-sm font-bold text-red-600 hover:bg-red-50 border-b border-slate-100 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserMinus className="w-4 h-4" />
              <span>Cancel Request</span>
            </button>
            <button
              type="button"
              onClick={() => setCancelRequestSheetOpen(false)}
              className="w-full min-h-[46px] px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Keep Request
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
            if (profile?.isSelf) {
              setPosts((prev) => [saved, ...prev]);
              setProfile((prev) =>
                prev ? { ...prev, postsCount: prev.postsCount + 1 } : prev
              );
            }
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

      <MediaLightboxModal
        open={coverLightboxOpen && Boolean(profile.coverPhotoUrl)}
        items={
          profile.coverPhotoUrl
            ? [{ url: profile.coverPhotoUrl, caption: `${profile.name} cover photo` }]
            : []
        }
        title={`${profile.name} · Cover`}
        onClose={() => setCoverLightboxOpen(false)}
      />

      <ImageCropEditModal
        open={Boolean(pendingCoverFile)}
        file={pendingCoverFile}
        title="Crop & Resize Cover Photo"
        defaultAspect="2.5:1"
        allowedAspects={['original', '16:9', '1.91:1', '2:1', '2.5:1', '3:1', '4:3']}
        showSizeSelector
        applyButtonLabel="Save Cover"
        onCancel={() => setPendingCoverFile(null)}
        onSkipOriginal={(orig) => {
          setPendingCoverFile(null);
          void handleSaveCroppedCover(orig);
        }}
        onApply={(edited) => {
          setPendingCoverFile(null);
          void handleSaveCroppedCover(edited);
        }}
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
      <InAppGalleryPickerModal
        open={coverGalleryOpen}
        mode="image"
        multiple={false}
        maxSelection={1}
        title="Select Cover Photo"
        onClose={() => setCoverGalleryOpen(false)}
        onConfirm={(files) => {
          const picked = files[0];
          if (picked) setPendingCoverFile(picked);
        }}
      />
      <StorySettingsModal
        open={storySettingsOpen}
        onClose={() => setStorySettingsOpen(false)}
        onChanged={() => setHighlightsRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
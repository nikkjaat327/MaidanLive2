import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  type InfiniteData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUp,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  ImagePlus,
  Play,
  Plus,
  Send,
  SlidersHorizontal,
  Trash2,
  Video,
  X,
} from 'lucide-react-native';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
} from '../../src/utils/mediaPicker';
import { useAuth } from '../../src/context/AuthContext';
import { extractApiError, resolveApiMediaUrl } from '../../src/api/client';
import {
  COMMUNITY_SPORT_OPTIONS,
  POST_CATEGORY_OPTIONS,
  REPORT_REASONS,
  communityApi,
  type HuddleGroup,
  type HuddleItem,
  type PostsListResponse,
  type SocialCommentData,
  type SocialMediaItem,
  type SocialPostCategory,
  type SocialPostData,
} from '../../src/services/communityApi';
import { getSocketClient, retainCommunityRoom } from '../../src/socket/client';
import {
  CommunityPostCard,
  formatRelativeTime,
} from '../../src/components/community/CommunityPostCard';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { COLORS } from '../../src/theme/colors';

type FeedTab = 'all' | 'following' | 'tournaments' | 'academies' | 'teams' | 'saved';
type MediaFilter = 'all' | 'posts' | 'videos' | 'photos';

const HUDDLE_BG_STYLES: Array<{ key: string; label: string; color: string }> = [
  { key: 'orange', label: 'Amber', color: '#C2410C' },
  { key: 'slate', label: 'Arena', color: '#1E293B' },
  { key: 'emerald', label: 'Pitch', color: '#065F46' },
  { key: 'crimson', label: 'Match', color: '#991B1B' },
];

function getHuddleBgColor(bgStyle?: string): string {
  const match = HUDDLE_BG_STYLES.find((s) => s.key === bgStyle);
  return match?.color || '#1E293B';
}

export default function UpdatesScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ huddle?: string; create?: string }>();
  const scope = user?.id || 'guest';

  const [tab, setTab] = useState<FeedTab>('all');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [sportFilter, setSportFilter] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [filterOpen, setFilterOpen] = useState(false);
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);
  const [pendingNewPosts, setPendingNewPosts] = useState<SocialPostData[]>([]);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Huddles state
  const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);
  const [viewerItemIdx, setViewerItemIdx] = useState(0);
  const [standaloneGroup, setStandaloneGroup] = useState<HuddleGroup | null>(null);
  const [createHuddleOpen, setCreateHuddleOpen] = useState(false);
  const [huddleMode, setHuddleMode] = useState<'text' | 'image' | 'video'>('text');
  const [huddleText, setHuddleText] = useState('');
  const [huddleBg, setHuddleBg] = useState('orange');
  const [huddleImageUrl, setHuddleImageUrl] = useState('');
  const [huddleUploadedMedia, setHuddleUploadedMedia] = useState<SocialMediaItem | null>(null);
  const [huddleUploading, setHuddleUploading] = useState(false);
  const [huddleUploadError, setHuddleUploadError] = useState<string | null>(null);
  const [huddleCaption, setHuddleCaption] = useState('');
  const [huddleSport, setHuddleSport] = useState('Cricket');
  const [huddlePrivacy, setHuddlePrivacy] = useState<'public' | 'followers'>('public');
  const [huddleBusy, setHuddleBusy] = useState(false);

  // Create / Edit Post Modal
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SocialPostData | null>(null);
  const [postCategory, setPostCategory] = useState<SocialPostCategory>('SPORTS_POST');
  const [postSport, setPostSport] = useState('Cricket');
  const [postCaption, setPostCaption] = useState('');
  const [postLocation, setPostLocation] = useState('');
  const [postImageUrls, setPostImageUrls] = useState('');
  const [postUploadedMedia, setPostUploadedMedia] = useState<SocialMediaItem[]>([]);
  const [postUploading, setPostUploading] = useState(false);
  const [postUploadError, setPostUploadError] = useState<string | null>(null);
  const [postBusy, setPostBusy] = useState(false);

  // Comments Modal
  const [commentsPost, setCommentsPost] = useState<SocialPostData | null>(null);
  const [comments, setComments] = useState<SocialCommentData[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  // Delete / Report modals
  const [deleteTarget, setDeleteTarget] = useState<SocialPostData | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reportTarget, setReportTarget] = useState<SocialPostData | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const showNotice = useCallback((type: 'ok' | 'err', text: string) => {
    setBanner({ type, text });
  }, []);

  const category =
    tab === 'tournaments'
      ? 'TOURNAMENT_ANNOUNCEMENT'
      : tab === 'academies'
        ? 'ACADEMY_ANNOUNCEMENT'
        : tab === 'teams'
          ? 'TEAM_UPDATE'
          : undefined;

  const feedKey = useMemo(
    () =>
      [
        'community-posts',
        scope,
        tab,
        category || '',
        sportFilter,
        sort,
      ] as const,
    [scope, tab, category, sportFilter, sort]
  );

  const huddlesKey = useMemo(() => ['community-huddles', scope] as const, [scope]);

  const huddlesQuery = useQuery({
    queryKey: huddlesKey,
    queryFn: () => communityApi.listHuddles(),
    staleTime: 25_000,
  });

  const postsQuery = useInfiniteQuery<
    PostsListResponse,
    Error,
    InfiniteData<PostsListResponse>,
    typeof feedKey,
    number
  >({
    queryKey: feedKey,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      communityApi.listPosts({
        category,
        sportType: sportFilter || undefined,
        followingOnly: tab === 'following',
        savedOnly: tab === 'saved',
        sort,
        page: pageParam,
        limit: 15,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    staleTime: 25_000,
  });

  const huddleGroups = huddlesQuery.data?.groups ?? [];

  const posts = useMemo(() => {
    const pages = postsQuery.data?.pages ?? [];
    const seen = new Set<string>(hiddenPostIds);
    const out: SocialPostData[] = [];
    for (const pg of pages) {
      for (const p of pg.posts || []) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        out.push(p);
      }
    }
    return out;
  }, [postsQuery.data, hiddenPostIds]);

  const filteredPosts = useMemo(() => {
    if (mediaFilter === 'all') return posts;
    if (mediaFilter === 'videos') {
      return posts.filter((p) =>
        (p.mediaItems || []).some((m) => m.type === 'video')
      );
    }
    if (mediaFilter === 'photos') {
      return posts.filter((p) =>
        (p.mediaItems || []).some((m) => m.type === 'image')
      );
    }
    return posts.filter(
      (p) => !(p.mediaItems || []).some((m) => m.type === 'video')
    );
  }, [posts, mediaFilter]);

  const updatePostsCache = useCallback(
    (updater: (prev: SocialPostData[]) => SocialPostData[]) => {
      queryClient.setQueriesData<InfiniteData<PostsListResponse>>(
        { queryKey: ['community-posts', scope] },
        (curr: InfiniteData<PostsListResponse> | undefined) => {
          if (!curr?.pages) return curr;
          return {
            ...curr,
            pages: curr.pages.map((pg) => ({
              ...pg,
              posts: updater(pg.posts || []),
            })),
          };
        }
      );
    },
    [queryClient, scope]
  );

  const prependPost = useCallback(
    (incoming: SocialPostData) => {
      queryClient.setQueryData<InfiniteData<PostsListResponse>>(feedKey, (curr: InfiniteData<PostsListResponse> | undefined) => {
        if (!curr?.pages?.length) return curr;
        const exists = curr.pages.some((pg) =>
          (pg.posts || []).some((p) => p.id === incoming.id)
        );
        if (exists) {
          return {
            ...curr,
            pages: curr.pages.map((pg) => ({
              ...pg,
              posts: (pg.posts || []).map((p) =>
                p.id === incoming.id ? { ...p, ...incoming } : p
              ),
            })),
          };
        }
        const [first, ...rest] = curr.pages;
        return {
          ...curr,
          pages: [
            { ...first, posts: [incoming, ...(first.posts || [])] },
            ...rest,
          ],
        };
      });
    },
    [queryClient, feedKey]
  );

  // Join community socket room for live post/huddle/engagement updates
  useEffect(() => {
    const release = retainCommunityRoom();
    const socket = getSocketClient();

    const onPostApproved = (payload: { post?: SocialPostData }) => {
      const incoming = payload?.post;
      if (!incoming?.id) return;
      if (sportFilter && incoming.sportType !== sportFilter) return;
      if (tab === 'tournaments' && incoming.category !== 'TOURNAMENT_ANNOUNCEMENT') return;
      if (tab === 'academies' && incoming.category !== 'ACADEMY_ANNOUNCEMENT') return;
      if (tab === 'teams' && incoming.category !== 'TEAM_UPDATE') return;
      if (tab === 'saved' || tab === 'following') return;
      setPendingNewPosts((prev) =>
        prev.some((p) => p.id === incoming.id) ? prev : [incoming, ...prev]
      );
    };

    const onPostDeleted = (payload: { postId?: string }) => {
      if (!payload?.postId) return;
      updatePostsCache((prev) => prev.filter((p) => p.id !== payload.postId));
      setPendingNewPosts((prev) => prev.filter((p) => p.id !== payload.postId));
    };

    const onPostLiked = (payload: { postId?: string; likesCount?: number }) => {
      if (!payload?.postId || typeof payload.likesCount !== 'number') return;
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId ? { ...p, likesCount: payload.likesCount! } : p
        )
      );
    };

    const onPostCommented = (payload: { postId?: string; commentsCount?: number }) => {
      if (!payload?.postId || typeof payload.commentsCount !== 'number') return;
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId
            ? { ...p, commentsCount: payload.commentsCount! }
            : p
        )
      );
    };

    const onPostShared = (payload: { postId?: string; sharesCount?: number }) => {
      if (!payload?.postId || typeof payload.sharesCount !== 'number') return;
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId ? { ...p, sharesCount: payload.sharesCount! } : p
        )
      );
    };

    const onHuddleChanged = () => {
      void queryClient.invalidateQueries({ queryKey: huddlesKey });
    };

    socket.on('community:post:approved', onPostApproved);
    socket.on('community:post:deleted', onPostDeleted);
    socket.on('community:post:liked', onPostLiked);
    socket.on('community:post:commented', onPostCommented);
    socket.on('community:post:shared', onPostShared);
    socket.on('community:huddle:new', onHuddleChanged);
    socket.on('community:huddle:deleted', onHuddleChanged);
    socket.on('community:huddle:viewed', onHuddleChanged);

    return () => {
      release();
      socket.off('community:post:approved', onPostApproved);
      socket.off('community:post:deleted', onPostDeleted);
      socket.off('community:post:liked', onPostLiked);
      socket.off('community:post:commented', onPostCommented);
      socket.off('community:post:shared', onPostShared);
      socket.off('community:huddle:new', onHuddleChanged);
      socket.off('community:huddle:deleted', onHuddleChanged);
      socket.off('community:huddle:viewed', onHuddleChanged);
    };
  }, [queryClient, huddlesKey, sportFilter, tab, updatePostsCache]);

  // Deep link to a specific huddle (?huddle=<id>)
  useEffect(() => {
    if (!params.huddle) return;
    let cancelled = false;
    void communityApi
      .getHuddle(params.huddle)
      .then((res) => {
        if (cancelled) return;
        const idx = res.group.items.findIndex((it) => it.id === params.huddle);
        setStandaloneGroup(res.group);
        setViewerItemIdx(idx >= 0 ? idx : 0);
        setViewerGroupIdx(0);
      })
      .catch(() => {
        if (!cancelled) {
          showNotice('err', 'This huddle has expired or is unavailable.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [params.huddle, showNotice]);

  // Active huddle in viewer
  const activeGroup: HuddleGroup | null =
    viewerGroupIdx === null
      ? null
      : standaloneGroup
        ? standaloneGroup
        : huddleGroups[viewerGroupIdx] || null;

  const activeHuddle: HuddleItem | null =
    activeGroup?.items?.[viewerItemIdx] || null;

  // Mark huddle as viewed
  useEffect(() => {
    if (!activeHuddle || !user) return;
    void communityApi.viewHuddle(activeHuddle.id).catch(() => {});
  }, [activeHuddle?.id, user]);

  const onRefresh = useCallback(async () => {
    setPendingNewPosts([]);
    await Promise.all([huddlesQuery.refetch(), postsQuery.refetch()]);
  }, [huddlesQuery, postsQuery]);

  const applyPendingPosts = () => {
    for (let i = pendingNewPosts.length - 1; i >= 0; i -= 1) {
      prependPost(pendingNewPosts[i]);
    }
    setPendingNewPosts([]);
  };

  const openCreatePost = useCallback(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    setEditingPost(null);
    setPostCategory('SPORTS_POST');
    setPostSport('Cricket');
    setPostCaption('');
    setPostLocation(user.city || '');
    setPostImageUrls('');
    setPostUploadedMedia([]);
    setPostUploadError(null);
    setPostModalOpen(true);
  }, [user]);

  useEffect(() => {
    if (!params.create) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (params.create === 'huddle') {
      setHuddleMode('image');
      setHuddleUploadError(null);
      setCreateHuddleOpen(true);
    } else if (params.create === 'text') {
      setHuddleMode('text');
      setHuddleUploadError(null);
      setCreateHuddleOpen(true);
    } else if (params.create === 'post' || params.create === 'photo') {
      openCreatePost();
    }
  }, [params.create, user, openCreatePost]);

  const handleUploadPostMedia = async (source: 'library' | 'camera') => {
    if (!user) {
      router.push('/login');
      return;
    }
    setPostUploadError(null);
    const picked =
      source === 'camera'
        ? await captureMediaWithCamera({ allowVideos: true }).then((r) => ({
            assets: r.asset ? [r.asset] : [],
            error: r.error,
            cancelled: r.cancelled,
          }))
        : await pickMediaFromLibrary({
            allowVideos: true,
            allowsMultiple: true,
            maxSelection: 4,
          });

    if (picked.error) {
      setPostUploadError(picked.error);
      return;
    }
    if (picked.cancelled || picked.assets.length === 0) return;

    setPostUploading(true);
    try {
      const uploadedItems: SocialMediaItem[] = [];
      for (const asset of picked.assets) {
        if (asset.type === 'video' && asset.durationSeconds && asset.durationSeconds > 62) {
          setPostUploadError('Short videos must be 60 seconds or less.');
          continue;
        }
        const media = await communityApi.uploadMedia({
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType,
          context: 'post',
          durationSeconds: asset.durationSeconds,
        });
        if (media.type === 'image' || media.type === 'video') {
          uploadedItems.push({
            type: media.type,
            url: media.url,
            publicId: media.publicId,
            resourceType: media.resourceType,
            thumbnailUrl: media.thumbnailUrl,
            durationSeconds: media.durationSeconds,
            width: media.width,
            height: media.height,
          });
        }
      }
      if (uploadedItems.length > 0) {
        setPostUploadedMedia((prev) => [...prev, ...uploadedItems].slice(0, 6));
      }
    } catch (err) {
      setPostUploadError(extractApiError(err, 'Unable to upload selected media.'));
    } finally {
      setPostUploading(false);
    }
  };

  const handleUploadHuddleMedia = async (source: 'library' | 'camera') => {
    if (!user) {
      router.push('/login');
      return;
    }
    setHuddleUploadError(null);
    const picked =
      source === 'camera'
        ? await captureMediaWithCamera({ allowVideos: true }).then((r) => ({
            assets: r.asset ? [r.asset] : [],
            error: r.error,
            cancelled: r.cancelled,
          }))
        : await pickMediaFromLibrary({
            allowVideos: true,
            allowsMultiple: false,
          });

    if (picked.error) {
      setHuddleUploadError(picked.error);
      return;
    }
    if (picked.cancelled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    if (asset.type === 'video' && asset.durationSeconds && asset.durationSeconds > 62) {
      setHuddleUploadError('Huddle videos must be 60 seconds or less.');
      return;
    }

    setHuddleUploading(true);
    try {
      const media = await communityApi.uploadMedia({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        context: 'huddle',
        durationSeconds: asset.durationSeconds,
      });
      if (media.type === 'image' || media.type === 'video') {
        setHuddleMode(media.type);
        setHuddleUploadedMedia({
          type: media.type,
          url: media.url,
          publicId: media.publicId,
          resourceType: media.resourceType,
          thumbnailUrl: media.thumbnailUrl,
          durationSeconds: media.durationSeconds,
          width: media.width,
          height: media.height,
        });
        setHuddleImageUrl('');
      }
    } catch (err) {
      setHuddleUploadError(extractApiError(err, 'Unable to upload huddle media.'));
    } finally {
      setHuddleUploading(false);
    }
  };

  const openEditPost = (post: SocialPostData) => {
    setEditingPost(post);
    setPostCategory(post.category);
    setPostSport(post.sportType || 'Cricket');
    setPostCaption(post.caption);
    setPostLocation(post.location || '');
    setPostUploadedMedia((post.mediaItems || []).filter((m) => m.type === 'image' || m.type === 'video'));
    setPostImageUrls('');
    setPostUploadError(null);
    setPostModalOpen(true);
  };

  const handleSavePost = async () => {
    if (!postCaption.trim() && postUploadedMedia.length === 0) {
      showNotice('err', 'Please write a caption or upload a photo/video.');
      return;
    }
    const parsedUrls = postImageUrls
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//i.test(s));
    const urlMediaItems: SocialMediaItem[] = parsedUrls.map((url) => ({
      type: 'image',
      url,
    }));
    const mediaItems: SocialMediaItem[] = [...postUploadedMedia, ...urlMediaItems];

    setPostBusy(true);
    try {
      if (editingPost) {
        const updated = await communityApi.updatePost(editingPost.id, {
          category: postCategory,
          sportType: postSport,
          caption: postCaption.trim(),
          location: postLocation.trim(),
          mediaItems,
        });
        updatePostsCache((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
        showNotice('ok', 'Update saved.');
      } else {
        const created = await communityApi.createPost({
          category: postCategory,
          sportType: postSport,
          caption: postCaption.trim(),
          location: postLocation.trim(),
          mediaItems,
        });
        prependPost(created);
        showNotice(
          'ok',
          created.approvalStatus === 'PENDING'
            ? 'Post submitted for review.'
            : 'Update published!'
        );
      }
      setPostModalOpen(false);
      setEditingPost(null);
      setPostUploadedMedia([]);
      setPostImageUrls('');
    } catch (err) {
      showNotice('err', extractApiError(err, 'Unable to save update.'));
    } finally {
      setPostBusy(false);
    }
  };

  const handleCreateHuddle = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (huddleMode === 'text' && !huddleText.trim()) {
      showNotice('err', 'Enter text for your 24h huddle.');
      return;
    }
    const resolvedMediaUrl =
      huddleUploadedMedia?.url ||
      (huddleMode === 'image' ? huddleImageUrl.trim() : '');
    if (huddleMode !== 'text' && !resolvedMediaUrl) {
      setHuddleUploadError('Please upload a photo or video first.');
      return;
    }
    setHuddleBusy(true);
    try {
      await communityApi.createHuddle({
        mediaType: huddleMode,
        mediaUrl: huddleMode === 'text' ? undefined : resolvedMediaUrl,
        caption: huddleCaption.trim(),
        textCard:
          huddleMode === 'text'
            ? { text: huddleText.trim(), bgStyle: huddleBg }
            : undefined,
        sportType: huddleSport,
        privacy: huddlePrivacy,
      });
      setCreateHuddleOpen(false);
      setHuddleText('');
      setHuddleImageUrl('');
      setHuddleUploadedMedia(null);
      setHuddleUploadError(null);
      setHuddleCaption('');
      void queryClient.invalidateQueries({ queryKey: huddlesKey });
      showNotice('ok', '24h Huddle published!');
    } catch (err) {
      showNotice('err', extractApiError(err, 'Unable to publish huddle.'));
    } finally {
      setHuddleBusy(false);
    }
  };

  const handleDeleteHuddle = async (huddleId: string) => {
    try {
      await communityApi.deleteHuddle(huddleId);
      setViewerGroupIdx(null);
      setStandaloneGroup(null);
      void queryClient.invalidateQueries({ queryKey: huddlesKey });
      showNotice('ok', 'Huddle removed.');
    } catch (err) {
      showNotice('err', extractApiError(err, 'Unable to delete huddle.'));
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!user) {
      showNotice('err', 'Please sign in to like updates.');
      return;
    }
    updatePostsCache((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likesCount: Math.max(0, p.likesCount + (p.likedByMe ? -1 : 1)),
            }
          : p
      )
    );
    try {
      const res = await communityApi.toggleLike(postId);
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, likedByMe: res.liked, likesCount: res.likesCount }
            : p
        )
      );
    } catch (err) {
      showNotice('err', extractApiError(err, 'Could not update like.'));
      void postsQuery.refetch();
    }
  };

  const handleToggleBookmark = async (postId: string) => {
    if (!user) {
      showNotice('err', 'Please sign in to save updates.');
      return;
    }
    updatePostsCache((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              bookmarkedByMe: !p.bookmarkedByMe,
              bookmarksCount: Math.max(
                0,
                p.bookmarksCount + (p.bookmarkedByMe ? -1 : 1)
              ),
            }
          : p
      )
    );
    try {
      const res = await communityApi.toggleBookmark(postId);
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                bookmarkedByMe: res.bookmarked,
                bookmarksCount: res.bookmarksCount,
              }
            : p
        )
      );
      showNotice('ok', res.bookmarked ? 'Saved to bookmarks.' : 'Removed from saved.');
    } catch (err) {
      showNotice('err', extractApiError(err, 'Could not update bookmark.'));
      void postsQuery.refetch();
    }
  };

  const handleFollowAuthor = async (authorUserId: string) => {
    if (!user) {
      showNotice('err', 'Please sign in to follow users.');
      return;
    }
    try {
      const res = await communityApi.toggleFollowUser(authorUserId);
      const isFollowing = res.followStatus === 'ACCEPTED';
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.authorUserId === authorUserId && p.author
            ? { ...p, author: { ...p.author, isFollowedByMe: isFollowing } }
            : p
        )
      );
      showNotice(
        'ok',
        res.followStatus === 'ACCEPTED'
          ? 'Following user.'
          : res.followStatus === 'PENDING'
            ? 'Follow request sent.'
            : 'Unfollowed.'
      );
    } catch (err) {
      showNotice('err', extractApiError(err, 'Unable to update follow status.'));
    }
  };

  const handleShare = async (post: SocialPostData) => {
    try {
      await Share.share({
        message: `${post.author?.name || 'MaidanLive'}: ${post.caption}`,
      });
      const res = await communityApi.recordShare(post.id).catch(() => null);
      if (res) {
        updatePostsCache((prev) =>
          prev.map((p) =>
            p.id === post.id ? { ...p, sharesCount: res.sharesCount } : p
          )
        );
      }
    } catch {
      // Dismissed
    }
  };

  const openComments = async (post: SocialPostData) => {
    setCommentsPost(post);
    setComments([]);
    setCommentText('');
    setCommentsLoading(true);
    try {
      const list = await communityApi.listComments(post.id);
      setComments(list);
    } catch (err) {
      showNotice('err', extractApiError(err, 'Could not load comments.'));
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentsPost || !commentText.trim()) return;
    if (!user) {
      showNotice('err', 'Please sign in to comment.');
      return;
    }
    setCommentBusy(true);
    try {
      const res = await communityApi.addComment(commentsPost.id, {
        text: commentText.trim(),
      });
      setCommentText('');
      setComments((prev) => [...prev, res.comment]);
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.id === commentsPost.id
            ? { ...p, commentsCount: res.commentsCount }
            : p
        )
      );
    } catch (err) {
      showNotice('err', extractApiError(err, 'Could not post comment.'));
    } finally {
      setCommentBusy(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!commentsPost) return;
    try {
      const res = await communityApi.deleteComment(commentsPost.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.id === commentsPost.id
            ? { ...p, commentsCount: res.commentsCount }
            : p
        )
      );
    } catch (err) {
      showNotice('err', extractApiError(err, 'Unable to delete comment.'));
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await communityApi.deletePost(deleteTarget.id);
      updatePostsCache((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      showNotice('ok', 'Post deleted.');
    } catch (err) {
      showNotice('err', extractApiError(err, 'Unable to delete post.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    if (!user) {
      showNotice('err', 'Please sign in to report content.');
      return;
    }
    setReportBusy(true);
    try {
      await communityApi.submitContentReport({
        targetType: 'post',
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportTarget(null);
      setReportDetails('');
      showNotice('ok', 'Report submitted. Thank you for keeping the feed safe.');
    } catch (err) {
      showNotice('err', extractApiError(err, 'Unable to submit report.'));
    } finally {
      setReportBusy(false);
    }
  };

  const activeFilterCount =
    (tab !== 'all' ? 1 : 0) +
    (sportFilter ? 1 : 0) +
    (mediaFilter !== 'all' ? 1 : 0) +
    (sort !== 'recent' ? 1 : 0);

  const tabs: Array<{ id: FeedTab; label: string; authOnly?: boolean }> = [
    { id: 'all', label: 'All' },
    { id: 'following', label: 'Following', authOnly: true },
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'academies', label: 'Academies' },
    { id: 'teams', label: 'Teams' },
    { id: 'saved', label: 'Saved', authOnly: true },
  ];

  const handleOpenEntity = (route: string) => {
    router.push(route as never);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Community Updates' }} />

      {/* Top Action Strip */}
      <View style={styles.topBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabStrip}
        >
          {tabs
            .filter((t) => !t.authOnly || Boolean(user))
            .map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTab(item.id)}
                  style={[styles.tabChip, active && styles.tabChipActive]}
                >
                  <Text
                    style={[styles.tabChipText, active && styles.tabChipTextActive]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
        </ScrollView>
        <Pressable
          onPress={() => setFilterOpen(true)}
          style={[
            styles.iconTopBtn,
            activeFilterCount > 0 && { borderColor: COLORS.brand },
          ]}
        >
          <SlidersHorizontal size={16} color={COLORS.textPrimary} />
        </Pressable>
        <Pressable onPress={openCreatePost} style={styles.newPostBtn}>
          <Plus size={16} color={COLORS.white} />
        </Pressable>
      </View>

      {pendingNewPosts.length > 0 ? (
        <Pressable onPress={applyPendingPosts} style={styles.newUpdatesPill}>
          <ArrowUp size={13} color={COLORS.white} />
          <Text style={styles.newUpdatesText}>
            {pendingNewPosts.length === 1
              ? '1 new update'
              : `${pendingNewPosts.length} new updates`}
          </Text>
        </Pressable>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={postsQuery.isRefetching && !postsQuery.isLoading}
            onRefresh={() => void onRefresh()}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {/* 24h Huddles Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.huddleStrip}
        >
          <Pressable
            onPress={() => {
              if (!user) {
                router.push('/login');
                return;
              }
              setCreateHuddleOpen(true);
            }}
            style={styles.huddleTile}
          >
            <View style={styles.addHuddleRing}>
              <Plus size={22} color={COLORS.brand} />
            </View>
            <Text style={styles.huddleLabel} numberOfLines={1}>
              Add Huddle
            </Text>
          </Pressable>

          {huddleGroups.map((g, idx) => (
            <Pressable
              key={g.author.id || idx}
              onPress={() => {
                setStandaloneGroup(null);
                setViewerItemIdx(0);
                setViewerGroupIdx(idx);
              }}
              style={styles.huddleTile}
            >
              <View
                style={[
                  styles.huddleRing,
                  g.hasUnseen ? styles.huddleRingUnseen : styles.huddleRingSeen,
                ]}
              >
                <TeamAvatar
                  name={g.author.name}
                  logoUrl={g.author.avatarUrl}
                  size={50}
                />
              </View>
              <Text style={styles.huddleLabel} numberOfLines={1}>
                {g.isOwn ? 'You' : g.author.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {banner ? (
          <Pressable
            onPress={() => setBanner(null)}
            style={[
              styles.banner,
              banner.type === 'ok' ? styles.bannerOk : styles.bannerErr,
            ]}
          >
            {banner.type === 'ok' ? (
              <CheckCircle2 size={14} color={COLORS.emerald} />
            ) : (
              <AlertTriangle size={14} color={COLORS.live} />
            )}
            <Text style={styles.bannerText}>{banner.text}</Text>
          </Pressable>
        ) : null}

        {postsQuery.isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.mutedText}>Loading updates...</Text>
          </View>
        ) : postsQuery.isError && posts.length === 0 ? (
          <View style={styles.emptyCard}>
            <AlertTriangle size={28} color={COLORS.live} />
            <Text style={styles.emptyTitle}>Could not load updates</Text>
            <Text style={styles.mutedText}>
              {extractApiError(postsQuery.error, 'Please try again.')}
            </Text>
            <Pressable
              onPress={() => void postsQuery.refetch()}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : filteredPosts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {tab === 'following'
                ? 'No updates from people you follow'
                : tab === 'saved'
                  ? 'No saved updates yet'
                  : 'No community updates yet'}
            </Text>
            <Text style={styles.mutedText}>
              {activeFilterCount > 0
                ? 'Try resetting your filters to browse more updates.'
                : 'Share match news, squad moments, or announcements with the community.'}
            </Text>
            {activeFilterCount > 0 ? (
              <Pressable
                onPress={() => {
                  setTab('all');
                  setSportFilter('');
                  setMediaFilter('all');
                  setSort('recent');
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Reset Filters</Text>
              </Pressable>
            ) : (
              <Pressable onPress={openCreatePost} style={styles.primaryBtn}>
                <Plus size={15} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>Share an Update</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            {filteredPosts.map((post) => (
              <CommunityPostCard
                key={post.id}
                post={post}
                currentUserId={user?.id}
                onOpenDetail={(p) => router.push(`/updates/${p.id}` as never)}
                onOpenAuthor={(uid) => router.push(`/users/${uid}` as never)}
                onFollowAuthor={(uid) => void handleFollowAuthor(uid)}
                onToggleLike={(id) => void handleToggleLike(id)}
                onToggleBookmark={(id) => void handleToggleBookmark(id)}
                onOpenComments={(p) => void openComments(p)}
                onShare={(p) => void handleShare(p)}
                onEdit={openEditPost}
                onDelete={(p) => setDeleteTarget(p)}
                onHide={(p) => {
                  setHiddenPostIds((prev) =>
                    prev.includes(p.id) ? prev : [...prev, p.id]
                  );
                  showNotice('ok', 'Post hidden from feed.');
                }}
                onReport={(p) => {
                  setReportTarget(p);
                  setReportReason(REPORT_REASONS[0]);
                  setReportDetails('');
                }}
                onOpenEntity={handleOpenEntity}
              />
            ))}

            {postsQuery.hasNextPage ? (
              <Pressable
                disabled={postsQuery.isFetchingNextPage}
                onPress={() => void postsQuery.fetchNextPage()}
                style={[
                  styles.secondaryBtn,
                  postsQuery.isFetchingNextPage && { opacity: 0.6 },
                ]}
              >
                {postsQuery.isFetchingNextPage ? (
                  <ActivityIndicator size="small" color={COLORS.textPrimary} />
                ) : (
                  <Text style={styles.secondaryBtnText}>Load More Updates</Text>
                )}
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={filterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>Filter Updates</Text>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Sport</Text>
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setSportFilter('')}
                style={[styles.filterChip, !sportFilter && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    !sportFilter && { color: COLORS.white },
                  ]}
                >
                  All
                </Text>
              </Pressable>
              {COMMUNITY_SPORT_OPTIONS.map((sp) => {
                const active = sportFilter === sp;
                return (
                  <Pressable
                    key={sp}
                    onPress={() => setSportFilter(sp)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && { color: COLORS.white },
                      ]}
                    >
                      {sp}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Media Type</Text>
            <View style={styles.chipRow}>
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'photos', label: 'Photos' },
                  { id: 'videos', label: 'Videos' },
                  { id: 'posts', label: 'Text & Photos' },
                ] as Array<{ id: MediaFilter; label: string }>
              ).map((m) => {
                const active = mediaFilter === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setMediaFilter(m.id)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && { color: COLORS.white },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Sort</Text>
            <View style={styles.chipRow}>
              {(
                [
                  { id: 'recent', label: 'Recent' },
                  { id: 'popular', label: 'Most Popular' },
                ] as const
              ).map((s) => {
                const active = sort === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => setSort(s.id)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && { color: COLORS.white },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.dialogActions}>
              <Pressable
                onPress={() => {
                  setTab('all');
                  setSportFilter('');
                  setMediaFilter('all');
                  setSort('recent');
                }}
                style={[styles.secondaryBtn, { flex: 1 }]}
              >
                <Text style={styles.secondaryBtnText}>Reset</Text>
              </Pressable>
              <Pressable
                onPress={() => setFilterOpen(false)}
                style={[styles.primaryBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryBtnText}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create / Edit Post Modal */}
      <Modal
        visible={postModalOpen}
        animationType="slide"
        onRequestClose={() => setPostModalOpen(false)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.dialogTitle}>
                {editingPost ? 'Edit Update' : 'Share an Update'}
              </Text>
              <Pressable onPress={() => setPostModalOpen(false)} hitSlop={8}>
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipRow}>
                {POST_CATEGORY_OPTIONS.map((c) => {
                  const active = postCategory === c.value;
                  return (
                    <Pressable
                      key={c.value}
                      onPress={() => setPostCategory(c.value)}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && { color: COLORS.white },
                        ]}
                      >
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Sport</Text>
              <View style={styles.chipRow}>
                {COMMUNITY_SPORT_OPTIONS.map((sp) => {
                  const active = postSport === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => setPostSport(sp)}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && { color: COLORS.white },
                        ]}
                      >
                        {sp}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Caption *</Text>
              <TextInput
                value={postCaption}
                onChangeText={setPostCaption}
                placeholder="Share match highlights, squad updates, or announcements..."
                placeholderTextColor={COLORS.textMuted}
                style={[styles.input, { minHeight: 110, textAlignVertical: 'top' }]}
                multiline
                maxLength={1500}
              />

              <Text style={styles.fieldLabel}>Location (Optional)</Text>
              <TextInput
                value={postLocation}
                onChangeText={setPostLocation}
                placeholder="e.g. Jaipur, Rajasthan"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                maxLength={100}
              />

              <Text style={styles.fieldLabel}>Upload Photo / Video</Text>
              <View style={styles.uploadActionRow}>
                <Pressable
                  disabled={postUploading}
                  onPress={() => void handleUploadPostMedia('library')}
                  style={[styles.uploadPickerBtn, postUploading && { opacity: 0.6 }]}
                >
                  <ImagePlus size={18} color={COLORS.brand} />
                  <Text style={styles.uploadPickerText}>Gallery</Text>
                </Pressable>
                <Pressable
                  disabled={postUploading}
                  onPress={() => void handleUploadPostMedia('camera')}
                  style={[styles.uploadPickerBtn, postUploading && { opacity: 0.6 }]}
                >
                  <Camera size={18} color={COLORS.brand} />
                  <Text style={styles.uploadPickerText}>Camera</Text>
                </Pressable>
              </View>

              {postUploading ? (
                <View style={styles.uploadStatusRow}>
                  <ActivityIndicator size="small" color={COLORS.brand} />
                  <Text style={styles.helperText}>Uploading media to server...</Text>
                </View>
              ) : null}

              {postUploadError ? (
                <Text style={styles.uploadErrorText}>{postUploadError}</Text>
              ) : null}

              {postUploadedMedia.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.previewStrip}
                >
                  {postUploadedMedia.map((m, idx) => {
                    const thumb = resolveApiMediaUrl(m.thumbnailUrl || m.url) || m.url;
                    return (
                      <View key={`${m.url}-${idx}`} style={styles.previewTile}>
                        <Image
                          source={{ uri: thumb }}
                          style={styles.previewImage}
                          resizeMode="cover"
                        />
                        {m.type === 'video' ? (
                          <View style={styles.previewVideoBadge}>
                            <Video size={12} color={COLORS.white} />
                            <Text style={styles.previewVideoText}>VIDEO</Text>
                          </View>
                        ) : null}
                        <Pressable
                          onPress={() =>
                            setPostUploadedMedia((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          style={styles.previewRemoveBtn}
                          hitSlop={6}
                        >
                          <X size={13} color={COLORS.white} />
                        </Pressable>
                      </View>
                    );
                  })}
                </ScrollView>
              ) : null}

              <Text style={styles.fieldLabel}>Or paste Image URL (Optional)</Text>
              <TextInput
                value={postImageUrls}
                onChangeText={setPostImageUrls}
                placeholder="https://..."
                placeholderTextColor={COLORS.textMuted}
                style={[styles.input, { minHeight: 54, textAlignVertical: 'top' }]}
                multiline
                autoCapitalize="none"
              />

              <Pressable
                disabled={postBusy || postUploading}
                onPress={() => void handleSavePost()}
                style={[styles.primaryBtn, (postBusy || postUploading) && { opacity: 0.6 }]}
              >
                {postBusy ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {editingPost ? 'Save Changes' : 'Publish Update'}
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Create 24h Huddle Modal */}
      <Modal
        visible={createHuddleOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateHuddleOpen(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>New 24h Huddle</Text>
              <Pressable onPress={() => setCreateHuddleOpen(false)} hitSlop={8}>
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.chipRow}>
              <Pressable
                onPress={() => {
                  setHuddleMode('text');
                  setHuddleUploadError(null);
                }}
                style={[
                  styles.filterChip,
                  huddleMode === 'text' && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    huddleMode === 'text' && { color: COLORS.white },
                  ]}
                >
                  Text Story
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setHuddleMode('image');
                  setHuddleUploadError(null);
                }}
                style={[
                  styles.filterChip,
                  (huddleMode === 'image' || huddleMode === 'video') &&
                    styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    (huddleMode === 'image' || huddleMode === 'video') && {
                      color: COLORS.white,
                    },
                  ]}
                >
                  Photo / Video
                </Text>
              </Pressable>
            </View>

            {huddleMode === 'text' ? (
              <>
                <TextInput
                  value={huddleText}
                  onChangeText={setHuddleText}
                  placeholder="Write your 24h story update..."
                  placeholderTextColor={COLORS.textMuted}
                  style={[styles.input, { minHeight: 88, textAlignVertical: 'top' }]}
                  multiline
                  maxLength={240}
                />
                <View style={styles.chipRow}>
                  {HUDDLE_BG_STYLES.map((bg) => (
                    <Pressable
                      key={bg.key}
                      onPress={() => setHuddleBg(bg.key)}
                      style={[
                        styles.bgDot,
                        { backgroundColor: bg.color },
                        huddleBg === bg.key && styles.bgDotActive,
                      ]}
                    />
                  ))}
                </View>
              </>
            ) : (
              <>
                <View style={styles.uploadActionRow}>
                  <Pressable
                    disabled={huddleUploading}
                    onPress={() => void handleUploadHuddleMedia('library')}
                    style={[styles.uploadPickerBtn, huddleUploading && { opacity: 0.6 }]}
                  >
                    <ImagePlus size={18} color={COLORS.brand} />
                    <Text style={styles.uploadPickerText}>Gallery</Text>
                  </Pressable>
                  <Pressable
                    disabled={huddleUploading}
                    onPress={() => void handleUploadHuddleMedia('camera')}
                    style={[styles.uploadPickerBtn, huddleUploading && { opacity: 0.6 }]}
                  >
                    <Camera size={18} color={COLORS.brand} />
                    <Text style={styles.uploadPickerText}>Camera</Text>
                  </Pressable>
                </View>

                {huddleUploading ? (
                  <View style={styles.uploadStatusRow}>
                    <ActivityIndicator size="small" color={COLORS.brand} />
                    <Text style={styles.helperText}>Uploading story media...</Text>
                  </View>
                ) : null}

                {huddleUploadError ? (
                  <Text style={styles.uploadErrorText}>{huddleUploadError}</Text>
                ) : null}

                {huddleUploadedMedia ? (
                  <View style={styles.huddlePreviewCard}>
                    <Image
                      source={{
                        uri:
                          resolveApiMediaUrl(
                            huddleUploadedMedia.thumbnailUrl ||
                              huddleUploadedMedia.url
                          ) || huddleUploadedMedia.url,
                      }}
                      style={styles.huddlePreviewImage}
                      resizeMode="cover"
                    />
                    {huddleUploadedMedia.type === 'video' ? (
                      <View style={styles.previewVideoBadge}>
                        <Video size={12} color={COLORS.white} />
                        <Text style={styles.previewVideoText}>VIDEO</Text>
                      </View>
                    ) : null}
                    <Pressable
                      onPress={() => setHuddleUploadedMedia(null)}
                      style={styles.previewRemoveBtn}
                      hitSlop={6}
                    >
                      <X size={14} color={COLORS.white} />
                    </Pressable>
                  </View>
                ) : (
                  <TextInput
                    value={huddleImageUrl}
                    onChangeText={setHuddleImageUrl}
                    placeholder="Or paste https:// image URL"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    autoCapitalize="none"
                  />
                )}

                <TextInput
                  value={huddleCaption}
                  onChangeText={setHuddleCaption}
                  placeholder="Optional caption..."
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                  maxLength={180}
                />
              </>
            )}

            <View style={styles.chipRow}>
              {COMMUNITY_SPORT_OPTIONS.map((sp) => (
                <Pressable
                  key={sp}
                  onPress={() => setHuddleSport(sp)}
                  style={[
                    styles.filterChip,
                    huddleSport === sp && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      huddleSport === sp && { color: COLORS.white },
                    ]}
                  >
                    {sp}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.chipRow}>
              {(['public', 'followers'] as const).map((pv) => (
                <Pressable
                  key={pv}
                  onPress={() => setHuddlePrivacy(pv)}
                  style={[
                    styles.filterChip,
                    huddlePrivacy === pv && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      huddlePrivacy === pv && { color: COLORS.white },
                    ]}
                  >
                    {pv === 'public' ? 'Public' : 'Followers'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              disabled={huddleBusy || huddleUploading}
              onPress={() => void handleCreateHuddle()}
              style={[styles.primaryBtn, (huddleBusy || huddleUploading) && { opacity: 0.6 }]}
            >
              {huddleBusy ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Publish Huddle</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Huddle Viewer Modal */}
      <Modal
        visible={Boolean(activeGroup && activeHuddle)}
        animationType="fade"
        onRequestClose={() => {
          setViewerGroupIdx(null);
          setStandaloneGroup(null);
        }}
      >
        <SafeAreaView style={styles.huddleViewerBg} edges={['top', 'bottom']}>
          {activeGroup && activeHuddle ? (
            <View style={{ flex: 1 }}>
              <View style={styles.huddleViewerTop}>
                <View style={styles.huddleViewerAuthor}>
                  <TeamAvatar
                    name={activeGroup.author.name}
                    logoUrl={activeGroup.author.avatarUrl}
                    size={36}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.huddleViewerName} numberOfLines={1}>
                      {activeGroup.author.name}
                    </Text>
                    <Text style={styles.huddleViewerMeta}>
                      {formatRelativeTime(activeHuddle.createdAt)} ·{' '}
                      {activeHuddle.viewsCount} views
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                  {user && activeHuddle.authorUserId === user.id ? (
                    <Pressable
                      onPress={() => void handleDeleteHuddle(activeHuddle.id)}
                      hitSlop={8}
                    >
                      <Trash2 size={19} color={COLORS.live} />
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => {
                      setViewerGroupIdx(null);
                      setStandaloneGroup(null);
                    }}
                    hitSlop={8}
                  >
                    <X size={22} color={COLORS.white} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.huddleProgressRow}>
                {activeGroup.items.map((it, idx) => (
                  <View
                    key={it.id}
                    style={[
                      styles.huddleProgressSeg,
                      idx <= viewerItemIdx && { backgroundColor: COLORS.brand },
                    ]}
                  />
                ))}
              </View>

              <View style={styles.huddleStage}>
                {activeHuddle.mediaType === 'text' ? (
                  <View
                    style={[
                      styles.huddleTextStage,
                      {
                        backgroundColor: getHuddleBgColor(
                          activeHuddle.textCard?.bgStyle
                        ),
                      },
                    ]}
                  >
                    <Text style={styles.huddleTextStageCopy}>
                      {activeHuddle.textCard?.text || activeHuddle.caption}
                    </Text>
                  </View>
                ) : activeHuddle.mediaType === 'video' ? (
                  <Pressable
                    onPress={() => {
                      const url =
                        resolveApiMediaUrl(activeHuddle.mediaUrl) ||
                        activeHuddle.mediaUrl;
                      if (/^https?:\/\//i.test(url)) {
                        void Linking.openURL(url).catch(() => {});
                      }
                    }}
                    style={styles.huddleVideoStage}
                  >
                    {activeHuddle.thumbnailUrl ? (
                      <Image
                        source={{
                          uri:
                            resolveApiMediaUrl(activeHuddle.thumbnailUrl) ||
                            activeHuddle.thumbnailUrl,
                        }}
                        style={StyleSheet.absoluteFill}
                        resizeMode="cover"
                      />
                    ) : null}
                    <View style={styles.videoOverlay}>
                      <View style={styles.playCircleLg}>
                        <Play size={26} color={COLORS.white} />
                      </View>
                      <Text style={styles.huddleViewerName}>Tap to play video</Text>
                    </View>
                  </Pressable>
                ) : (
                  <Image
                    source={{
                      uri:
                        resolveApiMediaUrl(activeHuddle.mediaUrl) ||
                        activeHuddle.mediaUrl,
                    }}
                    style={styles.huddleImageStage}
                    resizeMode="contain"
                  />
                )}

                {/* Prev / Next tap controls */}
                {viewerItemIdx > 0 ? (
                  <Pressable
                    onPress={() => setViewerItemIdx((i) => Math.max(0, i - 1))}
                    style={[styles.huddleNavBtn, { left: 10 }]}
                  >
                    <ChevronLeft size={22} color={COLORS.white} />
                  </Pressable>
                ) : null}
                {viewerItemIdx < activeGroup.items.length - 1 ? (
                  <Pressable
                    onPress={() =>
                      setViewerItemIdx((i) =>
                        Math.min(activeGroup.items.length - 1, i + 1)
                      )
                    }
                    style={[styles.huddleNavBtn, { right: 10 }]}
                  >
                    <ChevronRight size={22} color={COLORS.white} />
                  </Pressable>
                ) : null}
              </View>

              {activeHuddle.caption && activeHuddle.mediaType !== 'text' ? (
                <View style={styles.huddleCaptionBar}>
                  <Text style={styles.huddleCaptionText}>
                    {activeHuddle.caption}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </SafeAreaView>
      </Modal>

      {/* Comments Modal */}
      <Modal
        visible={Boolean(commentsPost)}
        animationType="slide"
        onRequestClose={() => setCommentsPost(null)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.dialogTitle}>
                Comments ({commentsPost?.commentsCount || comments.length})
              </Text>
              <Pressable onPress={() => setCommentsPost(null)} hitSlop={8}>
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              {commentsLoading ? (
                <ActivityIndicator size="small" color={COLORS.brand} />
              ) : comments.length === 0 ? (
                <Text style={styles.mutedText}>
                  No comments yet. Start the conversation!
                </Text>
              ) : (
                comments.map((c) => {
                  const mine = Boolean(user && c.userId === user.id);
                  return (
                    <View key={c.id} style={styles.commentRow}>
                      <TeamAvatar
                        name={c.author?.name || 'User'}
                        logoUrl={c.author?.avatarUrl}
                        size={32}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.commentAuthor}>
                          {c.author?.name || 'User'}{' '}
                          <Text style={styles.commentTime}>
                            {formatRelativeTime(c.createdAt)}
                          </Text>
                        </Text>
                        <Text style={styles.commentBody}>{c.text}</Text>
                      </View>
                      {mine ? (
                        <Pressable
                          onPress={() => void handleDeleteComment(c.id)}
                          hitSlop={8}
                        >
                          <Trash2 size={14} color={COLORS.live} />
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>
            <View style={styles.composer}>
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder={user ? 'Add a comment...' : 'Sign in to comment'}
                placeholderTextColor={COLORS.textMuted}
                style={styles.composerInput}
                editable={Boolean(user)}
                maxLength={600}
              />
              <Pressable
                disabled={commentBusy || !commentText.trim() || !user}
                onPress={() => void handleAddComment()}
                style={[
                  styles.sendBtn,
                  (commentBusy || !commentText.trim() || !user) && { opacity: 0.5 },
                ]}
              >
                {commentBusy ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send size={16} color={COLORS.white} />
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Delete Post Modal */}
      <Modal
        visible={Boolean(deleteTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!deleteBusy) setDeleteTarget(null); }}
      >
        <View style={styles.overlay}>
          <View style={styles.dialogCard}>
            <Text style={styles.dialogTitle}>Delete Update?</Text>
            <Text style={styles.mutedText}>
              This post will be permanently removed from the community feed.
            </Text>
            <View style={styles.dialogActions}>
              <Pressable
                disabled={deleteBusy}
                onPress={() => setDeleteTarget(null)}
                style={[styles.secondaryBtn, { flex: 1 }]}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deleteBusy}
                onPress={() => void handleConfirmDeletePost()}
                style={[
                  styles.dangerBtn,
                  { flex: 1 },
                  deleteBusy && { opacity: 0.6 },
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {deleteBusy ? 'Deleting...' : 'Delete'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Report Post Modal */}
      <Modal
        visible={Boolean(reportTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!reportBusy) setReportTarget(null); }}
      >
        <View style={styles.overlay}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Flag size={16} color={COLORS.live} />
                <Text style={styles.dialogTitle}>Report Update</Text>
              </View>
              <Pressable onPress={() => setReportTarget(null)} hitSlop={8}>
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            <View style={styles.chipRow}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReportReason(r)}
                  style={[
                    styles.filterChip,
                    reportReason === r && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      reportReason === r && { color: COLORS.white },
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
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              maxLength={350}
            />
            <Pressable
              disabled={reportBusy}
              onPress={() => void handleSubmitReport()}
              style={[styles.dangerBtn, reportBusy && { opacity: 0.6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {reportBusy ? 'Submitting...' : 'Submit Report'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tabStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingRight: 6,
  },
  tabChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  tabChipText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabChipTextActive: {
    color: COLORS.white,
  },
  iconTopBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newPostBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newUpdatesPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: COLORS.brand,
  },
  newUpdatesText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 36,
    gap: 12,
  },
  huddleStrip: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 4,
  },
  huddleTile: {
    width: 66,
    alignItems: 'center',
    gap: 5,
  },
  addHuddleRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: COLORS.brand,
    borderStyle: 'dashed',
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  huddleRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  huddleRingUnseen: {
    borderColor: COLORS.brand,
  },
  huddleRingSeen: {
    borderColor: COLORS.borderStrong,
  },
  huddleLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    width: '100%',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  bannerOk: {
    backgroundColor: COLORS.emeraldSoft,
    borderColor: 'rgba(16,185,129,0.4)',
  },
  bannerErr: {
    backgroundColor: COLORS.liveSoft,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  bannerText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  mutedText: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  dangerBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.live,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 18,
  },
  dialogCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dialogTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
  },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  filterChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13.5,
  },
  helperText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  modalScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalBody: {
    padding: 16,
    gap: 12,
  },
  bgDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  bgDotActive: {
    borderColor: COLORS.white,
  },
  huddleViewerBg: {
    flex: 1,
    backgroundColor: COLORS.black,
  },
  huddleViewerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  huddleViewerAuthor: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  huddleViewerName: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  huddleViewerMeta: {
    color: COLORS.textMuted,
    fontSize: 11.5,
  },
  huddleProgressRow: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  huddleProgressSeg: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  huddleStage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  huddleTextStage: {
    width: '90%',
    minHeight: 280,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  huddleTextStageCopy: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 30,
  },
  huddleImageStage: {
    width: '100%',
    height: '100%',
  },
  huddleVideoStage: {
    width: '100%',
    height: '80%',
    backgroundColor: COLORS.surfaceMuted,
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playCircleLg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  huddleNavBtn: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  huddleCaptionBar: {
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  huddleCaptionText: {
    color: COLORS.white,
    fontSize: 13.5,
    textAlign: 'center',
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 10,
  },
  commentAuthor: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  commentTime: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  commentBody: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  composerInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  uploadPickerBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.brand,
    backgroundColor: COLORS.brandSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadPickerText: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '800',
  },
  uploadStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadErrorText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '600',
  },
  previewStrip: {
    gap: 10,
    paddingVertical: 4,
  },
  previewTile: {
    width: 96,
    height: 96,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewRemoveBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewVideoBadge: {
    position: 'absolute',
    left: 5,
    bottom: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  previewVideoText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
  },
  huddlePreviewCard: {
    width: '100%',
    height: 150,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    position: 'relative',
  },
  huddlePreviewImage: {
    width: '100%',
    height: '100%',
  },
});

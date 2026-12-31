import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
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
  AtSign,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  ImagePlus,
  Play,
  Plus,
  Send,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Video,
  X,
} from 'lucide-react-native';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
} from '../../src/utils/mediaPicker';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useToast } from '../../src/context/ToastContext';
import { extractApiError, resolveApiMediaUrl } from '../../src/api/client';
import { VideoPlayerModal } from '../../src/components/common/InAppVideoPlayer';
import { FeedSkeletonList } from '../../src/components/common/SkeletonLoader';
import { HuddleViewersModal } from '../../src/components/community/HuddleViewersModal';
import { SportsEcosystemModal } from '../../src/components/community/SportsEcosystemModal';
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
import { HuddleStudioModal } from '../../src/components/community/HuddleStudioModal';
import { PostStudioModal } from '../../src/components/community/PostStudioModal';
import {
  ShareToChatModal,
  type ShareToChatPayload,
} from '../../src/components/community/ShareToChatModal';
import { SwipeTabWrapper } from '../../src/components/layout/SwipeTabWrapper';
import { IndependentHorizontalScroll } from '../../src/components/common/IndependentHorizontalScroll';
import { scrollTabIntoSmartView } from '../../src/utils/smartTabScroll';
import { useIsInsidePagerSlot } from '../../src/context/PrimaryPagerContext';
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

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function UpdatesScreenContent() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ huddle?: string; create?: string }>();
  const scope = user?.id || 'guest';

  const [tab, setTab] = useState<FeedTab>('all');
  const tabScrollRef = useRef<ScrollView | null>(null);
  const tabViewportWidthRef = useRef(0);
  const tabContentWidthRef = useRef(0);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});
  const handledCreateParamRef = useRef<string | null>(null);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [sportFilter, setSportFilter] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [filterOpen, setFilterOpen] = useState(false);
  const [ecosystemOpen, setEcosystemOpen] = useState(false);
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);
  const [pendingNewPosts, setPendingNewPosts] = useState<SocialPostData[]>([]);
  const [isZoomingPost, setIsZoomingPost] = useState(false);
  const [postInitialMode, setPostInitialMode] = useState<'default' | 'photo' | 'text'>('default');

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
  const [sharePostState, setSharePostState] = useState<{
    postId: string;
    payload: ShareToChatPayload;
  } | null>(null);

  const showNotice = useCallback(
    (type: 'ok' | 'err', text: string) => {
      toast.showToast(text, type, 4000);
    },
    [toast]
  );

  const visibleTabKeysRef = useRef<FeedTab[]>(['all', 'following', 'tournaments', 'academies', 'teams', 'saved']);

  const handleSelectTopTab = useCallback((nextTab: FeedTab) => {
    setTab(nextTab);
    requestAnimationFrame(() => {
      scrollTabIntoSmartView(
        tabScrollRef,
        tabViewportWidthRef.current,
        tabContentWidthRef.current,
        tabLayoutsRef.current,
        visibleTabKeysRef.current,
        nextTab,
        true
      );
    });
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

    const onPostApproved = (payload: {
      post?: SocialPostData;
      authorUserId?: string;
      isPrivateAuthor?: boolean;
    }) => {
      if (payload?.isPrivateAuthor) {
        if (user?.id && (payload.authorUserId === user.id || tab === 'following')) {
          void queryClient.invalidateQueries({ queryKey: feedKey });
        }
        return;
      }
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

    const onFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
      following?: boolean;
    }) => {
      if (!payload || !user?.id) return;
      if (payload.followerUserId !== user.id) return;
      const targetId = payload.targetUserId || payload.followingUserId || '';
      if (!targetId) return;
      const isFollowing =
        payload.followStatus === 'ACCEPTED' ||
        (payload.followStatus === undefined && Boolean(payload.following));
      updatePostsCache((prev) =>
        prev.map((p) =>
          p.authorUserId === targetId && p.author
            ? { ...p, author: { ...p.author, isFollowedByMe: isFollowing } }
            : p
        )
      );
    };

    socket.on('community:post:approved', onPostApproved);
    socket.on('community:post:deleted', onPostDeleted);
    socket.on('community:post:liked', onPostLiked);
    socket.on('community:post:commented', onPostCommented);
    socket.on('community:post:shared', onPostShared);
    socket.on('community:huddle:new', onHuddleChanged);
    socket.on('community:huddle:deleted', onHuddleChanged);
    socket.on('community:huddle:viewed', onHuddleChanged);
    socket.on('community:follow-changed', onFollowChanged);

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
      socket.off('community:follow-changed', onFollowChanged);
    };
  }, [queryClient, huddlesKey, sportFilter, tab, updatePostsCache, user?.id]);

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

  const [huddleVideoUrl, setHuddleVideoUrl] = useState<string | null>(null);
  const [huddlePaused, setHuddlePaused] = useState(false);
  const [huddleHolding, setHuddleHolding] = useState(false);
  const [huddleViewersOpen, setHuddleViewersOpen] = useState(false);
  const [huddleMentionsOpen, setHuddleMentionsOpen] = useState(false);
  const [huddleMediaReady, setHuddleMediaReady] = useState(false);
  const [huddleStageWidth, setHuddleStageWidth] = useState(360);
  const [huddleStickerReply, setHuddleStickerReply] = useState('');
  const [huddleStickerReplyBusy, setHuddleStickerReplyBusy] = useState(false);
  const [huddleVoteBusyId, setHuddleVoteBusyId] = useState<string | null>(null);
  const [huddleProgressPct, setHuddleProgressPct] = useState(0);
  const huddleDragY = useRef(new Animated.Value(0)).current;
  const huddleElapsedRef = useRef(0);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasHoldingRef = useRef(false);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const closeHuddleViewer = useCallback(() => {
    clearHoldTimer();
    wasHoldingRef.current = false;
    huddleDragY.setValue(0);
    setViewerGroupIdx(null);
    setStandaloneGroup(null);
    setViewerItemIdx(0);
    setHuddleVideoUrl(null);
    setHuddlePaused(false);
    setHuddleHolding(false);
    setHuddleViewersOpen(false);
    setHuddleMentionsOpen(false);
    setHuddleMediaReady(false);
    setHuddleProgressPct(0);
    huddleElapsedRef.current = 0;
  }, [huddleDragY, clearHoldTimer]);

  const advanceHuddle = useCallback(() => {
    if (!activeGroup) {
      closeHuddleViewer();
      return;
    }
    if (viewerItemIdx < activeGroup.items.length - 1) {
      setViewerItemIdx((i) => i + 1);
      return;
    }
    if (standaloneGroup || viewerGroupIdx === null) {
      closeHuddleViewer();
      return;
    }
    // Look ahead for the next non-self huddle group; otherwise auto-close cleanly
    for (let nextIdx = viewerGroupIdx + 1; nextIdx < huddleGroups.length; nextIdx += 1) {
      const nextGroup = huddleGroups[nextIdx];
      if (!nextGroup?.items?.length) continue;
      if (user?.id && nextGroup.author.id === user.id) continue;
      setViewerGroupIdx(nextIdx);
      setViewerItemIdx(0);
      return;
    }
    closeHuddleViewer();
  }, [activeGroup, viewerItemIdx, standaloneGroup, viewerGroupIdx, huddleGroups, user?.id, closeHuddleViewer]);

  const goPrevHuddle = useCallback(() => {
    if (!activeGroup) {
      closeHuddleViewer();
      return;
    }
    if (viewerItemIdx > 0) {
      setViewerItemIdx((i) => i - 1);
      return;
    }
    if (!standaloneGroup && viewerGroupIdx !== null) {
      for (let prevIdx = viewerGroupIdx - 1; prevIdx >= 0; prevIdx -= 1) {
        const prevGroup = huddleGroups[prevIdx];
        if (!prevGroup?.items?.length) continue;
        if (user?.id && prevGroup.author.id === user.id) continue;
        setViewerGroupIdx(prevIdx);
        setViewerItemIdx(Math.max(0, prevGroup.items.length - 1));
        return;
      }
    }
    huddleElapsedRef.current = 0;
    setHuddleProgressPct(0);
  }, [activeGroup, viewerItemIdx, standaloneGroup, viewerGroupIdx, huddleGroups, user?.id, closeHuddleViewer]);

  const huddleSwipeResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dy > 10 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.4,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) {
          huddleDragY.setValue(gs.dy);
        }
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 110 || gs.vy > 0.9) {
          Animated.timing(huddleDragY, {
            toValue: 480,
            duration: 180,
            useNativeDriver: true,
          }).start(() => closeHuddleViewer());
        } else {
          Animated.spring(huddleDragY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 120,
            friction: 14,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(huddleDragY, { toValue: 0, useNativeDriver: true }).start();
      },
    })
  ).current;

  // Mark huddle as viewed & reset auto-advance progress until media finishes loading
  useEffect(() => {
    if (!activeHuddle) return;
    huddleElapsedRef.current = 0;
    setHuddleProgressPct(0);
    setHuddleMentionsOpen(false);
    // Text cards are ready immediately; images/thumbnails wait for onLoadEnd before timer starts
    const readyImmediately =
      activeHuddle.mediaType === 'text' ||
      (activeHuddle.mediaType === 'video' && !activeHuddle.thumbnailUrl);
    setHuddleMediaReady(readyImmediately);
    if (user) {
      void communityApi.viewHuddle(activeHuddle.id).catch(() => {});
    }
  }, [activeHuddle?.id, activeHuddle?.mediaType, activeHuddle?.thumbnailUrl, user]);

  // Smooth auto-advance timer (starts ONLY after media loads; pauses on hold or open sheet)
  const huddleShouldPause =
    !huddleMediaReady ||
    huddlePaused ||
    huddleHolding ||
    huddleViewersOpen ||
    huddleMentionsOpen ||
    Boolean(huddleVideoUrl) ||
    Boolean(sharePostState);

  useEffect(() => {
    if (!activeGroup || !activeHuddle || huddleShouldPause) return;
    const durationMs =
      activeHuddle.mediaType === 'video'
        ? Math.min(15000, Math.max(6000, (activeHuddle.durationSeconds || 8) * 1000))
        : 6000;
    const stepMs = 80;
    const timer = setInterval(() => {
      huddleElapsedRef.current += stepMs;
      const pct = Math.min(100, (huddleElapsedRef.current / durationMs) * 100);
      setHuddleProgressPct(pct);
      if (huddleElapsedRef.current >= durationMs) {
        clearInterval(timer);
        huddleElapsedRef.current = 0;
        advanceHuddle();
      }
    }, stepMs);
    return () => clearInterval(timer);
  }, [activeGroup, activeHuddle, huddleShouldPause, advanceHuddle]);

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
    const createParam = typeof params.create === 'string' ? params.create.trim() : '';
    if (!createParam) {
      handledCreateParamRef.current = null;
      return;
    }
    if (handledCreateParamRef.current === createParam) {
      return;
    }
    handledCreateParamRef.current = createParam;
    // Clear route param immediately so subsequent AuthContext refreshes (like follow/unfollow)
    // never re-open the Huddle or Post studio unexpectedly.
    router.setParams({ create: undefined } as never);
    if (!user?.id) {
      router.push('/login');
      return;
    }
    if (createParam === 'huddle') {
      setCreateHuddleOpen(true);
    } else if (createParam === 'text') {
      setEditingPost(null);
      setPostInitialMode('text');
      setPostModalOpen(true);
    } else if (createParam === 'photo') {
      setEditingPost(null);
      setPostInitialMode('photo');
      setPostModalOpen(true);
    } else if (createParam === 'post') {
      setPostInitialMode('default');
      openCreatePost();
    }
  }, [params.create, user?.id, openCreatePost]);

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
        if (asset.type === 'video' && asset.durationSeconds && asset.durationSeconds > 15.2) {
          setPostUploadError('Short videos in posts must be 15 seconds or less.');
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
    if (asset.type === 'video' && asset.durationSeconds && asset.durationSeconds > 15.2) {
      setHuddleUploadError('Huddle videos must be 15 seconds or less.');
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
    if (huddlePrivacy === 'team_only') {
      showNotice('err', 'Please use the Huddle Studio to select a team for team-only Huddles.');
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

  const handleShare = (post: SocialPostData) => {
    setSharePostState({
      postId: post.id,
      payload: {
        messageType: 'text',
        title: post.author?.name || 'MaidanLive Update',
        subtitle: post.sportType || undefined,
        textFallback: `${post.author?.name || 'MaidanLive'}: ${post.caption}`,
      },
    });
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
    { id: 'all', label: tr('All', 'सभी') },
    { id: 'following', label: tr('Following', 'फ़ॉलोइंग'), authOnly: true },
    { id: 'tournaments', label: tr('Tournaments', 'टूर्नामेंट') },
    { id: 'academies', label: tr('Academies', 'एकेडमी') },
    { id: 'teams', label: tr('Teams', 'टीमें') },
    { id: 'saved', label: tr('Saved', 'सहेजे गए'), authOnly: true },
  ];

  const handleOpenEntity = (route: string) => {
    router.push(route as never);
  };

  const visibleTabs = tabs.filter((t) => !t.authOnly || Boolean(user));
  visibleTabKeysRef.current = visibleTabs.map((t) => t.id);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={['top']}
    >
      <SwipeTabWrapper currentTab="explore" enabled={!isZoomingPost}>
        {/* Clean Explore Filter Navbar (no "Explore" title, no "+" button, auto-scrolling tabs) */}
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
          ]}
        >
          <IndependentHorizontalScroll
            ref={tabScrollRef}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabStrip}
            style={{ flex: 1 }}
            onLayout={(e) => {
              tabViewportWidthRef.current = e.nativeEvent.layout.width;
            }}
            onContentSizeChange={(w) => {
              tabContentWidthRef.current = w;
            }}
          >
            {visibleTabs.map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onLayout={(e) => {
                    tabLayoutsRef.current[item.id] = {
                      x: e.nativeEvent.layout.x,
                      width: e.nativeEvent.layout.width,
                    };
                  }}
                  onPress={() => handleSelectTopTab(item.id)}
                  style={[
                    styles.tabChip,
                    {
                      backgroundColor: active ? colors.brand : colors.surfaceMuted,
                      borderColor: active ? colors.brand : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabChipText,
                      { color: active ? '#FFFFFF' : colors.textBody },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </IndependentHorizontalScroll>
          <Pressable
            onPress={() => setEcosystemOpen(true)}
            style={[
              styles.iconTopBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            accessibilityLabel={tr('Sports Huddle Hub', 'स्पोर्ट्स हडल हब')}
          >
            <Trophy size={16} color={colors.brand} />
          </Pressable>
          <Pressable
            onPress={() => setFilterOpen(true)}
            style={[
              styles.iconTopBtn,
              {
                backgroundColor: colors.surface,
                borderColor: activeFilterCount > 0 ? colors.brand : colors.border,
              },
            ]}
            accessibilityLabel={tr('Filter updates', 'अपडेट फ़िल्टर करें')}
          >
            <SlidersHorizontal size={16} color={activeFilterCount > 0 ? colors.brand : colors.text} />
          </Pressable>
        </View>

        {pendingNewPosts.length > 0 ? (
          <Pressable
            onPress={applyPendingPosts}
            style={[styles.newUpdatesPill, { backgroundColor: colors.brand }]}
          >
            <ArrowUp size={13} color="#FFFFFF" />
            <Text style={styles.newUpdatesText}>
              {pendingNewPosts.length === 1
                ? '1 new update'
                : `${pendingNewPosts.length} new updates`}
            </Text>
          </Pressable>
        ) : null}

        <ScrollView
          scrollEnabled={!isZoomingPost}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: 0, gap: 0, backgroundColor: colors.bg },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={postsQuery.isRefetching && !postsQuery.isLoading}
              onRefresh={() => void onRefresh()}
              tintColor={colors.brand}
              colors={[colors.brand]}
              progressBackgroundColor={colors.surface}
            />
          }
        >
          {/* 24h Story Strip (exact match to webapp HuddleStrip — single My Story circle) */}
          <IndependentHorizontalScroll
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.huddleStrip,
              {
                backgroundColor: 'transparent',
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.border,
                paddingHorizontal: 14,
                paddingVertical: 12,
                alignItems: 'center',
                minWidth: '100%',
              },
            ]}
          >
            {(() => {
              const ownGroupIndex = huddleGroups.findIndex(
                (g) => g.isOwn || (user?.id && g.author?.id === user.id)
              );
              const ownGroup = ownGroupIndex >= 0 ? huddleGroups[ownGroupIndex] : null;
              const ownHasStory = Boolean(ownGroup && ownGroup.items && ownGroup.items.length > 0);
              const peerGroups = huddleGroups
                .map((g, idx) => ({ group: g, originalIndex: idx }))
                .filter(({ originalIndex }) => originalIndex !== ownGroupIndex);

              const openAddStory = () => {
                if (!user) {
                  router.push('/login');
                  return;
                }
                setCreateHuddleOpen(true);
              };

              return (
                <>
                  <View style={styles.myStoryTile}>
                    <View style={styles.myStoryAvatarWrap}>
                      <Pressable
                        onPress={() => {
                          if (ownHasStory) {
                            setStandaloneGroup(null);
                            setViewerItemIdx(0);
                            setViewerGroupIdx(ownGroupIndex);
                          } else {
                            openAddStory();
                          }
                        }}
                        accessibilityLabel={
                          ownHasStory
                            ? tr('View your story', 'अपनी स्टोरी देखें')
                            : tr('Add your story', 'अपनी स्टोरी जोड़ें')
                        }
                        style={[
                          styles.huddleRing,
                          !ownHasStory
                            ? { borderWidth: 0, width: 62, height: 62, borderRadius: 31 }
                            : ownGroup?.hasUnseen
                              ? { borderColor: colors.brand, borderWidth: 2.5, width: 62, height: 62, borderRadius: 31 }
                              : {
                                  borderColor: isDark ? 'rgba(255,255,255,0.25)' : '#CBD5E1',
                                  borderWidth: 2,
                                  width: 62,
                                  height: 62,
                                  borderRadius: 31,
                                },
                        ]}
                      >
                        <TeamAvatar
                          name={user?.name || 'M'}
                          logoUrl={user?.avatarUrl}
                          size={ownHasStory ? 54 : 60}
                        />
                      </Pressable>
                      <Pressable
                        onPress={openAddStory}
                        hitSlop={8}
                        accessibilityLabel={tr('Add to My Story', 'नई स्टोरी जोड़ें')}
                        style={[
                          styles.myStoryPlusBadge,
                          {
                            backgroundColor: colors.brand,
                            borderColor: colors.surface,
                          },
                        ]}
                      >
                        <Plus size={13} color="#FFFFFF" strokeWidth={3} />
                      </Pressable>
                    </View>
                    <Text
                      style={[styles.myStoryLabel, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {tr('My Story', 'मेरी स्टोरी')}
                    </Text>
                  </View>

                  {peerGroups.length === 0 && !ownHasStory ? (
                    <Text
                      style={[styles.storyHintText, { color: colors.muted }]}
                      numberOfLines={2}
                    >
                      {tr(
                        'Tap Your Story or + to share a 24h match story.',
                        '24 घंटे की मैच स्टोरी शेयर करने के लिए My Story या + दबाएँ।'
                      )}
                    </Text>
                  ) : (
                    peerGroups.map(({ group: g, originalIndex }) => {
                      const shortName =
                        g.author.name?.trim().split(/\s+/)[0] ||
                        g.author.username ||
                        'Player';
                      return (
                        <Pressable
                          key={g.author.id || originalIndex}
                          onPress={() => {
                            setStandaloneGroup(null);
                            setViewerItemIdx(0);
                            setViewerGroupIdx(originalIndex);
                          }}
                          style={styles.huddleTile}
                        >
                          <View
                            style={[
                              styles.huddleRing,
                              g.hasUnseen
                                ? { borderColor: colors.brand, borderWidth: 2.5 }
                                : {
                                    borderColor: isDark ? 'rgba(255,255,255,0.22)' : '#CBD5E1',
                                    borderWidth: 1.5,
                                  },
                            ]}
                          >
                            <TeamAvatar
                              name={g.author.name}
                              logoUrl={g.author.avatarUrl}
                              size={54}
                            />
                          </View>
                          <Text
                            style={[
                              styles.huddleLabel,
                              {
                                color: g.hasUnseen ? colors.text : colors.muted,
                                fontWeight: g.hasUnseen ? '700' : '500',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {shortName}
                          </Text>
                        </Pressable>
                      );
                    })
                  )}
                </>
              );
            })()}
          </IndependentHorizontalScroll>

        {postsQuery.isLoading ? (
          <FeedSkeletonList count={3} />
        ) : postsQuery.isError && posts.length === 0 ? (
          <View style={[styles.emptyCard, { margin: 14, backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AlertTriangle size={28} color={colors.live} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Could not load updates</Text>
            <Text style={[styles.mutedText, { color: colors.muted, textAlign: 'center' }]}>
              {extractApiError(postsQuery.error, 'Please try again.')}
            </Text>
            <Pressable
              onPress={() => void postsQuery.refetch()}
              style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
            >
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : filteredPosts.length === 0 ? (
          <View style={[styles.emptyCard, { margin: 14, backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {tab === 'following'
                ? 'No updates from people you follow'
                : tab === 'saved'
                  ? 'No saved updates yet'
                  : 'No community updates yet'}
            </Text>
            <Text style={[styles.mutedText, { color: colors.muted, textAlign: 'center' }]}>
              {activeFilterCount > 0
                ? 'Try resetting your filters to browse more updates.'
                : 'Share match news, squad moments, or announcements with the community.'}
            </Text>
            {activeFilterCount > 0 ? (
              <Pressable
                onPress={() => {
                  handleSelectTopTab('all');
                  setSportFilter('');
                  setMediaFilter('all');
                  setSort('recent');
                }}
                style={[styles.secondaryBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>{tr('Reset Filters', 'फ़िल्टर रीसेट करें')}</Text>
              </Pressable>
            ) : (
              <Pressable onPress={openCreatePost} style={[styles.primaryBtn, { backgroundColor: colors.brand }]}>
                <Plus size={15} color="#FFFFFF" />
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
                onZoomChange={setIsZoomingPost}
              />
            ))}

            {postsQuery.hasNextPage ? (
              <Pressable
                disabled={postsQuery.isFetchingNextPage}
                onPress={() => void postsQuery.fetchNextPage()}
                style={[
                  styles.secondaryBtn,
                  {
                    marginHorizontal: 14,
                    marginVertical: 14,
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  postsQuery.isFetchingNextPage && { opacity: 0.6 },
                ]}
              >
                {postsQuery.isFetchingNextPage ? (
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                    Load More Updates
                  </Text>
                )}
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>
      </SwipeTabWrapper>

      <SportsEcosystemModal
        visible={ecosystemOpen}
        onClose={() => setEcosystemOpen(false)}
        onSelectSuggestion={() => {
          setCreateHuddleOpen(true);
        }}
      />

      {/* Filter Modal */}
      <Modal
        visible={filterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setFilterOpen(false)}>
          <Pressable
            style={[styles.dialogCard, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
            onPress={() => {}}
          >
            <View style={styles.dialogHeader}>
              <Text style={[styles.dialogTitle, { color: colors.text }]}>{tr('Filter Updates', 'अपडेट फ़िल्टर करें')}</Text>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                <X size={20} color={colors.text} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textBody }]}>Sport</Text>
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setSportFilter('')}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: !sportFilter ? colors.brand : colors.surfaceMuted,
                    borderColor: !sportFilter ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: !sportFilter ? '#FFFFFF' : colors.textBody },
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
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? colors.brand : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? '#FFFFFF' : colors.textBody },
                      ]}
                    >
                      {sp}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textBody }]}>Media Type</Text>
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
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? colors.brand : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? '#FFFFFF' : colors.textBody },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textBody }]}>Sort</Text>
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
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? colors.brand : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? '#FFFFFF' : colors.textBody },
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
                  handleSelectTopTab('all');
                  setSportFilter('');
                  setMediaFilter('all');
                  setSort('recent');
                }}
                style={[styles.secondaryBtn, { flex: 1, backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>{tr('Reset', 'रीसेट')}</Text>
              </Pressable>
              <Pressable
                onPress={() => setFilterOpen(false)}
                style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.brand }]}
              >
                <Text style={styles.primaryBtnText}>{tr('Apply', 'लागू करें')}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Multi-Step Post Studio (Select -> Edit -> Publish) */}
      <PostStudioModal
        open={postModalOpen}
        editingPost={editingPost}
        initialMode={postInitialMode}
        onClose={() => {
          setPostModalOpen(false);
          setEditingPost(null);
        }}
        onSaved={(saved, mode) => {
          if (mode === 'edit') {
            updatePostsCache((prev) =>
              prev.map((p) => (p.id === saved.id ? saved : p))
            );
            showNotice('ok', 'Post updated.');
          } else {
            prependPost(saved);
            showNotice('ok', 'Post published!');
          }
        }}
      />

      {/* Multi-Step Huddle Studio (Select -> Edit -> Share) */}
      <HuddleStudioModal
        open={createHuddleOpen}
        onClose={() => setCreateHuddleOpen(false)}
        onCreated={() => {
          void huddlesQuery.refetch();
          showNotice('ok', 'Huddle shared!');
        }}
      />

      {/* Huddle Viewer Modal */}
      <Modal
        visible={Boolean(activeGroup && activeHuddle)}
        animationType="fade"
        onRequestClose={closeHuddleViewer}
      >
        <SafeAreaView style={styles.huddleViewerBg} edges={['top', 'bottom']}>
          {activeGroup && activeHuddle ? (
            <Animated.View
              {...huddleSwipeResponder.panHandlers}
              style={{ flex: 1, transform: [{ translateY: huddleDragY }] }}
            >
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
                      {formatRelativeTime(activeHuddle.createdAt)}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                  {user && activeHuddle.authorUserId === user.id ? (
                    <Pressable
                      onPress={() => void handleDeleteHuddle(activeHuddle.id)}
                      hitSlop={8}
                      accessibilityLabel="Delete huddle"
                    >
                      <Trash2 size={20} color={COLORS.live} />
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={closeHuddleViewer}
                    hitSlop={8}
                    accessibilityLabel="Close huddle"
                  >
                    <X size={24} color={COLORS.white} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.huddleProgressRow}>
                {activeGroup.items.map((it, idx) => (
                  <View key={it.id} style={styles.huddleProgressSeg}>
                    <View
                      style={{
                        height: '100%',
                        borderRadius: 99,
                        backgroundColor: COLORS.brand,
                        width:
                          idx < viewerItemIdx
                            ? '100%'
                            : idx === viewerItemIdx
                              ? `${huddleProgressPct}%`
                              : '0%',
                      }}
                    />
                  </View>
                ))}
              </View>

              <Pressable
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0) setHuddleStageWidth(w);
                }}
                onPressIn={() => {
                  wasHoldingRef.current = false;
                  clearHoldTimer();
                  holdTimerRef.current = setTimeout(() => {
                    wasHoldingRef.current = true;
                    setHuddleHolding(true);
                  }, 170);
                }}
                onPressOut={(e) => {
                  clearHoldTimer();
                  if (wasHoldingRef.current) {
                    wasHoldingRef.current = false;
                    setHuddleHolding(false);
                    return;
                  }
                  const x = e.nativeEvent.locationX;
                  const stageW = Math.max(1, huddleStageWidth);
                  if (x < stageW * 0.34) {
                    goPrevHuddle();
                  } else if (x > stageW * 0.66) {
                    advanceHuddle();
                  }
                }}
                style={styles.huddleStage}
              >
                {activeHuddle.reshareMetadata?.authorName ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 12,
                      zIndex: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 99,
                      backgroundColor: 'rgba(15,23,42,0.72)',
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                      Reshared from @{activeHuddle.reshareMetadata.authorName}
                    </Text>
                  </View>
                ) : null}

                {huddlePaused || huddleHolding ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 12,
                      zIndex: 8,
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 99,
                      backgroundColor: 'rgba(0,0,0,0.6)',
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: '800' }}>
                      PAUSED
                    </Text>
                  </View>
                ) : null}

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
                        setHuddleVideoUrl(url);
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
                        onLoadEnd={() => setHuddleMediaReady(true)}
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
                    onLoad={() => setHuddleMediaReady(true)}
                    onLoadEnd={() => setHuddleMediaReady(true)}
                    onError={() => setHuddleMediaReady(true)}
                    style={styles.huddleImageStage}
                    resizeMode="contain"
                  />
                )}

                {activeHuddle.mediaType !== 'text' && !huddleMediaReady ? (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 12,
                    }}
                  >
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: 'rgba(0,0,0,0.55)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    </View>
                  </View>
                ) : null}

                {/* Interactive Sticker Overlays (Polls & Question Boxes) */}
                {(activeHuddle.interactiveStickers || []).length > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 58,
                      left: 16,
                      right: 16,
                      gap: 8,
                      zIndex: 9,
                    }}
                  >
                    {(activeHuddle.interactiveStickers || []).slice(0, 2).map((stk) =>
                      stk.type === 'poll' && Array.isArray(stk.options) ? (
                        <View
                          key={stk.id}
                          style={{
                            backgroundColor: 'rgba(15,23,42,0.88)',
                            borderRadius: 16,
                            padding: 12,
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.16)',
                            gap: 8,
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                            {stk.question || stk.label || 'Poll'}
                          </Text>
                          {stk.options.map((opt) => (
                            <Pressable
                              key={opt.id}
                              disabled={huddleVoteBusyId === opt.id}
                              onPress={async () => {
                                if (!user) {
                                  router.push('/login');
                                  return;
                                }
                                setHuddleVoteBusyId(opt.id);
                                try {
                                  await communityApi.voteHuddleSticker(
                                    activeHuddle.id,
                                    stk.id,
                                    opt.id
                                  );
                                  showNotice('ok', 'Vote submitted!');
                                  void huddlesQuery.refetch();
                                } catch (err) {
                                  showNotice('err', extractApiError(err, 'Could not vote.'));
                                } finally {
                                  setHuddleVoteBusyId(null);
                                }
                              }}
                              style={{
                                backgroundColor:
                                  stk.myVoteOptionId === opt.id
                                    ? COLORS.brand
                                    : 'rgba(255,255,255,0.14)',
                                borderRadius: 10,
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                              }}
                            >
                              <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' }}>
                                {opt.text}
                              </Text>
                              {typeof opt.votes === 'number' ? (
                                <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>
                                  {opt.votes}
                                </Text>
                              ) : null}
                            </Pressable>
                          ))}
                        </View>
                      ) : stk.type === 'question' ? (
                        <View
                          key={stk.id}
                          style={{
                            backgroundColor: 'rgba(15,23,42,0.88)',
                            borderRadius: 16,
                            padding: 12,
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.16)',
                            gap: 8,
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                            {stk.question || stk.label || 'Ask a question'}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <TextInput
                              value={huddleStickerReply}
                              onChangeText={setHuddleStickerReply}
                              placeholder="Type your reply..."
                              placeholderTextColor="rgba(255,255,255,0.55)"
                              style={{
                                flex: 1,
                                color: '#FFFFFF',
                                backgroundColor: 'rgba(255,255,255,0.12)',
                                borderRadius: 10,
                                paddingHorizontal: 10,
                                paddingVertical: 7,
                                fontSize: 12.5,
                              }}
                            />
                            <Pressable
                              disabled={huddleStickerReplyBusy || !huddleStickerReply.trim()}
                              onPress={async () => {
                                if (!user) {
                                  router.push('/login');
                                  return;
                                }
                                setHuddleStickerReplyBusy(true);
                                try {
                                  await communityApi.replyHuddleSticker(
                                    activeHuddle.id,
                                    stk.id,
                                    huddleStickerReply.trim()
                                  );
                                  setHuddleStickerReply('');
                                  showNotice('ok', 'Reply sent!');
                                } catch (err) {
                                  showNotice('err', extractApiError(err, 'Could not send reply.'));
                                } finally {
                                  setHuddleStickerReplyBusy(false);
                                }
                              }}
                              style={{
                                backgroundColor: COLORS.brand,
                                borderRadius: 10,
                                paddingHorizontal: 12,
                                justifyContent: 'center',
                              }}
                            >
                              <Send size={14} color="#FFFFFF" />
                            </Pressable>
                          </View>
                        </View>
                      ) : stk.label ? (
                        <View
                          key={stk.id}
                          style={{
                            alignSelf: 'center',
                            backgroundColor: 'rgba(15,23,42,0.78)',
                            borderRadius: 12,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
                            {stk.label}
                          </Text>
                        </View>
                      ) : null
                    )}
                  </View>
                ) : null}

                {/* Floating @ Mentions Button (exact match to webapp HuddleViewerModal) */}
                {(() => {
                  const isOwnStory = Boolean(
                    activeGroup?.isOwn ||
                      (user?.id && activeHuddle.authorUserId === user.id)
                  );
                  const canSeePeople =
                    isOwnStory || activeHuddle.showMentionedPeople !== false;
                  const peopleCount = canSeePeople
                    ? (activeHuddle.mentionedUsers || []).filter(
                        (u) => u && u.id && (u.name || u.username)
                      ).length
                    : 0;
                  const entityCount = (activeHuddle.entityMentions || []).filter(
                    (em) => em && em.entityId && em.name
                  ).length;
                  const totalMentions = peopleCount + entityCount;
                  if (totalMentions === 0) return null;
                  return (
                    <Pressable
                      onPress={() => setHuddleMentionsOpen(true)}
                      accessibilityLabel="View mentions"
                      style={{
                        position: 'absolute',
                        bottom: 16,
                        right: 16,
                        zIndex: 15,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: COLORS.brand,
                        borderWidth: 2,
                        borderColor: 'rgba(255,255,255,0.9)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        shadowColor: COLORS.brand,
                        shadowOpacity: 0.5,
                        shadowRadius: 10,
                        elevation: 8,
                      }}
                    >
                      <AtSign size={20} color="#FFFFFF" strokeWidth={2.5} />
                      {totalMentions > 1 ? (
                        <View
                          style={{
                            position: 'absolute',
                            top: -4,
                            right: -4,
                            minWidth: 18,
                            height: 18,
                            borderRadius: 9,
                            backgroundColor: '#0F172A',
                            borderWidth: 1.5,
                            borderColor: '#FFFFFF',
                            alignItems: 'center',
                            justifyContent: 'center',
                            paddingHorizontal: 3,
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
                            {totalMentions}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })()}
              </Pressable>

              {/* Bottom Caption, Views Count (Bottom Left) & Share (Bottom Right) — exact webapp layout */}
              <View style={styles.huddleBottomBar}>
                {activeHuddle.caption && activeHuddle.mediaType !== 'text' ? (
                  <Text style={styles.huddleCaptionText} numberOfLines={3}>
                    {activeHuddle.caption}
                  </Text>
                ) : null}
                <View style={styles.huddleBottomActions}>
                  <View>
                    {user && (activeGroup.isOwn || activeHuddle.authorUserId === user.id) ? (
                      <Pressable
                        onPress={() => setHuddleViewersOpen(true)}
                        accessibilityLabel="View huddle viewers"
                        style={styles.huddleViewsBtn}
                      >
                        <Eye size={15} color="#FFFFFF" />
                        <Text style={styles.huddleViewsText}>
                          {activeHuddle.viewsCount}{' '}
                          {activeHuddle.viewsCount === 1 ? 'view' : 'views'}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => {
                      setHuddlePaused(true);
                      setSharePostState({
                        postId: '',
                        payload: {
                          messageType: 'shared_huddle',
                          title: `${activeGroup.author.name}'s Huddle`,
                          subtitle:
                            activeHuddle.caption ||
                            activeHuddle.textCard?.text ||
                            activeHuddle.sportType,
                          textFallback:
                            activeHuddle.caption ||
                            activeHuddle.textCard?.text ||
                            'Check out this Huddle on MaidanLive!',
                          sharedPayload: {
                            huddleId: activeHuddle.id,
                            authorName: activeGroup.author.name,
                            mediaUrl: activeHuddle.mediaUrl,
                            mediaType: activeHuddle.mediaType,
                          },
                        },
                      });
                    }}
                    accessibilityLabel="Share huddle"
                    style={styles.huddleShareBtn}
                  >
                    <Send size={14} color="#FFFFFF" />
                    <Text style={styles.huddleShareText}>Share</Text>
                  </Pressable>
                </View>
              </View>

              {/* Webapp-matching Mentions Bottom Sheet inside Huddle Viewer */}
              {huddleMentionsOpen ? (
                <Pressable
                  onPress={() => setHuddleMentionsOpen(false)}
                  style={styles.huddleMentionsOverlay}
                >
                  <Pressable
                    onPress={() => {}}
                    style={[
                      styles.huddleMentionsSheet,
                      {
                        backgroundColor: isDark ? '#0F1623' : '#FFFFFF',
                        borderTopColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                      },
                    ]}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 4,
                        borderRadius: 99,
                        backgroundColor: isDark ? '#475569' : '#CBD5E1',
                        alignSelf: 'center',
                        marginTop: 10,
                      }}
                    />
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingHorizontal: 18,
                        paddingVertical: 12,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                      }}
                    >
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text
                          style={{
                            fontSize: 17,
                            fontWeight: '800',
                            color: isDark ? '#FFFFFF' : '#0F172A',
                          }}
                        >
                          {(activeHuddle.entityMentions || []).length > 0
                            ? 'Mentions'
                            : 'Mentioned People'}
                        </Text>
                        {(activeGroup.isOwn ||
                          (user?.id && activeHuddle.authorUserId === user.id)) &&
                        (activeHuddle.mentionedUsers || []).length > 0 &&
                        activeHuddle.showMentionedPeople === false ? (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 4,
                              marginTop: 3,
                            }}
                          >
                            <EyeOff size={12} color={COLORS.brand} />
                            <Text
                              style={{
                                fontSize: 11,
                                color: isDark ? '#94A3B8' : '#64748B',
                                fontWeight: '500',
                              }}
                            >
                              People hidden from other viewers · Teams, Academies &amp; Tournaments stay visible
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Pressable onPress={() => setHuddleMentionsOpen(false)} hitSlop={8}>
                        <X size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                      </Pressable>
                    </View>
                    <ScrollView contentContainerStyle={{ padding: 12, gap: 6 }}>
                      {(() => {
                        const isOwnStory = Boolean(
                          activeGroup.isOwn ||
                            (user?.id && activeHuddle.authorUserId === user.id)
                        );
                        const canSeePeople =
                          isOwnStory || activeHuddle.showMentionedPeople !== false;
                        const people = canSeePeople
                          ? (activeHuddle.mentionedUsers || []).filter(
                              (u) => u && u.id && (u.name || u.username)
                            )
                          : [];
                        const entities = (activeHuddle.entityMentions || []).filter(
                          (em) => em && em.entityId && em.name
                        );
                        return (
                          <>
                            {entities.length > 0 ? (
                              <>
                                {people.length > 0 ? (
                                  <Text
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: '800',
                                      textTransform: 'uppercase',
                                      color: isDark ? '#94A3B8' : '#64748B',
                                      paddingHorizontal: 6,
                                      paddingTop: 2,
                                    }}
                                  >
                                    Teams, Academies &amp; Tournaments
                                  </Text>
                                ) : null}
                                {entities.map((m, idx) => (
                                  <Pressable
                                    key={`em-${m.entityType}-${m.entityId}-${idx}`}
                                    onPress={() => {
                                      setHuddleMentionsOpen(false);
                                      closeHuddleViewer();
                                      if (m.entityType === 'team') {
                                        router.push(`/teams/${encodeURIComponent(m.entityId)}` as never);
                                      } else if (m.entityType === 'academy') {
                                        router.push(`/academies/${encodeURIComponent(m.entityId)}` as never);
                                      } else if (m.entityType === 'tournament') {
                                        router.push(`/tournament/${encodeURIComponent(m.entityId)}` as never);
                                      }
                                    }}
                                    style={styles.huddleMentionRow}
                                  >
                                    <TeamAvatar name={m.name} logoUrl={m.avatarUrl} size={38} />
                                    <View style={{ flex: 1 }}>
                                      <Text
                                        style={{
                                          fontSize: 14,
                                          fontWeight: '700',
                                          color: isDark ? '#FFFFFF' : '#0F172A',
                                        }}
                                        numberOfLines={1}
                                      >
                                        {m.name}
                                      </Text>
                                      <Text
                                        style={{
                                          fontSize: 11.5,
                                          color: isDark ? '#94A3B8' : '#64748B',
                                          textTransform: 'capitalize',
                                        }}
                                      >
                                        {m.entityType}
                                      </Text>
                                    </View>
                                  </Pressable>
                                ))}
                              </>
                            ) : null}
                            {people.length > 0 ? (
                              <>
                                {entities.length > 0 ? (
                                  <Text
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: '800',
                                      textTransform: 'uppercase',
                                      color: isDark ? '#94A3B8' : '#64748B',
                                      paddingHorizontal: 6,
                                      paddingTop: 6,
                                    }}
                                  >
                                    People
                                  </Text>
                                ) : null}
                                {people.map((u, idx) => (
                                  <Pressable
                                    key={`mu-${u.id}-${idx}`}
                                    onPress={() => {
                                      setHuddleMentionsOpen(false);
                                      closeHuddleViewer();
                                      router.push(`/users/${encodeURIComponent(u.id)}` as never);
                                    }}
                                    style={styles.huddleMentionRow}
                                  >
                                    <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={38} />
                                    <View style={{ flex: 1 }}>
                                      <Text
                                        style={{
                                          fontSize: 14,
                                          fontWeight: '700',
                                          color: isDark ? '#FFFFFF' : '#0F172A',
                                        }}
                                        numberOfLines={1}
                                      >
                                        {u.name}
                                      </Text>
                                      {u.username ? (
                                        <Text
                                          style={{
                                            fontSize: 11.5,
                                            color: isDark ? '#94A3B8' : '#64748B',
                                          }}
                                        >
                                          @{u.username}
                                        </Text>
                                      ) : null}
                                    </View>
                                  </Pressable>
                                ))}
                              </>
                            ) : null}
                          </>
                        );
                      })()}
                    </ScrollView>
                  </Pressable>
                </Pressable>
              ) : null}
            </Animated.View>
          ) : null}
        </SafeAreaView>
      </Modal>

      <HuddleViewersModal
        visible={huddleViewersOpen}
        huddleId={activeHuddle?.id || null}
        viewsCount={activeHuddle?.viewsCount || 0}
        onClose={() => setHuddleViewersOpen(false)}
      />

      <VideoPlayerModal
        visible={Boolean(huddleVideoUrl)}
        url={huddleVideoUrl || ''}
        title={activeGroup?.author.name || 'Huddle Video'}
        onClose={() => setHuddleVideoUrl(null)}
      />

      {/* Comments Modal */}
      <Modal
        visible={Boolean(commentsPost)}
        animationType="slide"
        onRequestClose={() => setCommentsPost(null)}
      >
        <SafeAreaView style={[styles.modalScreen, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={[styles.modalHeader, { backgroundColor: colors.headerBg, borderBottomColor: colors.border }]}>
              <Text style={[styles.dialogTitle, { color: colors.text }]}>
                Comments ({commentsPost?.commentsCount || comments.length})
              </Text>
              <Pressable onPress={() => setCommentsPost(null)} hitSlop={8}>
                <X size={20} color={colors.text} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              {commentsLoading ? (
                <ActivityIndicator size="small" color={colors.brand} />
              ) : comments.length === 0 ? (
                <Text style={[styles.mutedText, { color: colors.muted }]}>
                  No comments yet. Start the conversation!
                </Text>
              ) : (
                comments.map((c) => {
                  const mine = Boolean(user && c.userId === user.id);
                  return (
                    <View key={c.id} style={[styles.commentRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <TeamAvatar
                        name={c.author?.name || 'User'}
                        logoUrl={c.author?.avatarUrl}
                        size={32}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.commentAuthor, { color: colors.text }]}>
                          {c.author?.name || 'User'}{' '}
                          <Text style={[styles.commentTime, { color: colors.muted }]}>
                            {formatRelativeTime(c.createdAt)}
                          </Text>
                        </Text>
                        <Text style={[styles.commentBody, { color: colors.textBody }]}>{c.text}</Text>
                      </View>
                      {mine ? (
                        <Pressable
                          onPress={() => void handleDeleteComment(c.id)}
                          hitSlop={8}
                        >
                          <Trash2 size={14} color={colors.live} />
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>
            <View style={[styles.composer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder={user ? 'Add a comment...' : 'Sign in to comment'}
                placeholderTextColor={colors.muted}
                style={[styles.composerInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                editable={Boolean(user)}
                maxLength={600}
              />
              <Pressable
                disabled={commentBusy || !commentText.trim() || !user}
                onPress={() => void handleAddComment()}
                style={[
                  styles.sendBtn,
                  { backgroundColor: colors.brand },
                  (commentBusy || !commentText.trim() || !user) && { opacity: 0.5 },
                ]}
              >
                {commentBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={16} color="#FFFFFF" />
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
        <Pressable
          style={styles.overlay}
          onPress={() => { if (!deleteBusy) setDeleteTarget(null); }}
        >
          <Pressable
            style={[styles.dialogCard, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
            onPress={() => {}}
          >
            <Text style={[styles.dialogTitle, { color: colors.text }]}>{tr('Delete Update?', 'अपडेट हटाएं?')}</Text>
            <Text style={[styles.mutedText, { color: colors.textBody }]}>
              {tr(
                'This post will be permanently removed from the community feed.',
                'यह पोस्ट कम्युनिटी फ़ीड से स्थायी रूप से हट जाएगी।'
              )}
            </Text>
            <View style={styles.dialogActions}>
              <Pressable
                disabled={deleteBusy}
                onPress={() => setDeleteTarget(null)}
                style={[styles.secondaryBtn, { flex: 1, backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>{tr('Cancel', 'रद्द करें')}</Text>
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
                  {deleteBusy ? tr('Deleting...', 'हटा रहा है...') : tr('Delete', 'हटाएं')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Report Post Modal */}
      <Modal
        visible={Boolean(reportTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!reportBusy) setReportTarget(null); }}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => { if (!reportBusy) setReportTarget(null); }}
        >
          <Pressable
            style={[styles.dialogCard, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
            onPress={() => {}}
          >
            <View style={styles.dialogHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Flag size={16} color={COLORS.live} />
                <Text style={[styles.dialogTitle, { color: colors.text }]}>{tr('Report Update', 'अपडेट की रिपोर्ट करें')}</Text>
              </View>
              <Pressable onPress={() => setReportTarget(null)} hitSlop={8}>
                <X size={20} color={colors.text} />
              </Pressable>
            </View>
            <View style={styles.chipRow}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReportReason(r)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: reportReason === r ? colors.brand : colors.surfaceMuted,
                      borderColor: reportReason === r ? colors.brand : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: reportReason === r ? '#FFFFFF' : colors.textBody },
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
              placeholder={tr('Optional details...', 'वैकल्पिक विवरण...')}
              placeholderTextColor={colors.muted}
              style={[
                styles.input,
                {
                  minHeight: 72,
                  textAlignVertical: 'top',
                  color: colors.text,
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
              multiline
              maxLength={350}
            />
            <Pressable
              disabled={reportBusy}
              onPress={() => void handleSubmitReport()}
              style={[styles.dangerBtn, reportBusy && { opacity: 0.6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {reportBusy ? tr('Submitting...', 'सबमिट हो रहा है...') : tr('Submit Report', 'रिपोर्ट भेजें')}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <ShareToChatModal
        visible={Boolean(sharePostState)}
        payload={sharePostState?.payload ?? null}
        onClose={() => setSharePostState(null)}
        onShared={() => {
          if (!sharePostState) return;
          const pid = sharePostState.postId;
          void communityApi
            .recordShare(pid)
            .then((res) => {
              if (res) {
                updatePostsCache((prev) =>
                  prev.map((p) =>
                    p.id === pid ? { ...p, sharesCount: res.sharesCount } : p
                  )
                );
              }
            })
            .catch(() => {});
        }}
      />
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
    backgroundColor: 'transparent',
  },
  addHuddleRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: COLORS.brand,
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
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
    backgroundColor: 'transparent',
  },
  huddleRingUnseen: {
    borderColor: COLORS.brand,
  },
  huddleRingSeen: {
    borderColor: COLORS.borderStrong,
  },
  myStoryTile: {
    alignItems: 'center',
    gap: 5,
    marginRight: 4,
    backgroundColor: 'transparent',
  },
  myStoryAvatarWrap: {
    position: 'relative',
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myStoryPlusBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myStoryLabel: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  storyHintText: {
    fontSize: 13.5,
    fontWeight: '500',
    marginLeft: 12,
    flexShrink: 1,
    maxWidth: 260,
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
  huddleBottomBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: 'rgba(0,0,0,0.75)',
    gap: 10,
  },
  huddleBottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  huddleViewsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  huddleViewsText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  huddleShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  huddleShareText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  huddleMentionsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
    zIndex: 40,
  },
  huddleMentionsSheet: {
    maxHeight: '62%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 16,
  },
  huddleMentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 12,
  },
  huddleCaptionText: {
    color: COLORS.white,
    fontSize: 13.5,
    lineHeight: 19,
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

export default function UpdatesScreenRoute() {
  const inPager = useIsInsidePagerSlot();
  if (!inPager) return null;
  return <UpdatesScreenContent />;
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Film,
  LayoutGrid,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import {
  communityService,
  type HuddleGroup,
  type HuddleItem,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import {
  reelService,
  type ReelItem,
  type ReelsFeedPage,
} from '../../services/community/reelService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';
import { HuddleStrip } from '../../components/community/HuddleStrip.tsx';
import { CreateHuddleModal } from '../../components/community/CreateHuddleModal.tsx';
import { HuddleViewerModal } from '../../components/community/HuddleViewerModal.tsx';
import { PostCard } from '../../components/community/PostCard.tsx';
import { CreatePostModal } from '../../components/community/CreatePostModal.tsx';
import { CommentsSheetModal } from '../../components/community/CommentsSheetModal.tsx';
import {
  ShareContentModal,
  type ShareModalPayload,
} from '../../components/community/ShareContentModal.tsx';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';
import {
  ReelPlayerCard,
  type ReelLifecycleState,
} from '../../components/community/ReelPlayerCard.tsx';
import { ReelCommentsDrawer } from '../../components/community/ReelCommentsDrawer.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { ListSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import {
  useHuddlesQuery,
  usePostsFeedInfiniteQuery,
} from '../../hooks/queries/useCommunityQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';
import { hapticLight } from '../../utils/haptics.ts';
import { useUndoToast } from '../../context/UndoToastContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

type UpdatesViewMode = 'all' | 'skills';
type FeedTab = 'all' | 'following' | 'tournaments' | 'academies' | 'teams' | 'saved';
type PostsFeedPage = Awaited<ReturnType<typeof communityService.listPosts>>;
type HuddlesResponse = Awaited<ReturnType<typeof communityService.listHuddles>>;

export function UpdatesPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lowDataMode, toggleLowDataMode } = useLowDataMode();
  const isLoggedIn = Boolean(customerUser);

  const hiddenStorageKey = `maidanlive_hidden_posts_${customerUser?.id || 'guest'}`;
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(hiddenStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(hiddenStorageKey, JSON.stringify(hiddenPostIds));
    } catch {
      // ignore storage errors
    }
  }, [hiddenPostIds, hiddenStorageKey]);

  const [viewMode, setViewMode] = useState<UpdatesViewMode>(() =>
    searchParams.get('tab') === 'skills' ? 'skills' : 'all'
  );
  const [tab, setTab] = useState<FeedTab>('all');
  const [sportFilter, setSportFilter] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [filterOpen, setFilterOpen] = useState(false);

  const activeFilterCount =
    (tab !== 'all' ? 1 : 0) + (sportFilter ? 1 : 0) + (sort !== 'recent' ? 1 : 0);

  const category =
    tab === 'tournaments'
      ? 'TOURNAMENT_ANNOUNCEMENT'
      : tab === 'academies'
        ? 'ACADEMY_ANNOUNCEMENT'
        : tab === 'teams'
          ? 'TEAM_UPDATE'
          : undefined;

  const feedFilters = useMemo(
    () => ({
      category,
      sportType: sportFilter || undefined,
      followingOnly: tab === 'following',
      savedOnly: tab === 'saved',
      sort,
      limit: 15,
    }),
    [category, sportFilter, tab, sort]
  );

  const huddlesQuery = useHuddlesQuery(true);
  const postsQuery = usePostsFeedInfiniteQuery(feedFilters, viewMode === 'all');

  // Inline Skills (vertical Reels) feed when Skills mode is active
  const skillsFilters = useMemo(
    () => ({ sportType: sportFilter || '', limit: 8 }),
    [sportFilter]
  );
  const skillsFeedKey = queryKeys.reelsFeed(customerScope, skillsFilters);
  const skillsQuery = useInfiniteQuery({
    queryKey: skillsFeedKey,
    initialPageParam: null as string | null,
    enabled: viewMode === 'skills',
    queryFn: ({ pageParam }) =>
      reelService.listReels(
        {
          cursor: pageParam,
          limit: 8,
          sportType: sportFilter || undefined,
        },
        isCustomer
      ),
    getNextPageParam: (lastPage) => (lastPage?.hasMore ? lastPage.nextCursor : undefined),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  const skillsReels = useMemo(() => {
    const pages = skillsQuery.data?.pages || [];
    const merged: ReelItem[] = [];
    const seen = new Set<string>();
    for (const p of pages) {
      for (const r of p.reels || []) {
        if (!seen.has(r.id)) {
          seen.add(r.id);
          merged.push(r);
        }
      }
    }
    return merged;
  }, [skillsQuery.data]);

  const huddleGroups = huddlesQuery.data?.groups ?? [];
  const loadingHuddles = huddlesQuery.isLoading && !huddlesQuery.data;

  const posts = useMemo(() => {
    const pages = postsQuery.data?.pages ?? [];
    const seen = new Set<string>(hiddenPostIds);
    const list: SocialPostData[] = [];
    for (const pg of pages) {
      for (const p of pg.posts || []) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        list.push(p);
      }
    }
    return list;
  }, [postsQuery.data, hiddenPostIds]);

  const loadingPosts = postsQuery.isLoading && !postsQuery.data;
  const loadingMore = postsQuery.isFetchingNextPage;
  const hasMore = Boolean(postsQuery.hasNextPage);
  const error =
    postsQuery.isError && posts.length === 0
      ? extractApiError(postsQuery.error, 'Unable to load community updates.')
      : null;

  useScrollRestoration(`updates-${tab}-${sportFilter}-${sort}`, {
    ready: !loadingPosts,
  });

  const [createHuddleOpen, setCreateHuddleOpen] = useState(false);
  const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);
  const [viewerItemId, setViewerItemId] = useState<string | null>(null);
  const viewerOpenRef = useRef(false);
  const pendingHuddleRefreshRef = useRef(false);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  viewerOpenRef.current = viewerGroupIdx !== null;

  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SocialPostData | null>(null);
  const [commentsPost, setCommentsPost] = useState<SocialPostData | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareModalPayload | null>(null);
  const [standaloneHuddleGroup, setStandaloneHuddleGroup] = useState<HuddleGroup | null>(null);
  const [deletingPost, setDeletingPost] = useState<SocialPostData | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pendingNewPosts, setPendingNewPosts] = useState<SocialPostData[]>([]);

  // Inline Skills video feed state
  const [skillsActiveIndex, setSkillsActiveIndex] = useState(0);
  const [skillsMuted, setSkillsMuted] = useState(false);
  const [skillsFollowOverrides, setSkillsFollowOverrides] = useState<Record<string, boolean>>({});
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [deletingSkillId, setDeletingSkillId] = useState<string | null>(null);
  const skillsContainerRef = useRef<HTMLDivElement | null>(null);
  const skillsItemRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  useEffect(() => {
    setSkillsActiveIndex(0);
    if (skillsContainerRef.current) {
      skillsContainerRef.current.scrollTop = 0;
    }
  }, [sportFilter, viewMode]);

  useEffect(() => {
    if (viewMode !== 'skills') return;
    const root = skillsContainerRef.current;
    if (!root || skillsReels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const idx = Number((entry.target as HTMLElement).dataset.skillIndex);
            if (!Number.isNaN(idx)) {
              bestRatio = entry.intersectionRatio;
              bestIdx = idx;
            }
          }
        }
        if (bestIdx >= 0 && bestRatio >= 0.55) {
          setSkillsActiveIndex(bestIdx);
        }
      },
      { root, threshold: [0.55, 0.75] }
    );

    skillsItemRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [viewMode, skillsReels.length]);

  useEffect(() => {
    if (
      viewMode === 'skills' &&
      skillsReels.length > 0 &&
      skillsActiveIndex >= skillsReels.length - 3 &&
      skillsQuery.hasNextPage &&
      !skillsQuery.isFetchingNextPage
    ) {
      void skillsQuery.fetchNextPage();
    }
  }, [
    viewMode,
    skillsActiveIndex,
    skillsReels.length,
    skillsQuery.hasNextPage,
    skillsQuery.isFetchingNextPage,
    skillsQuery.fetchNextPage,
  ]);

  const scrollSkillToIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(skillsReels.length - 1, targetIdx));
      const el = skillsItemRefs.current.get(clamped);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setSkillsActiveIndex(clamped);
      }
    },
    [skillsReels.length]
  );

  useEffect(() => {
    if (viewMode !== 'skills') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (filterOpen || commentsReel || sharePayload) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollSkillToIndex(skillsActiveIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollSkillToIndex(skillsActiveIndex - 1);
      } else if (e.key === 'm' || e.key === 'M') {
        setSkillsMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, skillsActiveIndex, scrollSkillToIndex, filterOpen, commentsReel, sharePayload]);

  useEffect(() => {
    setPendingNewPosts([]);
  }, [tab, sportFilter, sort]);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  }

  useEffect(() => {
    if (viewMode !== 'all') return;
    const el = loadMoreSentinelRef.current;
    if (!el || !hasMore || loadingMore || loadingPosts || !isOnline) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && hasMore && !loadingMore) {
          void postsQuery.fetchNextPage();
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [viewMode, hasMore, loadingMore, loadingPosts, isOnline, postsQuery.fetchNextPage]);

  useEffect(() => {
    try {
      const pendingToast = sessionStorage.getItem('maidanlive_pending_toast');
      if (pendingToast) {
        sessionStorage.removeItem('maidanlive_pending_toast');
        showToast(pendingToast);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const anyModal = Boolean(
      createHuddleOpen ||
        createPostOpen ||
        commentsPost ||
        commentsReel ||
        sharePayload ||
        deletingPost ||
        reportTarget ||
        filterOpen
    );
    if (anyModal) {
      document.documentElement.dataset.modalOverlayOpen = 'true';
    } else {
      delete document.documentElement.dataset.modalOverlayOpen;
    }
    return () => {
      delete document.documentElement.dataset.modalOverlayOpen;
    };
  }, [
    createHuddleOpen,
    createPostOpen,
    commentsPost,
    commentsReel,
    sharePayload,
    deletingPost,
    reportTarget,
    filterOpen,
  ]);

  useEffect(() => {
    const onCloseModal = () => {
      if (reportTarget) setReportTarget(null);
      else if (deletingPost && !deletingBusy) setDeletingPost(null);
      else if (sharePayload) setSharePayload(null);
      else if (commentsReel) setCommentsReel(null);
      else if (commentsPost) setCommentsPost(null);
      else if (filterOpen) setFilterOpen(false);
      else if (createPostOpen) {
        setCreatePostOpen(false);
        setEditingPost(null);
      } else if (createHuddleOpen) setCreateHuddleOpen(false);
    };
    window.addEventListener('maidanlive:close-modal-overlay', onCloseModal);
    return () => window.removeEventListener('maidanlive:close-modal-overlay', onCloseModal);
  }, [
    reportTarget,
    deletingPost,
    deletingBusy,
    sharePayload,
    commentsReel,
    commentsPost,
    filterOpen,
    createPostOpen,
    createHuddleOpen,
  ]);

  const setHuddleGroups = useCallback(
    (updater: (prev: HuddleGroup[]) => HuddleGroup[]) => {
      queryClient.setQueryData<HuddlesResponse>(
        queryKeys.huddles(customerScope),
        (curr) => {
          const prevGroups = curr?.groups ?? [];
          const nextGroups = updater(prevGroups);
          return {
            groups: nextGroups,
            totalHuddles: nextGroups.reduce((acc, g) => acc + g.items.length, 0),
          };
        }
      );
    },
    [queryClient, customerScope]
  );

  const updatePostsInCache = useCallback(
    (updater: (prev: SocialPostData[]) => SocialPostData[], activeOnly = false) => {
      const targetKey = activeOnly
        ? queryKeys.postsFeed(customerScope, feedFilters)
        : (['community', 'posts', customerScope] as const);
      queryClient.setQueriesData<InfiniteData<PostsFeedPage>>(
        { queryKey: targetKey },
        (curr) => {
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
    [queryClient, customerScope, feedFilters]
  );

  const prependPostToActiveFeed = useCallback(
    (incoming: SocialPostData) => {
      const activeKey = queryKeys.postsFeed(customerScope, feedFilters);
      queryClient.setQueryData<InfiniteData<PostsFeedPage>>(activeKey, (curr) => {
        if (!curr?.pages || curr.pages.length === 0) return curr;
        const alreadyExists = curr.pages.some((pg) =>
          (pg.posts || []).some((p) => p.id === incoming.id)
        );
        if (alreadyExists) {
          return {
            ...curr,
            pages: curr.pages.map((pg) => ({
              ...pg,
              posts: (pg.posts || []).map((p) =>
                p.id === incoming.id
                  ? { ...p, ...incoming, approvalStatus: 'APPROVED' }
                  : p
              ),
            })),
          };
        }
        const [firstPage, ...rest] = curr.pages;
        return {
          ...curr,
          pages: [
            { ...firstPage, posts: [incoming, ...(firstPage.posts || [])] },
            ...rest,
          ],
        };
      });
    },
    [queryClient, customerScope, feedFilters]
  );

  const loadHuddles = useCallback(() => {
    return queryClient.invalidateQueries({ queryKey: queryKeys.huddles(customerScope) });
  }, [queryClient, customerScope]);

  const reloadPosts = useCallback(() => {
    return queryClient.invalidateQueries({
      queryKey: queryKeys.postsFeed(customerScope, feedFilters),
    });
  }, [queryClient, customerScope, feedFilters]);

  const applyPendingUpdates = useCallback(() => {
    setPendingNewPosts((queued) => {
      if (queued.length > 0) {
        for (let i = queued.length - 1; i >= 0; i -= 1) {
          prependPostToActiveFeed(queued[i]);
        }
      }
      return [];
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [prependPostToActiveFeed]);

  useEffect(() => {
    const onRefreshUpdates = () => {
      applyPendingUpdates();
      void loadHuddles();
      void reloadPosts();
    };
    window.addEventListener('maidanlive:refresh-updates', onRefreshUpdates);
    return () => window.removeEventListener('maidanlive:refresh-updates', onRefreshUpdates);
  }, [applyPendingUpdates, loadHuddles, reloadPosts]);

  const deepLinkHuddleId = searchParams.get('huddle');
  useEffect(() => {
    if (!deepLinkHuddleId || loadingHuddles) return;
    let cancelled = false;
    const grpIdx = huddleGroups.findIndex((g) =>
      g.items.some((it) => it.id === deepLinkHuddleId)
    );
    const next = new URLSearchParams(searchParams);
    next.delete('huddle');
    setSearchParams(next, { replace: true });

    if (grpIdx >= 0) {
      setStandaloneHuddleGroup(null);
      setViewerItemId(deepLinkHuddleId);
      setViewerGroupIdx(grpIdx);
    } else {
      communityService
        .getHuddle(deepLinkHuddleId, isLoggedIn)
        .then((res) => {
          if (cancelled) return;
          setStandaloneHuddleGroup(res.group);
          setViewerItemId(deepLinkHuddleId);
          setViewerGroupIdx(0);
        })
        .catch(() => {
          if (!cancelled) {
            showToast('This Huddle has expired or is no longer available.');
          }
        });
    }
    return () => {
      cancelled = true;
    };
  }, [deepLinkHuddleId, loadingHuddles, huddleGroups, isLoggedIn, searchParams, setSearchParams]);

  // Listen for + composer chooser events from mobile bottom bar
  useEffect(() => {
    const applyMode = (mode?: string | null) => {
      if (!mode) return;
      try {
        sessionStorage.removeItem('maidanlive_open_composer');
      } catch {
        // Ignore
      }
      if (!customerUser) {
        showToast('Please sign in first.');
        return;
      }
      if (mode === 'post') {
        setEditingPost(null);
        setCreatePostOpen(true);
      } else if (mode === 'huddle') {
        setCreateHuddleOpen(true);
      }
    };

    try {
      const pendingMode = sessionStorage.getItem('maidanlive_open_composer');
      if (pendingMode) applyMode(pendingMode);
    } catch {
      // Ignore
    }

    const onOpenComposer = (evt: Event) => {
      const detail = (evt as CustomEvent<{ mode?: string }>).detail;
      applyMode(detail?.mode);
    };
    window.addEventListener('maidanlive:open-composer', onOpenComposer);
    return () => window.removeEventListener('maidanlive:open-composer', onOpenComposer);
  }, [customerUser]);

  useEffect(() => retainCommunityRoom(), []);

  // Real-time Socket.IO community updates (zero polling)
  useEffect(() => {
    const socket = getSocketClient();

    const onPostApproved = (payload: { post?: SocialPostData }) => {
      const incoming = payload?.post;
      if (!incoming?.id) return;
      if (sportFilter && incoming.sportType !== sportFilter) return;
      if (tab === 'tournaments' && incoming.category !== 'TOURNAMENT_ANNOUNCEMENT') return;
      if (tab === 'academies' && incoming.category !== 'ACADEMY_ANNOUNCEMENT') return;
      if (tab === 'teams' && incoming.category !== 'TEAM_UPDATE') return;
      if (tab === 'saved') return;

      if (tab === 'following') {
        const exists = posts.some((p) => p.id === incoming.id);
        if (!exists) {
          void reloadPosts();
          return;
        }
      }
      if (typeof window !== 'undefined' && window.scrollY > 220) {
        setPendingNewPosts((prev) => {
          if (prev.some((p) => p.id === incoming.id) || posts.some((p) => p.id === incoming.id)) {
            return prev;
          }
          return [incoming, ...prev];
        });
        return;
      }
      prependPostToActiveFeed(incoming);
    };

    const onPostLiked = (payload: { postId?: string; likesCount?: number }) => {
      if (!payload?.postId || typeof payload.likesCount !== 'number') return;
      updatePostsInCache((prev) =>
        prev.map((p) => (p.id === payload.postId ? { ...p, likesCount: payload.likesCount! } : p))
      );
    };

    const onPostCommented = (payload: { postId?: string; commentsCount?: number }) => {
      if (!payload?.postId || typeof payload.commentsCount !== 'number') return;
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId ? { ...p, commentsCount: payload.commentsCount! } : p
        )
      );
    };

    const onPostShared = (payload: { postId?: string; sharesCount?: number }) => {
      if (!payload?.postId || typeof payload.sharesCount !== 'number') return;
      updatePostsInCache((prev) =>
        prev.map((p) => (p.id === payload.postId ? { ...p, sharesCount: payload.sharesCount! } : p))
      );
    };

    const onHuddleChanged = () => {
      if (viewerOpenRef.current) {
        pendingHuddleRefreshRef.current = true;
        return;
      }
      loadHuddles();
    };

    const onHuddleViewedSocket = (payload: { huddleId?: string; viewsCount?: number }) => {
      if (payload?.huddleId && typeof payload.viewsCount === 'number') {
        setHuddleGroups((prev) =>
          prev.map((g) => ({
            ...g,
            items: g.items.map((it) =>
              it.id === payload.huddleId ? { ...it, viewsCount: payload.viewsCount! } : it
            ),
          }))
        );
      }
      if (viewerOpenRef.current) {
        pendingHuddleRefreshRef.current = true;
        return;
      }
      loadHuddles();
    };

    const onFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: string;
      following?: boolean;
    }) => {
      const targetId = payload?.targetUserId || payload?.followingUserId;
      if (!targetId || !customerUser) return;
      const isFollowing =
        payload.followStatus ? payload.followStatus === 'ACCEPTED' : Boolean(payload.following);
      if (payload.followerUserId === customerUser.id) {
        updatePostsInCache((prev) =>
          prev.map((p) =>
            p.authorUserId === targetId && p.author
              ? { ...p, author: { ...p.author, isFollowedByMe: isFollowing } }
              : p
          )
        );
        if (!viewerOpenRef.current) {
          void loadHuddles();
        } else {
          pendingHuddleRefreshRef.current = true;
        }
      }
    };

    const onPostDeleted = (payload: { postId?: string }) => {
      if (!payload?.postId) return;
      updatePostsInCache((prev) => prev.filter((p) => p.id !== payload.postId));
      setPendingNewPosts((prev) => prev.filter((p) => p.id !== payload.postId));
    };

    socket.on('community:post:approved', onPostApproved);
    socket.on('community:post:deleted', onPostDeleted);
    socket.on('community:post:liked', onPostLiked);
    socket.on('community:post:commented', onPostCommented);
    socket.on('community:post:shared', onPostShared);
    socket.on('community:huddle:new', onHuddleChanged);
    socket.on('community:huddle:deleted', onHuddleChanged);
    socket.on('community:huddle:viewed', onHuddleViewedSocket);
    socket.on('community:follow-changed', onFollowChanged);

    return () => {
      socket.off('community:post:approved', onPostApproved);
      socket.off('community:post:deleted', onPostDeleted);
      socket.off('community:post:liked', onPostLiked);
      socket.off('community:post:commented', onPostCommented);
      socket.off('community:post:shared', onPostShared);
      socket.off('community:huddle:new', onHuddleChanged);
      socket.off('community:huddle:deleted', onHuddleChanged);
      socket.off('community:huddle:viewed', onHuddleViewedSocket);
      socket.off('community:follow-changed', onFollowChanged);
    };
  }, [
    customerUser,
    sportFilter,
    tab,
    posts,
    loadHuddles,
    reloadPosts,
    prependPostToActiveFeed,
    updatePostsInCache,
  ]);

  async function handleFollowAuthor(authorUserId: string) {
    if (!customerUser) {
      showToast('Please sign in to follow users.');
      return;
    }
    try {
      hapticLight();
      const res = await communityService.toggleFollowUser(authorUserId);
      const isNowFollowing = res.followStatus === 'ACCEPTED';
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.authorUserId === authorUserId && p.author
            ? { ...p, author: { ...p.author, isFollowedByMe: isNowFollowing } }
            : p
        )
      );
      void loadHuddles();
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      showToast(
        res.followStatus === 'ACCEPTED'
          ? 'Following athlete.'
          : res.followStatus === 'PENDING'
            ? 'Follow request sent.'
            : 'Unfollowed.'
      );
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update follow status.'));
    }
  }

  async function handleToggleLike(postId: string) {
    if (!customerUser) {
      showToast('Please sign in to like updates.');
      return;
    }
    updatePostsInCache((prev) =>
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
      const res = await communityService.toggleLike(postId);
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p
        )
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.postDetail(postId, customerScope),
      });
    } catch {
      void reloadPosts();
    }
  }

  async function handleToggleBookmark(postId: string) {
    if (!customerUser) {
      showToast('Please sign in to save updates.');
      return;
    }
    updatePostsInCache((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              bookmarkedByMe: !p.bookmarkedByMe,
              bookmarksCount: Math.max(0, p.bookmarksCount + (p.bookmarkedByMe ? -1 : 1)),
            }
          : p
      )
    );
    try {
      const res = await communityService.toggleBookmark(postId);
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, bookmarkedByMe: res.bookmarked, bookmarksCount: res.bookmarksCount }
            : p
        )
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
      if (res.bookmarked) {
        showToast('Saved to bookmarks.');
      } else {
        showUndoToast({
          message: 'Removed from bookmarks.',
          onUndo: async () => {
            await handleToggleBookmark(postId);
          },
        });
      }
    } catch {
      void reloadPosts();
    }
  }

  function handleHidePost(post: SocialPostData) {
    setHiddenPostIds((prev) => Array.from(new Set([...prev, post.id])));
    showUndoToast({
      message: 'Post hidden from your feed.',
      onUndo: () => {
        setHiddenPostIds((prev) => prev.filter((pid) => pid !== post.id));
      },
    });
  }

  function handleShare(post: SocialPostData) {
    setSharePayload({ mode: 'post', post });
  }

  function patchSkillReelInCache(reelId: string, updater: (r: ReelItem) => ReelItem) {
    queryClient.setQueryData<InfiniteData<ReelsFeedPage>>(skillsFeedKey, (prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pages: prev.pages.map((p) => ({
          ...p,
          reels: p.reels.map((r) => (r.id === reelId ? updater(r) : r)),
        })),
      };
    });
  }

  async function handleSkillLike(reel: ReelItem, onlyIfNotLiked = false) {
    if (!customerUser) {
      navigate('/login?next=%2Fupdates%3Ftab%3Dskills');
      return;
    }
    if (onlyIfNotLiked && reel.likedByMe) return;

    const prevLiked = reel.likedByMe;
    const prevCount = reel.likesCount;
    const nextLiked = !prevLiked;
    patchSkillReelInCache(reel.id, (r) => ({
      ...r,
      likedByMe: nextLiked,
      likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
    }));

    try {
      const res = await reelService.toggleLike(reel.id);
      patchSkillReelInCache(reel.id, (r) => ({
        ...r,
        likedByMe: res.liked,
        likesCount: res.likesCount,
      }));
    } catch {
      patchSkillReelInCache(reel.id, (r) => ({
        ...r,
        likedByMe: prevLiked,
        likesCount: prevCount,
      }));
    }
  }

  async function handleSkillFollow(authorId: string) {
    if (!customerUser) {
      navigate('/login?next=%2Fupdates%3Ftab%3Dskills');
      return;
    }
    setSkillsFollowOverrides((prev) => ({ ...prev, [authorId]: true }));
    try {
      await communityService.toggleFollowUser(authorId);
    } catch {
      setSkillsFollowOverrides((prev) => ({ ...prev, [authorId]: false }));
    }
  }

  async function handleSkillDelete(reel: ReelItem) {
    if (deletingSkillId) return;
    setDeletingSkillId(reel.id);
    try {
      await reelService.deleteReel(reel.id);
      queryClient.setQueryData<InfiniteData<ReelsFeedPage>>(skillsFeedKey, (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          pages: prev.pages.map((p) => ({
            ...p,
            reels: p.reels.filter((r) => r.id !== reel.id),
          })),
        };
      });
      showToast('Skill clip deleted.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete skill clip.'));
    } finally {
      setDeletingSkillId(null);
    }
  }

  async function confirmDeletePost() {
    if (!deletingPost || deletingBusy) return;
    setDeletingBusy(true);
    try {
      await communityService.deletePost(deletingPost.id);
      const deletedId = deletingPost.id;
      updatePostsInCache((prev) => prev.filter((p) => p.id !== deletedId));
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
      setDeletingPost(null);
      showToast('Post deleted.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete post.'));
    } finally {
      setDeletingBusy(false);
    }
  }

  function handleHuddleCreated(_created: HuddleItem) {
    void loadHuddles();
    showToast('24h Huddle published!');
  }

  function handleHuddleViewed(huddleId: string, viewsCount: number) {
    setHuddleGroups((prev) =>
      prev.map((g) => {
        const items = g.items.map((it) =>
          it.id === huddleId ? { ...it, viewedByMe: true, viewsCount } : it
        );
        return {
          ...g,
          items,
          hasUnseen: items.some((it) => !it.viewedByMe),
        };
      })
    );
    setStandaloneHuddleGroup((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) =>
              it.id === huddleId ? { ...it, viewedByMe: true, viewsCount } : it
            ),
            hasUnseen: false,
          }
        : prev
    );
  }

  function handleHuddleDeleted(huddleId: string) {
    setHuddleGroups((prev) =>
      prev
        .map((g) => ({
          ...g,
          items: g.items.filter((it) => it.id !== huddleId),
        }))
        .filter((g) => g.items.length > 0)
    );
    setStandaloneHuddleGroup((prev) => {
      if (!prev) return null;
      const remaining = prev.items.filter((it) => it.id !== huddleId);
      return remaining.length > 0 ? { ...prev, items: remaining } : null;
    });
    showToast('Huddle removed.');
  }

  const tabs: Array<{ id: FeedTab; label: string; authOnly?: boolean }> = [
    { id: 'all', label: t('updates.allUpdates', 'All Updates') },
    { id: 'following', label: t('nav.following', 'Following'), authOnly: true },
    { id: 'tournaments', label: t('nav.tournaments', 'Tournaments') },
    { id: 'academies', label: t('nav.academies', 'Academies') },
    { id: 'teams', label: t('nav.teams', 'Teams') },
    { id: 'saved', label: t('updates.saved', 'Saved'), authOnly: true },
  ];

  const handleSelectViewMode = (mode: UpdatesViewMode) => {
    setViewMode(mode);
    const next = new URLSearchParams(searchParams);
    if (mode === 'skills') {
      next.set('tab', 'skills');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-3 sm:py-5 space-y-3.5">
      {pendingNewPosts.length > 0 && viewMode === 'all' && (
        <div className="fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={applyPendingUpdates}
            className="min-h-[40px] px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xl border border-slate-700 inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>
              {pendingNewPosts.length === 1
                ? '1 New update'
                : `${pendingNewPosts.length} New updates`}
            </span>
          </button>
        </div>
      )}

      {/* 24h Huddles Strip */}
      {viewMode === 'all' && (
        <HuddleStrip
          groups={huddleGroups}
          loading={loadingHuddles}
          onOpenGroup={(idx) => setViewerGroupIdx(idx)}
          onAddHuddle={() => {
            if (!customerUser) {
              showToast('Please sign in to share a Huddle.');
              return;
            }
            setCreateHuddleOpen(true);
          }}
        />
      )}

      {/* Simplified 3-Button Controls: All | Skills | Filter */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 shadow-xs">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            aria-pressed={viewMode === 'all'}
            onClick={() => handleSelectViewMode('all')}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition ${
              viewMode === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>{t('updates.all', 'All')}</span>
          </button>

          <button
            type="button"
            aria-pressed={viewMode === 'skills'}
            onClick={() => handleSelectViewMode('skills')}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition ${
              viewMode === 'skills'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Film
              className={`w-3.5 h-3.5 shrink-0 ${
                viewMode === 'skills' ? 'text-[#EA580C]' : 'text-slate-600'
              }`}
            />
            <span>{t('updates.skills', 'Skills')}</span>
          </button>

          <button
            type="button"
            aria-pressed={activeFilterCount > 0}
            onClick={() => setFilterOpen(true)}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition ${
              activeFilterCount > 0
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>{t('updates.filter', 'Filter')}</span>
            {activeFilterCount > 0 && (
              <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold inline-flex items-center justify-center leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {viewMode === 'skills' ? (
        <div className="relative w-full h-[calc(100dvh-14.5rem)] min-h-[480px] max-h-[760px] rounded-2xl overflow-hidden bg-black text-white border border-slate-200 shadow-lg">
          {/* In-Player Top Overlay */}
          <div className="absolute inset-x-0 top-0 z-30 px-3 pt-3 pb-2 flex items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-black/55 backdrop-blur-xs border border-white/15 pointer-events-auto">
              <Film className="w-4 h-4 text-[#EA580C]" />
              <span className="font-display font-bold text-xs">
                {sportFilter ? `${sportFilter} ${t('updates.skills', 'Skills')}` : t('updates.skills', 'Skills')}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleLowDataMode}
              aria-pressed={lowDataMode}
              aria-label="Toggle Data Saver"
              className={`pointer-events-auto min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 backdrop-blur-xs transition ${
                lowDataMode
                  ? 'bg-emerald-600/90 border-emerald-400 text-white'
                  : 'bg-black/55 hover:bg-black/75 border-white/15 text-white/90'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>{lowDataMode ? 'Data Saver On' : 'Data Saver'}</span>
            </button>
          </div>

          {skillsReels.length > 1 && (
            <div className="hidden md:flex flex-col gap-2 absolute right-3 top-1/2 -translate-y-1/2 z-30">
              <button
                type="button"
                disabled={skillsActiveIndex <= 0}
                onClick={() => scrollSkillToIndex(skillsActiveIndex - 1)}
                aria-label="Previous skill video"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 border border-white/20 text-white flex items-center justify-center backdrop-blur-xs"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <button
                type="button"
                disabled={skillsActiveIndex >= skillsReels.length - 1}
                onClick={() => scrollSkillToIndex(skillsActiveIndex + 1)}
                aria-label="Next skill video"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 border border-white/20 text-white flex items-center justify-center backdrop-blur-xs"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
          )}

          {skillsQuery.isLoading && skillsReels.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#EA580C]" />
              <p className="text-xs text-slate-300">Loading Skills videos...</p>
            </div>
          ) : skillsQuery.isError && skillsReels.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-sm font-semibold text-white">Could not load Skills videos right now.</p>
              <button
                type="button"
                onClick={() => void skillsQuery.refetch()}
                className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : skillsReels.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
                <Film className="w-7 h-7 text-[#EA580C]" />
              </div>
              <div className="space-y-1 max-w-xs">
                <h2 className="font-display font-bold text-base">
                  {sportFilter ? `No ${sportFilter} Skills videos yet` : 'No Skills videos yet'}
                </h2>
                <p className="text-xs text-slate-300">
                  {t(
                    'reels.uploadViaPlusHint',
                    'Tap the + button in the navigation bar to upload your first training drill or skill clip.'
                  )}
                </p>
              </div>
              {sportFilter && (
                <button
                  type="button"
                  onClick={() => setSportFilter('')}
                  className="min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                >
                  {t('updates.reset', 'Reset Filter')}
                </button>
              )}
            </div>
          ) : (
            <div
              ref={skillsContainerRef}
              className="w-full h-full overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar"
            >
              {skillsReels.map((reel, idx) => {
                const lifecycle: ReelLifecycleState =
                  idx === skillsActiveIndex
                    ? 'active'
                    : idx === skillsActiveIndex + 1
                      ? 'preload'
                      : 'idle';
                const isOwner = Boolean(
                  customerUser && String(customerUser.id) === String(reel.authorUserId)
                );
                const isFollowing = Boolean(
                  skillsFollowOverrides[reel.authorUserId] ??
                    reel.author?.isFollowedByMe ??
                    isOwner
                );

                return (
                  <div
                    key={reel.id}
                    data-skill-index={idx}
                    ref={(el) => {
                      if (el) skillsItemRefs.current.set(idx, el);
                      else skillsItemRefs.current.delete(idx);
                    }}
                    className="w-full h-full shrink-0 snap-start snap-always"
                  >
                    <ReelPlayerCard
                      reel={reel}
                      lifecycle={lifecycle}
                      muted={skillsMuted}
                      dataSaverMode={lowDataMode}
                      canDelete={isOwner}
                      isFollowingAuthor={isFollowing}
                      onToggleMute={() => setSkillsMuted((m) => !m)}
                      onLikeToggle={(r) => void handleSkillLike(r, false)}
                      onDoubleTapLike={(r) => void handleSkillLike(r, true)}
                      onOpenComments={(r) => setCommentsReel(r)}
                      onOpenShare={(r) => setSharePayload({ mode: 'reel', reel: r })}
                      onFollowAuthor={(authorId) => void handleSkillFollow(authorId)}
                      onDeleteReel={(r) => void handleSkillDelete(r)}
                      onViewed={(id) => {
                        void reelService
                          .recordView(id, isCustomer)
                          .then((res) => {
                            patchSkillReelInCache(id, (r) => ({
                              ...r,
                              viewsCount: res.viewsCount,
                            }));
                          })
                          .catch(() => {});
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Feed Error */}
          {error &&
            !loadingPosts &&
            (!isOnline ? (
              <OfflineState onRetry={() => void reloadPosts()} />
            ) : (
              <ErrorState
                title="Unable to load updates"
                message={error}
                onRetry={() => void reloadPosts()}
              />
            ))}

          {/* Posts Feed */}
          {loadingPosts ? (
            <ListSkeleton count={4} />
          ) : error && posts.length === 0 ? null : posts.length === 0 ? (
            <EmptyState
              variant="matches"
              title={
                tab === 'following'
                  ? 'No updates from people you follow yet'
                  : tab === 'saved'
                    ? 'No saved updates yet'
                    : 'No sports updates yet'
              }
              description={
                tab === 'following'
                  ? 'Follow players, teams, academies, and organizers to see their latest posts here.'
                  : activeFilterCount > 0
                    ? 'Try resetting your active filters to see more updates.'
                    : 'Tap the + button in the navigation bar to share match highlights or updates.'
              }
              action={
                activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTab('all');
                      setSportFilter('');
                      setSort('recent');
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1.5"
                  >
                    <span>{t('updates.reset', 'Reset Filters')}</span>
                  </button>
                ) : undefined
              }
            />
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
                  onFollowAuthor={handleFollowAuthor}
                  onEdit={(p) => {
                    setEditingPost(p);
                    setCreatePostOpen(true);
                  }}
                  onDelete={(p) => setDeletingPost(p)}
                  onHide={handleHidePost}
                  onReport={(p) =>
                    setReportTarget({
                      targetType: 'post',
                      targetId: p.id,
                      label: 'Update',
                    })
                  }
                />
              ))}

              {hasMore && (
                <>
                  <div ref={loadMoreSentinelRef} className="h-2" aria-hidden="true" />
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void postsQuery.fetchNextPage()}
                      className="min-h-[44px] px-5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                    >
                      {loadingMore && <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />}
                      <span>{loadingMore ? 'Loading more...' : 'Load More Updates'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Filter Sheet Modal */}
      {filterOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilterOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#EA580C]" />
                <h3 className="font-display font-bold text-slate-900 text-base">
                  {t('updates.filterTitle', 'Filter Updates & Skills')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Close filter modal"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {viewMode === 'all' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {t('updates.category', 'Category')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {tabs
                    .filter((item) => !item.authOnly || isLoggedIn)
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={tab === item.id}
                        onClick={() => setTab(item.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition text-left ${
                          tab === item.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="updates-filter-sport"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                {t('updates.sport', 'Sport')}
              </label>
              <select
                id="updates-filter-sport"
                value={sportFilter}
                onChange={(e) => setSportFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-slate-50 text-slate-800"
              >
                <option value="">{t('common.allSports', 'All Sports')}</option>
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            {viewMode === 'all' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {t('updates.sortBy', 'Sort By')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={sort === 'recent'}
                    onClick={() => setSort('recent')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      sort === 'recent'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t('updates.mostRecent', 'Most Recent')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={sort === 'popular'}
                    onClick={() => setSort('popular')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      sort === 'popular'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t('updates.mostPopular', 'Most Popular')}
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setTab('all');
                  setSportFilter('');
                  setSort('recent');
                }}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {t('updates.reset', 'Reset')}
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold shadow-xs"
              >
                {t('updates.apply', 'Apply')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreatePostModal
        open={createPostOpen}
        editingPost={editingPost}
        onClose={() => {
          setCreatePostOpen(false);
          setEditingPost(null);
        }}
        onSaved={(savedPost, mode) => {
          if (mode === 'edit') {
            updatePostsInCache((prev) =>
              prev.map((p) => (p.id === savedPost.id ? savedPost : p))
            );
            void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
            showToast('Update saved.');
          } else {
            prependPostToActiveFeed(savedPost);
            void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
            showToast('Post published live!');
          }
        }}
      />

      <CommentsSheetModal
        open={Boolean(commentsPost)}
        postId={commentsPost?.id || ''}
        postAuthorId={commentsPost?.authorUserId || ''}
        onClose={() => setCommentsPost(null)}
        onCommentsCountChange={(count) => {
          if (!commentsPost) return;
          updatePostsInCache((prev) =>
            prev.map((p) => (p.id === commentsPost.id ? { ...p, commentsCount: count } : p))
          );
        }}
      />

      <ReelCommentsDrawer
        open={Boolean(commentsReel)}
        reelId={commentsReel?.id || null}
        reelAuthorUserId={commentsReel?.authorUserId}
        onClose={() => setCommentsReel(null)}
        onCountChanged={(id, commentsCount) => {
          patchSkillReelInCache(id, (r) => ({ ...r, commentsCount }));
        }}
      />

      <CreateHuddleModal
        open={createHuddleOpen}
        onClose={() => setCreateHuddleOpen(false)}
        onCreated={handleHuddleCreated}
      />

      <HuddleViewerModal
        groups={standaloneHuddleGroup ? [standaloneHuddleGroup] : huddleGroups}
        initialGroupIndex={viewerGroupIdx ?? 0}
        initialItemId={viewerItemId}
        open={viewerGroupIdx !== null}
        onClose={() => {
          setViewerGroupIdx(null);
          setViewerItemId(null);
          setStandaloneHuddleGroup(null);
          if (pendingHuddleRefreshRef.current) {
            pendingHuddleRefreshRef.current = false;
            void loadHuddles();
          }
        }}
        onHuddleViewed={handleHuddleViewed}
        onHuddleDeleted={handleHuddleDeleted}
      />

      <ShareContentModal
        open={Boolean(sharePayload)}
        manageOverlayAttr={false}
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
        onShared={(info) => {
          if (sharePayload?.mode === 'post' && typeof info?.sharesCount === 'number') {
            const targetId = sharePayload.post.id;
            updatePostsInCache((prev) =>
              prev.map((p) => (p.id === targetId ? { ...p, sharesCount: info.sharesCount! } : p))
            );
          } else if (sharePayload?.mode === 'reel' && typeof info?.sharesCount === 'number') {
            const targetId = sharePayload.reel.id;
            patchSkillReelInCache(targetId, (r) => ({ ...r, sharesCount: info.sharesCount! }));
          }
        }}
      />

      <ReportContentModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitted={(msg) => showToast(msg)}
      />

      {/* Confirm Delete Modal */}
      {deletingPost && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingBusy) setDeletingPost(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900 text-base">Delete Update?</h3>
                <p className="text-xs text-slate-500">
                  This removes the post and its comments permanently.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => setDeletingPost(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={confirmDeletePost}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 inline-flex items-center gap-1.5"
              >
                {deletingBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

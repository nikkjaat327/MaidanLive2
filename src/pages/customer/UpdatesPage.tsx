import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import {
  ArrowUp,
  Check,
  Film,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  communityService,
  type HuddleGroup,
  type HuddleItem,
  type SocialPostData,
} from '../../services/community/communityService.ts';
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
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { ListSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import {
  useHuddlesQuery,
  usePostsFeedInfiniteQuery,
} from '../../hooks/queries/useCommunityQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { hapticLight } from '../../utils/haptics.ts';
import { useUndoToast } from '../../context/UndoToastContext.tsx';

type FeedTab = 'all' | 'following' | 'tournaments' | 'academies' | 'teams' | 'saved';
type PostsFeedPage = Awaited<ReturnType<typeof communityService.listPosts>>;
type HuddlesResponse = Awaited<ReturnType<typeof communityService.listHuddles>>;

export function UpdatesPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const [searchParams, setSearchParams] = useSearchParams();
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

  const [tab, setTab] = useState<FeedTab>('all');
  const [sportFilter, setSportFilter] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');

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
  const postsQuery = usePostsFeedInfiniteQuery(feedFilters, true);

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
  const [sharingPost, setSharingPost] = useState<SocialPostData | null>(null);
  const [standaloneHuddleGroup, setStandaloneHuddleGroup] = useState<HuddleGroup | null>(null);
  const [deletingPost, setDeletingPost] = useState<SocialPostData | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pendingNewPosts, setPendingNewPosts] = useState<SocialPostData[]>([]);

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
  }, [hasMore, loadingMore, loadingPosts, isOnline, postsQuery.fetchNextPage]);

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
        sharingPost ||
        deletingPost ||
        reportTarget
    );
    if (anyModal) {
      document.documentElement.dataset.modalOverlayOpen = 'true';
    } else {
      delete document.documentElement.dataset.modalOverlayOpen;
    }
    return () => {
      delete document.documentElement.dataset.modalOverlayOpen;
    };
  }, [createHuddleOpen, createPostOpen, commentsPost, sharingPost, deletingPost, reportTarget]);

  useEffect(() => {
    const onCloseModal = () => {
      if (reportTarget) setReportTarget(null);
      else if (deletingPost && !deletingBusy) setDeletingPost(null);
      else if (sharingPost) setSharingPost(null);
      else if (commentsPost) setCommentsPost(null);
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
    sharingPost,
    commentsPost,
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
    setSharingPost(post);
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
    { id: 'all', label: 'All Updates' },
    { id: 'following', label: 'Following', authOnly: true },
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'academies', label: 'Academies' },
    { id: 'teams', label: 'Teams' },
    { id: 'saved', label: 'Saved', authOnly: true },
  ];

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-3 sm:py-5 space-y-3.5">
      {pendingNewPosts.length > 0 && (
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

      {/* Feed Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {tabs
            .filter((item) => !item.authOnly || isLoggedIn)
            .map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                  tab === item.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              aria-label="Filter updates by sport"
              className="min-h-[36px] px-2.5 py-1 text-xs font-semibold border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="">All Sports</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as 'recent' | 'popular')}
              aria-label="Sort updates"
              className="min-h-[36px] px-2.5 py-1 text-xs font-semibold border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="recent">Most Recent</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/reels"
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <Film className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>Reels</span>
            </Link>

            {customerUser ? (
              <button
                type="button"
                onClick={() => {
                  setEditingPost(null);
                  setCreatePostOpen(true);
                }}
                className="hidden md:inline-flex min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Post Update</span>
              </button>
            ) : (
              <Link
                to="/login?next=/updates"
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1.5"
              >
                <span>Sign in to Post</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Feed Error */}
      {error && !loadingPosts && (
        !isOnline ? (
          <OfflineState onRetry={() => void reloadPosts()} />
        ) : (
          <ErrorState
            title="Unable to load updates"
            message={error}
            onRetry={() => void reloadPosts()}
          />
        )
      )}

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
              : 'Be the first to share match highlights, team achievements, or tournament announcements.'
          }
          action={
            customerUser ? (
              <button
                type="button"
                onClick={() => {
                  setEditingPost(null);
                  setCreatePostOpen(true);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Update</span>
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
                  className="min-h-[42px] px-5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                >
                  {loadingMore && <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />}
                  <span>{loadingMore ? 'Loading more...' : 'Load More Updates'}</span>
                </button>
              </div>
            </>
          )}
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
        open={Boolean(sharingPost)}
        manageOverlayAttr={false}
        payload={sharingPost ? { mode: 'post', post: sharingPost } : null}
        onClose={() => setSharingPost(null)}
        onShared={(info) => {
          if (typeof info?.sharesCount === 'number' && sharingPost) {
            updatePostsInCache((prev) =>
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

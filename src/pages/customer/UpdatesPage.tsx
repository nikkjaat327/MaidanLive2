import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll.ts";
import {
  ArrowUp,
  Check,
  Film,
  Loader2,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  communityService,
  type HuddleGroup,
  type HuddleItem,
  type SocialPostData,
} from "../../services/community/communityService.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import {
  getSocketClient,
  retainCommunityRoom,
} from "../../services/socket/socketClient.ts";
import {
  enqueueLatestAction,
  isInteractionActive,
} from "../../utils/interactionQueue.ts";
import { HuddleStrip } from "../../components/community/HuddleStrip.tsx";
import {
  CreateHuddleModal,
  type HuddleReshareSource,
} from "../../components/community/CreateHuddleModal.tsx";
import { HuddleViewerModal } from "../../components/community/HuddleViewerModal.tsx";
import { PostCard } from "../../components/community/PostCard.tsx";
import { CreatePostModal } from "../../components/community/CreatePostModal.tsx";
import { CommentsSheetModal } from "../../components/community/CommentsSheetModal.tsx";
import {
  ShareContentModal,
  type ShareModalPayload,
} from "../../components/community/ShareContentModal.tsx";
import {
  ReportContentModal,
  type ReportTargetSpec,
} from "../../components/community/ReportContentModal.tsx";
import { UploadRetryBanner } from "../../components/community/UploadRetryBanner.tsx";
import {
  loadFailedUploads,
  removeFailedUpload,
  type FailedUploadItem,
} from "../../utils/uploadRetryQueue.ts";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { ListSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { queryKeys } from "../../cache/queryKeys.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import {
  useHuddlesQuery,
  usePostsFeedInfiniteQuery,
} from "../../hooks/queries/useCommunityQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { prefetchRouteChunks } from "../../utils/routePrefetch.ts";
import { hapticLight } from "../../utils/haptics.ts";
import { useUndoToast } from "../../context/UndoToastContext.tsx";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";
import {
  SAVED_COLLECTION_CATEGORIES,
  type SavedCollectionName,
  useSavedCollections,
} from "../../utils/savedCollections.ts";
import {
  markOwnHuddleSeenLocally,
  markOwnHuddleUnseenLocally,
} from "../../utils/huddleSeen.ts";

type FeedTab =
  | "all"
  | "following"
  | "tournaments"
  | "academies"
  | "teams"
  | "saved";
type MediaFilter = "all" | "posts" | "videos" | "photos";
type PostsFeedPage = Awaited<ReturnType<typeof communityService.listPosts>>;
type HuddlesResponse = Awaited<ReturnType<typeof communityService.listHuddles>>;

export function UpdatesPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { customerScope, scope, isCustomer } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isLoggedIn = Boolean(customerUser);

  const hiddenStorageKey = `maidanlive_hidden_posts_${
    customerUser?.id || "guest"
  }`;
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
      window.localStorage.setItem(
        hiddenStorageKey,
        JSON.stringify(hiddenPostIds),
      );
    } catch {
      // ignore storage errors
    }
  }, [hiddenPostIds, hiddenStorageKey]);

  useEffect(() => {
    if (searchParams.get("tab") === "skills") {
      navigate("/skills", { replace: true });
    }
  }, [searchParams, navigate]);

  const [tab, setTab] = useState<FeedTab>("all");
  const [savedCollection, setSavedCollection] =
    useState<SavedCollectionName>("All Saved");
  const [lastSavedPostId, setLastSavedPostId] = useState<string | null>(null);
  const { collections: savedCollectionMap, assignCollection } =
    useSavedCollections(customerUser?.id);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
  const [sportFilter, setSportFilter] = useState("");
  const [sort, setSort] = useState<"recent" | "popular">("recent");
  const [filterOpen, setFilterOpen] = useState(false);
  const [failedUploads, setFailedUploads] = useState<FailedUploadItem[]>(() =>
    typeof window !== "undefined" ? loadFailedUploads() : []
  );

  const activeFilterCount =
    (tab !== "all" ? 1 : 0) +
    (sportFilter ? 1 : 0) +
    (sort !== "recent" ? 1 : 0);

  const category =
    tab === "tournaments"
      ? "TOURNAMENT_ANNOUNCEMENT"
      : tab === "academies"
      ? "ACADEMY_ANNOUNCEMENT"
      : tab === "teams"
      ? "TEAM_UPDATE"
      : undefined;

  const feedFilters = useMemo(
    () => ({
      category,
      sportType: sportFilter || undefined,
      followingOnly: tab === "following",
      savedOnly: tab === "saved",
      sort,
      limit: 15,
    }),
    [category, sportFilter, tab, sort],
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

  const filteredPosts = useMemo(() => {
    let base = posts;
    if (tab === "saved" && savedCollection !== "All Saved") {
      base = base.filter((p) => savedCollectionMap[p.id] === savedCollection);
    }
    if (mediaFilter === "all") return base;
    if (mediaFilter === "videos") {
      return base.filter((p) =>
        (p.mediaItems || []).some((m) => m.type === "video"),
      );
    }
    if (mediaFilter === "photos") {
      return base.filter((p) =>
        (p.mediaItems || []).some((m) => m.type === "image"),
      );
    }
    return base.filter(
      (p) => !(p.mediaItems || []).some((m) => m.type === "video"),
    );
  }, [posts, mediaFilter, tab, savedCollection, savedCollectionMap]);

  const loadingPosts = postsQuery.isLoading && !postsQuery.data;
  const loadingMore = postsQuery.isFetchingNextPage;
  const hasMore = Boolean(postsQuery.hasNextPage);
  const error =
    postsQuery.isError && posts.length === 0
      ? extractApiError(postsQuery.error, "Unable to load community updates.")
      : null;

  useScrollRestoration(`updates-${tab}-${sportFilter}-${sort}`, {
    ready: !loadingPosts,
  });

  const [createHuddleOpen, setCreateHuddleOpen] = useState(false);
  const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);
  const [viewerItemId, setViewerItemId] = useState<string | null>(null);
  const viewerOpenRef = useRef(false);
  const pendingHuddleRefreshRef = useRef(false);
  const lastEventVersionsRef = useRef<Map<string, number>>(new Map());
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  viewerOpenRef.current = viewerGroupIdx !== null;

  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SocialPostData | null>(null);
  const [commentsPost, setCommentsPost] = useState<SocialPostData | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareModalPayload | null>(
    null,
  );
  const [standaloneHuddleGroup, setStandaloneHuddleGroup] =
    useState<HuddleGroup | null>(null);
  const [deletingPost, setDeletingPost] = useState<SocialPostData | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(
    null,
  );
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
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && hasMore && !loadingMore) {
          void postsQuery.fetchNextPage();
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loadingPosts, isOnline, postsQuery.fetchNextPage]);

  useEffect(() => {
    try {
      const pendingToast = sessionStorage.getItem("maidanlive_pending_toast");
      if (pendingToast) {
        sessionStorage.removeItem("maidanlive_pending_toast");
        showToast(pendingToast);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const anyModal = Boolean(
      createHuddleOpen ||
        createPostOpen ||
        commentsPost ||
        sharePayload ||
        deletingPost ||
        reportTarget ||
        filterOpen,
    );
    if (anyModal) {
      document.documentElement.dataset.modalOverlayOpen = "true";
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
      else if (commentsPost) setCommentsPost(null);
      else if (filterOpen) setFilterOpen(false);
      else if (createPostOpen) {
        setCreatePostOpen(false);
        setEditingPost(null);
      } else if (createHuddleOpen) setCreateHuddleOpen(false);
    };
    window.addEventListener("maidanlive:close-modal-overlay", onCloseModal);
    return () =>
      window.removeEventListener(
        "maidanlive:close-modal-overlay",
        onCloseModal,
      );
  }, [
    reportTarget,
    deletingPost,
    deletingBusy,
    sharePayload,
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
            totalHuddles: nextGroups.reduce(
              (acc, g) => acc + g.items.length,
              0,
            ),
          };
        },
      );
    },
    [queryClient, customerScope],
  );

  const updatePostsInCache = useCallback(
    (
      updater: (prev: SocialPostData[]) => SocialPostData[],
      activeOnly = false,
    ) => {
      const targetKey = activeOnly
        ? queryKeys.postsFeed(customerScope, feedFilters)
        : (["community", "posts", customerScope] as const);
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
        },
      );
    },
    [queryClient, customerScope, feedFilters],
  );

  const prependPostToActiveFeed = useCallback(
    (incoming: SocialPostData) => {
      const activeKey = queryKeys.postsFeed(customerScope, feedFilters);
      queryClient.setQueryData<InfiniteData<PostsFeedPage>>(
        activeKey,
        (curr) => {
          if (!curr?.pages || curr.pages.length === 0) return curr;
          const alreadyExists = curr.pages.some((pg) =>
            (pg.posts || []).some((p) => p.id === incoming.id),
          );
          if (alreadyExists) {
            return {
              ...curr,
              pages: curr.pages.map((pg) => ({
                ...pg,
                posts: (pg.posts || []).map((p) =>
                  p.id === incoming.id
                    ? { ...p, ...incoming, approvalStatus: "APPROVED" }
                    : p,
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
        },
      );
    },
    [queryClient, customerScope, feedFilters],
  );

  const loadHuddles = useCallback(() => {
    return queryClient.invalidateQueries({
      queryKey: queryKeys.huddles(customerScope),
    });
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
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [prependPostToActiveFeed]);

  useEffect(() => {
    const onRefreshUpdates = () => {
      applyPendingUpdates();
      void loadHuddles();
      void reloadPosts();
    };
    window.addEventListener("maidanlive:refresh-updates", onRefreshUpdates);
    return () =>
      window.removeEventListener(
        "maidanlive:refresh-updates",
        onRefreshUpdates,
      );
  }, [applyPendingUpdates, loadHuddles, reloadPosts]);

  const deepLinkHuddleId = searchParams.get("huddle");
  useEffect(() => {
    if (!deepLinkHuddleId || loadingHuddles) return;
    let cancelled = false;
    const grpIdx = huddleGroups.findIndex((g) =>
      g.items.some((it) => it.id === deepLinkHuddleId),
    );
    const next = new URLSearchParams(searchParams);
    next.delete("huddle");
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
            showToast("This Huddle has expired or is no longer available.");
          }
        });
    }
    return () => {
      cancelled = true;
    };
  }, [
    deepLinkHuddleId,
    loadingHuddles,
    huddleGroups,
    isLoggedIn,
    searchParams,
    setSearchParams,
  ]);

  const [postReshareSource, setPostReshareSource] =
    useState<HuddleReshareSource | null>(null);
  const deepLinkSharePostId = searchParams.get("sharePost");
  useEffect(() => {
    if (!deepLinkSharePostId || !isLoggedIn) return;
    let cancelled = false;
    const next = new URLSearchParams(searchParams);
    next.delete("sharePost");
    setSearchParams(next, { replace: true });
    communityService
      .fetchPostReshareInfo(deepLinkSharePostId)
      .then((res) => {
        if (cancelled || !res?.post) return;
        const p = res.post;
        setPostReshareSource({
          huddleId: `post:${p.id}`,
          postId: p.id,
          mediaType: p.mediaType,
          mediaUrl: p.mediaUrl || p.thumbnailUrl || "",
          thumbnailUrl: p.thumbnailUrl || "",
          textCard:
            p.mediaType === "text"
              ? { text: p.caption || "Shared post", bgStyle: "ember" }
              : null,
          sportType: p.sportType || "",
          creatorUserId: p.creatorUserId,
          creatorName: p.creatorName,
          creatorUsername: p.creatorUsername,
          creatorAvatarUrl: p.creatorAvatarUrl,
        });
        setCreateHuddleOpen(true);
      })
      .catch((err: any) => {
        if (!cancelled) {
          showToast(
            err?.response?.data?.message ||
              "This post cannot be shared to your story.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [deepLinkSharePostId, isLoggedIn, searchParams, setSearchParams]);

  // Listen for + composer chooser events from mobile bottom bar
  useEffect(() => {
    const applyMode = (mode?: string | null) => {
      if (!mode) return;
      try {
        sessionStorage.removeItem("maidanlive_open_composer");
      } catch {
        // Ignore
      }
      if (!customerUser) {
        showToast("Please sign in first.");
        return;
      }
      if (mode === "post") {
        setEditingPost(null);
        setCreatePostOpen(true);
      } else if (mode === "huddle") {
        setCreateHuddleOpen(true);
      }
    };

    try {
      const pendingMode = sessionStorage.getItem("maidanlive_open_composer");
      if (pendingMode) applyMode(pendingMode);
    } catch {
      // Ignore
    }

    const onOpenComposer = (evt: Event) => {
      const detail = (evt as CustomEvent<{ mode?: string }>).detail;
      applyMode(detail?.mode);
    };
    window.addEventListener("maidanlive:open-composer", onOpenComposer);
    return () =>
      window.removeEventListener("maidanlive:open-composer", onOpenComposer);
  }, [customerUser]);

  useEffect(() => retainCommunityRoom(), []);

  // Real-time Socket.IO community updates (zero polling)
  useEffect(() => {
    const socket = getSocketClient();

    const onPostApproved = (payload: {
      post?: SocialPostData;
      authorUserId?: string;
      isPrivateAuthor?: boolean;
    }) => {
      if (payload?.isPrivateAuthor) {
        if (
          customerUser &&
          (payload.authorUserId === customerUser.id || tab === "following")
        ) {
          void reloadPosts();
        }
        return;
      }
      const incoming = payload?.post;
      if (!incoming?.id) return;
      if (sportFilter && incoming.sportType !== sportFilter) return;
      if (
        tab === "tournaments" &&
        incoming.category !== "TOURNAMENT_ANNOUNCEMENT"
      )
        return;
      if (tab === "academies" && incoming.category !== "ACADEMY_ANNOUNCEMENT")
        return;
      if (tab === "teams" && incoming.category !== "TEAM_UPDATE") return;
      if (tab === "saved") return;

      if (tab === "following") {
        const exists = posts.some((p) => p.id === incoming.id);
        if (!exists) {
          void reloadPosts();
          return;
        }
      }
      if (typeof window !== "undefined" && window.scrollY > 220) {
        setPendingNewPosts((prev) => {
          if (
            prev.some((p) => p.id === incoming.id) ||
            posts.some((p) => p.id === incoming.id)
          ) {
            return prev;
          }
          return [incoming, ...prev];
        });
        return;
      }
      prependPostToActiveFeed(incoming);
    };

    const acceptEventVersion = (key: string, version?: number): boolean => {
      if (typeof version !== "number" || !Number.isFinite(version)) return true;
      const map = lastEventVersionsRef.current;
      const prev = map.get(key) ?? 0;
      if (version < prev) return false;
      map.set(key, version);
      return true;
    };

    const onPostLiked = (payload: {
      postId?: string;
      likesCount?: number;
      version?: number;
    }) => {
      if (
        !payload?.postId ||
        typeof payload.likesCount !== "number" ||
        isInteractionActive(`post-like:${payload.postId}`) ||
        !acceptEventVersion(`liked:${payload.postId}`, payload.version)
      ) {
        return;
      }
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId
            ? { ...p, likesCount: payload.likesCount! }
            : p,
        ),
      );
    };

    const onPostBookmarked = (payload: {
      postId?: string;
      bookmarksCount?: number;
      version?: number;
    }) => {
      if (
        !payload?.postId ||
        typeof payload.bookmarksCount !== "number" ||
        isInteractionActive(`post-bookmark:${payload.postId}`) ||
        !acceptEventVersion(`bookmarked:${payload.postId}`, payload.version)
      ) {
        return;
      }
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId
            ? { ...p, bookmarksCount: payload.bookmarksCount! }
            : p,
        ),
      );
    };

    const onPostCommented = (payload: {
      postId?: string;
      commentsCount?: number;
      version?: number;
    }) => {
      if (
        !payload?.postId ||
        typeof payload.commentsCount !== "number" ||
        !acceptEventVersion(`commented:${payload.postId}`, payload.version)
      ) {
        return;
      }
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId
            ? { ...p, commentsCount: payload.commentsCount! }
            : p,
        ),
      );
    };

    const onPostShared = (payload: {
      postId?: string;
      sharesCount?: number;
    }) => {
      if (!payload?.postId || typeof payload.sharesCount !== "number") return;
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.id === payload.postId
            ? { ...p, sharesCount: payload.sharesCount! }
            : p,
        ),
      );
    };

    const onHuddleChanged = () => {
      if (viewerOpenRef.current) {
        pendingHuddleRefreshRef.current = true;
        return;
      }
      loadHuddles();
    };

    const onHuddleViewedSocket = (payload: {
      huddleId?: string;
      viewsCount?: number;
    }) => {
      if (payload?.huddleId && typeof payload.viewsCount === "number") {
        setHuddleGroups((prev) =>
          prev.map((g) => ({
            ...g,
            items: g.items.map((it) =>
              it.id === payload.huddleId
                ? { ...it, viewsCount: payload.viewsCount! }
                : it,
            ),
          })),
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
      const isFollowing = payload.followStatus
        ? payload.followStatus === "ACCEPTED"
        : Boolean(payload.following);
      if (payload.followerUserId === customerUser.id) {
        updatePostsInCache((prev) =>
          prev.map((p) =>
            p.authorUserId === targetId && p.author
              ? { ...p, author: { ...p.author, isFollowedByMe: isFollowing } }
              : p,
          ),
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

    socket.on("community:post:approved", onPostApproved);
    socket.on("community:post:deleted", onPostDeleted);
    socket.on("community:post:liked", onPostLiked);
    socket.on("community:post:bookmarked", onPostBookmarked);
    socket.on("community:post:commented", onPostCommented);
    socket.on("community:post:shared", onPostShared);
    socket.on("community:huddle:new", onHuddleChanged);
    socket.on("community:huddle:deleted", onHuddleChanged);
    socket.on("community:huddle:viewed", onHuddleViewedSocket);
    socket.on("community:follow-changed", onFollowChanged);

    return () => {
      socket.off("community:post:approved", onPostApproved);
      socket.off("community:post:deleted", onPostDeleted);
      socket.off("community:post:liked", onPostLiked);
      socket.off("community:post:bookmarked", onPostBookmarked);
      socket.off("community:post:commented", onPostCommented);
      socket.off("community:post:shared", onPostShared);
      socket.off("community:huddle:new", onHuddleChanged);
      socket.off("community:huddle:deleted", onHuddleChanged);
      socket.off("community:huddle:viewed", onHuddleViewedSocket);
      socket.off("community:follow-changed", onFollowChanged);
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
      showToast("Please sign in to follow users.");
      return;
    }
    try {
      hapticLight();
      const res = await communityService.toggleFollowUser(authorUserId);
      const isNowFollowing = res.followStatus === "ACCEPTED";
      updatePostsInCache((prev) =>
        prev.map((p) =>
          p.authorUserId === authorUserId && p.author
            ? { ...p, author: { ...p.author, isFollowedByMe: isNowFollowing } }
            : p,
        ),
      );
      void loadHuddles();
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      showToast(
        res.followStatus === "ACCEPTED"
          ? "Following athlete."
          : res.followStatus === "PENDING"
          ? "Follow request sent."
          : "Unfollowed.",
      );
    } catch (err) {
      showToast(extractApiError(err, "Unable to update follow status."));
    }
  }

  function handleToggleLike(postId: string) {
    if (!customerUser) {
      showToast("Please sign in to like updates.");
      return;
    }
    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    const prevLiked = Boolean(target.likedByMe);
    const prevCount = Number(target.likesCount || 0);
    const nextLiked = !prevLiked;
    updatePostsInCache((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: nextLiked,
              likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
            }
          : p,
      ),
    );
    enqueueLatestAction(
      `post-like:${postId}`,
      () => communityService.setLike(postId, nextLiked),
      {
        onSuccess: (res) => {
          updatePostsInCache((prev) =>
            prev.map((p) =>
              p.id === postId
                ? { ...p, likedByMe: res.liked, likesCount: res.likesCount }
                : p,
            ),
          );
        },
        onError: (err) => {
          updatePostsInCache((prev) =>
            prev.map((p) =>
              p.id === postId
                ? { ...p, likedByMe: prevLiked, likesCount: prevCount }
                : p,
            ),
          );
          showToast(extractApiError(err, "Could not update like. Please retry."));
        },
      },
    );
  }

  function handleToggleBookmark(postId: string) {
    if (!customerUser) {
      showToast("Please sign in to save updates.");
      return;
    }
    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    const prevSaved = Boolean(target.bookmarkedByMe);
    const prevCount = Number(target.bookmarksCount || 0);
    const nextSaved = !prevSaved;
    updatePostsInCache((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              bookmarkedByMe: nextSaved,
              bookmarksCount: Math.max(0, prevCount + (nextSaved ? 1 : -1)),
            }
          : p,
      ),
    );
    enqueueLatestAction(
      `post-bookmark:${postId}`,
      () => communityService.setBookmark(postId, nextSaved),
      {
        onSuccess: (res) => {
          updatePostsInCache((prev) =>
            prev.map((p) =>
              p.id === postId
                ? {
                    ...p,
                    bookmarkedByMe: res.bookmarked,
                    bookmarksCount: res.bookmarksCount,
                  }
                : p,
            ),
          );
          void queryClient.invalidateQueries({ queryKey: ["savedHub"] });
          if (res.bookmarked) {
            setLastSavedPostId(postId);
            window.setTimeout(() => {
              setLastSavedPostId((curr) => (curr === postId ? null : curr));
            }, 4200);
            showToast("Saved to bookmarks.");
          } else {
            assignCollection(postId, null);
            setLastSavedPostId((curr) => (curr === postId ? null : curr));
            showUndoToast({
              message: "Removed from bookmarks.",
              onUndo: () => {
                handleToggleBookmark(postId);
              },
            });
          }
        },
        onError: (err) => {
          updatePostsInCache((prev) =>
            prev.map((p) =>
              p.id === postId
                ? {
                    ...p,
                    bookmarkedByMe: prevSaved,
                    bookmarksCount: prevCount,
                  }
                : p,
            ),
          );
          showToast(extractApiError(err, "Could not update saved state. Please retry."));
        },
      },
    );
  }

  function handleHidePost(post: SocialPostData) {
    setHiddenPostIds((prev) => Array.from(new Set([...prev, post.id])));
    showUndoToast({
      message: "Post hidden from your feed.",
      onUndo: () => {
        setHiddenPostIds((prev) => prev.filter((pid) => pid !== post.id));
      },
    });
  }

  function handleShare(post: SocialPostData) {
    setSharePayload({ mode: "post", post });
  }

  function handleAddPostToHuddle(post: SocialPostData) {
    if (!customerUser) {
      navigate("/login?next=/updates");
      return;
    }
    const firstMedia =
      Array.isArray(post.mediaItems) && post.mediaItems.length > 0
        ? post.mediaItems[0]
        : null;
    const mediaType: "image" | "video" | "text" = firstMedia
      ? firstMedia.type === "video"
        ? "video"
        : "image"
      : "text";
    setPostReshareSource({
      huddleId: `post:${post.id}`,
      postId: post.id,
      mediaType,
      mediaUrl: firstMedia?.url || firstMedia?.thumbnailUrl || "",
      thumbnailUrl: firstMedia?.thumbnailUrl || firstMedia?.url || "",
      durationSeconds: firstMedia?.durationSeconds ?? null,
      textCard:
        mediaType === "text"
          ? { text: post.caption || "Shared post", bgStyle: "ember" }
          : null,
      sportType: post.sportType || "",
      creatorUserId: post.authorUserId,
      creatorName: post.author?.name || "Athlete",
      creatorUsername: post.author?.username || "",
      creatorAvatarUrl: post.author?.avatarUrl || "",
    });
    setCreateHuddleOpen(true);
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
      showToast("Post deleted.");
    } catch (err) {
      showToast(extractApiError(err, "Failed to delete post."));
    } finally {
      setDeletingBusy(false);
    }
  }

  function handleHuddleCreated(created: HuddleItem) {
    if (customerUser?.id) {
      markOwnHuddleUnseenLocally(customerUser.id, created.id);
      setHuddleGroups((prev) => {
        const ownIdx = prev.findIndex(
          (g) => g.isOwn || g.author?.id === customerUser.id
        );
        if (ownIdx >= 0) {
          const ownGroup = prev[ownIdx];
          const deduped = ownGroup.items.filter((it) => it.id !== created.id);
          const updated: HuddleGroup = {
            ...ownGroup,
            isOwn: true,
            hasUnseen: true,
            latestAt: created.createdAt,
            items: [...deduped, created],
          };
          return [updated, ...prev.filter((_, i) => i !== ownIdx)];
        }
        const newGroup: HuddleGroup = {
          author: {
            id: customerUser.id,
            name: customerUser.name || "You",
            username: customerUser.username || "",
            avatarUrl: customerUser.avatarUrl || "",
          },
          isOwn: true,
          hasUnseen: true,
          latestAt: created.createdAt,
          items: [created],
        };
        return [newGroup, ...prev];
      });
    }
    void loadHuddles();
    showToast("24h Huddle published!");
  }

  function handleHuddleViewed(huddleId: string, viewsCount: number) {
    if (customerUser?.id) {
      const own = huddleGroups.find((g) => g.isOwn);
      if (own?.items.some((it) => it.id === huddleId)) {
        markOwnHuddleSeenLocally(customerUser.id, huddleId);
      }
    }
    setHuddleGroups((prev) =>
      prev.map((g) => {
        const items = g.items.map((it) =>
          it.id === huddleId ? { ...it, viewedByMe: true, viewsCount } : it,
        );
        return {
          ...g,
          items,
          hasUnseen: items.some((it) => !it.viewedByMe),
        };
      }),
    );
    setStandaloneHuddleGroup((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) =>
              it.id === huddleId ? { ...it, viewedByMe: true, viewsCount } : it,
            ),
            hasUnseen: false,
          }
        : prev,
    );
  }

  function handleHuddleDeleted(huddleId: string) {
    setHuddleGroups((prev) =>
      prev
        .map((g) => ({
          ...g,
          items: g.items.filter((it) => it.id !== huddleId),
        }))
        .filter((g) => g.items.length > 0),
    );
    setStandaloneHuddleGroup((prev) => {
      if (!prev) return null;
      const remaining = prev.items.filter((it) => it.id !== huddleId);
      return remaining.length > 0 ? { ...prev, items: remaining } : null;
    });
    showToast("Huddle removed.");
  }

  const tabs: Array<{ id: FeedTab; label: string; authOnly?: boolean }> = [
    { id: "all", label: t("updates.allUpdates", "All Updates") },
    { id: "following", label: t("nav.following", "Following"), authOnly: true },
    { id: "tournaments", label: t("nav.tournaments", "Tournaments") },
    { id: "academies", label: t("nav.academies", "Academies") },
    { id: "teams", label: t("nav.teams", "Teams") },
    { id: "saved", label: t("updates.saved", "Saved"), authOnly: true },
  ];

  const handleOpenSkillsPage = () => {
    navigate("/skills");
  };

  return (
    <div className="max-w-2xl mx-auto px-0 sm:px-4 pt-1 pb-4 space-y-0 sm:space-y-3">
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
                ? "1 New update"
                : `${pendingNewPosts.length} New updates`}
            </span>
          </button>
        </div>
      )}

      {/* 24h Huddles Strip — Clean Instagram-style Stories right below header */}
      <HuddleStrip
        groups={huddleGroups}
        loading={loadingHuddles}
        showAddControl
        onOpenGroup={(idx) => setViewerGroupIdx(idx)}
        onAddHuddle={() => {
          if (!customerUser) {
            navigate('/login?next=/updates');
            return;
          }
          setCreateHuddleOpen(true);
        }}
      />

      {failedUploads.length > 0 && (
        <div className="px-3.5 sm:px-0 mt-2">
          <UploadRetryBanner
            items={failedUploads}
            onRetry={(item) => {
              setFailedUploads(removeFailedUpload(item.id));
              if (item.kind === "story") {
                setCreateHuddleOpen(true);
              } else {
                setCreatePostOpen(true);
              }
            }}
            onDismiss={(id) => setFailedUploads(removeFailedUpload(id))}
          />
        </div>
      )}

      {/* Inline Huddle retry banner when stories fail without cached groups */}
      {huddlesQuery.isError && huddleGroups.length === 0 && (
        <div
          className={`mx-3.5 sm:mx-0 mt-2 px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            isDarkArena
              ? "bg-red-950/35 border-red-500/30 text-red-200"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <span className="truncate">Could not load 24h stories right now.</span>
          <button
            type="button"
            onClick={() => void loadHuddles()}
            className="min-h-[32px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Show compact active filter strip only when user has advanced filters applied */}
      {activeFilterCount > 0 && (
        <div
          className={`flex items-center justify-between gap-2 px-3.5 sm:px-0 py-1.5 border-b sm:border-0 ${
            isDarkArena ? "border-white/10" : "border-slate-100"
          }`}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {tab !== "all" && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize shrink-0 ${
                  isDarkArena
                    ? "bg-[#EA580C]/20 text-orange-300 border border-[#EA580C]/30"
                    : "bg-orange-50 text-[#EA580C]"
                }`}
              >
                {tab}
              </span>
            )}
            {sportFilter && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                  isDarkArena
                    ? "bg-white/10 text-slate-200"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {sportFilter}
              </span>
            )}
            {sort === "popular" && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                  isDarkArena
                    ? "bg-white/10 text-slate-200"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {t("updates.mostPopular", "Most Popular")}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setMediaFilter("all");
              setTab("all");
              setSportFilter("");
              setSort("recent");
            }}
            className="text-[11px] font-bold text-[#EA580C] hover:underline shrink-0 cursor-pointer"
          >
            {t("updates.reset", "Reset")}
          </button>
        </div>
      )}

      {/* Saved Collections Organizer Strip (visible when viewing Saved tab) */}
      {tab === "saved" && (
        <div className="flex items-center gap-1.5 px-3.5 sm:px-0 py-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x">
          {(["All Saved", ...SAVED_COLLECTION_CATEGORIES] as SavedCollectionName[]).map((col) => {
            const active = savedCollection === col;
            const count =
              col === "All Saved"
                ? posts.length
                : posts.filter((p) => savedCollectionMap[p.id] === col).length;
            return (
              <button
                key={col}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  setSavedCollection(col);
                  scrollTabIntoSmartView(e.currentTarget);
                }}
                className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? isDarkArena
                      ? "bg-white text-slate-950 border-white"
                      : "bg-slate-900 text-white border-slate-900"
                    : isDarkArena
                      ? "bg-white/10 text-slate-200 border-white/15 hover:bg-white/15"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>{col}</span>
                {count > 0 && <span className="ml-1.5 opacity-75 tabular-nums">{count}</span>}
              </button>
            );
          })}
        </div>
      )}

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
        ) : error && posts.length === 0 ? null : filteredPosts.length === 0 ? (
          <EmptyState
            variant="matches"
            title={
              mediaFilter !== "all"
                ? `No ${mediaFilter} found in current updates`
                : tab === "following"
                ? "No updates from people you follow yet"
                : tab === "saved"
                ? "No saved updates yet"
                : "No sports updates yet"
            }
            description={
              mediaFilter !== "all"
                ? "Try switching back to All or loading older updates."
                : tab === "following"
                ? "Follow players, teams, academies, and organizers to see their latest posts here."
                : activeFilterCount > 0
                ? "Try resetting your active filters to see more updates."
                : "Tap the + button in the navigation bar to share match highlights or updates."
            }
            action={
              mediaFilter !== "all" || activeFilterCount > 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {mediaFilter !== "all" && hasMore && (
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void postsQuery.fetchNextPage()}
                      className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                        isDarkArena
                          ? "border-white/20 bg-white/10 text-white hover:bg-white/15"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {loadingMore && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
                      )}
                      <span>Load More</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMediaFilter("all");
                      setTab("all");
                      setSportFilter("");
                      setSort("recent");
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{t("updates.reset", "Show All Updates")}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!customerUser) {
                      navigate("/login?next=/updates");
                      return;
                    }
                    setEditingPost(null);
                    setCreatePostOpen(true);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t("updates.shareUpdate", "Share an Update")}</span>
                </button>
              )
            }
          />
        ) : (
          <div className="space-y-0 sm:space-y-4">
            {filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onToggleLike={handleToggleLike}
                onToggleBookmark={handleToggleBookmark}
                onOpenComments={(p) => setCommentsPost(p)}
                onShare={handleShare}
                onAddToHuddle={handleAddPostToHuddle}
                onFollowAuthor={handleFollowAuthor}
                onEdit={(p) => {
                  setEditingPost(p);
                  setCreatePostOpen(true);
                }}
                onDelete={(p) => setDeletingPost(p)}
                onHide={handleHidePost}
                onReport={(p) =>
                  setReportTarget({
                    targetType: "post",
                    targetId: p.id,
                    label: "Update",
                  })
                }
              />
            ))}

            {hasMore && (
              <>
                <div
                  ref={loadMoreSentinelRef}
                  className="h-2"
                  aria-hidden="true"
                />
                <div className="flex justify-center pt-3 pb-2">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void postsQuery.fetchNextPage()}
                    className={`min-h-[44px] px-5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                      isDarkArena
                        ? "border-white/20 bg-white/10 text-white hover:bg-white/15"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {loadingMore && (
                      <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                    )}
                    <span>
                      {loadingMore ? "Loading more..." : "Load More Updates"}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </>

      {/* Filter Sheet Modal */}
      {filterOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilterOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col max-h-[85dvh] overflow-hidden ${
              isDarkArena
                ? "bg-[#121927] border-white/15 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div
              className={`px-5 py-3.5 flex items-center justify-between gap-2 border-b shrink-0 ${
                isDarkArena ? "border-white/10" : "border-slate-100"
              }`}
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#EA580C]" />
                <h3 className="font-display font-bold text-base">
                  {t("updates.filterTitle", "Filter Updates & Skills")}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Close filter modal"
                className={`min-w-[40px] min-h-[40px] -mr-2 rounded-xl flex items-center justify-center cursor-pointer ${
                  isDarkArena
                    ? "text-slate-300 hover:bg-white/10"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              <div className="space-y-2">
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wider ${
                    isDarkArena ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {t("updates.category", "Category")}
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
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition text-left cursor-pointer ${
                          tab === item.id
                            ? isDarkArena
                              ? "bg-white text-slate-950"
                              : "bg-slate-900 text-white"
                            : isDarkArena
                              ? "bg-white/10 text-slate-200 hover:bg-white/15"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="updates-filter-sport"
                  className={`block text-[11px] font-bold uppercase tracking-wider ${
                    isDarkArena ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {t("updates.sport", "Sport")}
                </label>
                <select
                  id="updates-filter-sport"
                  value={sportFilter}
                  onChange={(e) => setSportFilter(e.target.value)}
                  className={`w-full min-h-[44px] px-3 py-2 text-xs font-semibold border rounded-xl ${
                    isDarkArena
                      ? "bg-[#0B101B] border-white/15 text-white"
                      : "bg-slate-50 border-slate-200 text-slate-800"
                  }`}
                >
                  <option value="">{t("common.allSports", "All Sports")}</option>
                  {SPORT_OPTIONS.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label
                  className={`block text-[11px] font-bold uppercase tracking-wider ${
                    isDarkArena ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {t("updates.sortBy", "Sort By")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={sort === "recent"}
                    onClick={() => setSort("recent")}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      sort === "recent"
                        ? isDarkArena
                          ? "bg-white text-slate-950"
                          : "bg-slate-900 text-white"
                        : isDarkArena
                          ? "bg-white/10 text-slate-200 hover:bg-white/15"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {t("updates.mostRecent", "Most Recent")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={sort === "popular"}
                    onClick={() => setSort("popular")}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      sort === "popular"
                        ? isDarkArena
                          ? "bg-white text-slate-950"
                          : "bg-slate-900 text-white"
                        : isDarkArena
                          ? "bg-white/10 text-slate-200 hover:bg-white/15"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {t("updates.mostPopular", "Most Popular")}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onPointerEnter={() =>
                    prefetchRouteChunks("/skills", {
                      isCustomer,
                      customerScope,
                      scope,
                    })
                  }
                  onClick={() => {
                    setFilterOpen(false);
                    handleOpenSkillsPage();
                  }}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                    isDarkArena
                      ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                      : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800"
                  }`}
                >
                  <Film className="w-4 h-4 text-[#EA580C]" />
                  <span>Open Fullscreen Skills Feed</span>
                </button>
              </div>
            </div>

            <div
              className={`sticky bottom-0 px-5 pt-3 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] flex items-center justify-between gap-2 border-t shrink-0 ${
                isDarkArena
                  ? "bg-[#0B101B] border-white/10"
                  : "bg-slate-50 border-slate-100"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setTab("all");
                  setSportFilter("");
                  setSort("recent");
                  setMediaFilter("all");
                }}
                className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold cursor-pointer ${
                  isDarkArena
                    ? "border-white/20 text-slate-200 hover:bg-white/10"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {t("updates.reset", "Reset")}
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="min-h-[44px] px-6 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {t("updates.apply", "Apply")}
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
          if (mode === "edit") {
            updatePostsInCache((prev) =>
              prev.map((p) => (p.id === savedPost.id ? savedPost : p)),
            );
            void queryClient.invalidateQueries({
              queryKey: queryKeys.communityRoot,
            });
            void queryClient.invalidateQueries({
              queryKey: queryKeys.reelsRoot,
            });
            showToast("Update saved.");
          } else {
            prependPostToActiveFeed(savedPost);
            void queryClient.invalidateQueries({
              queryKey: queryKeys.communityRoot,
            });
            void queryClient.invalidateQueries({
              queryKey: queryKeys.reelsRoot,
            });
            showToast("Post published live!");
          }
        }}
      />

      <CommentsSheetModal
        open={Boolean(commentsPost)}
        postId={commentsPost?.id || ""}
        postAuthorId={commentsPost?.authorUserId || ""}
        onClose={() => setCommentsPost(null)}
        onCommentsCountChange={(count) => {
          if (!commentsPost) return;
          updatePostsInCache((prev) =>
            prev.map((p) =>
              p.id === commentsPost.id ? { ...p, commentsCount: count } : p,
            ),
          );
        }}
      />

      <CreateHuddleModal
        open={createHuddleOpen}
        reshareSource={postReshareSource}
        onClose={() => {
          setCreateHuddleOpen(false);
          setPostReshareSource(null);
        }}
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
        onAddToHuddle={(p) => {
          if (p.mode === "post") {
            handleAddPostToHuddle(p.post);
          }
        }}
        onClose={() => setSharePayload(null)}
        onShared={(info) => {
          if (
            sharePayload?.mode === "post" &&
            typeof info?.sharesCount === "number"
          ) {
            const targetId = sharePayload.post.id;
            updatePostsInCache((prev) =>
              prev.map((p) =>
                p.id === targetId
                  ? { ...p, sharesCount: info.sharesCount! }
                  : p,
              ),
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
            if (e.target === e.currentTarget && !deletingBusy)
              setDeletingPost(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-4 ${
              isDarkArena
                ? "bg-[#121927] border-white/15 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isDarkArena
                    ? "bg-red-500/20 text-red-400"
                    : "bg-red-50 text-red-600"
                }`}
              >
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base">
                  Delete Update?
                </h3>
                <p
                  className={`text-xs ${
                    isDarkArena ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  This removes the post and its comments permanently.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => setDeletingPost(null)}
                className={`min-h-[40px] px-4 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isDarkArena
                    ? "border-white/20 text-slate-200 hover:bg-white/10"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={confirmDeletePost}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {deletingBusy && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Collection Picker Toast after bookmarking */}
      {lastSavedPostId && (
        <div
          role="region"
          aria-label="Organize saved post"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[94vw] px-3 py-2 rounded-2xl bg-slate-900 text-white text-xs shadow-2xl border border-slate-700 flex flex-wrap items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold mr-1">Save to:</span>
          {SAVED_COLLECTION_CATEGORIES.map((col) => {
            const chosen = savedCollectionMap[lastSavedPostId] === col;
            return (
              <button
                key={col}
                type="button"
                onClick={() => {
                  assignCollection(lastSavedPostId, chosen ? null : col);
                  setLastSavedPostId(null);
                  showToast(chosen ? "Moved to All Saved." : `Saved to ${col}!`);
                }}
                className={`min-h-[30px] px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                  chosen
                    ? "bg-[#EA580C] text-white"
                    : "bg-white/15 hover:bg-white/25 text-white"
                }`}
              >
                {col}
              </button>
            );
          })}
          <button
            type="button"
            aria-label="Dismiss save collection prompt"
            onClick={() => setLastSavedPostId(null)}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Feedback Toast */}
      {toastMsg && !lastSavedPostId && (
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

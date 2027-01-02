import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Film,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  reelService,
  type ReelItem,
  type ReelsFeedPage,
} from '../../services/community/reelService.ts';
import {
  communityService,
  type SocialAuthorSummary,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { getSkillDrillTags } from '../../constants/skillsDrills.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { ReelPlayerCard, type ReelLifecycleState } from '../../components/community/ReelPlayerCard.tsx';
import { ReelCommentsDrawer } from '../../components/community/ReelCommentsDrawer.tsx';
import { CommentsSheetModal } from '../../components/community/CommentsSheetModal.tsx';
import { ShareContentModal, type ShareModalPayload } from '../../components/community/ShareContentModal.tsx';
import { CreateHuddleModal, type HuddleReshareSource } from '../../components/community/CreateHuddleModal.tsx';
import { enqueueLatestAction, isInteractionActive } from '../../utils/interactionQueue.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';

const REPORT_REASONS: Array<{ key: string; label: string }> = [
  { key: 'SPAM', label: 'Spam or misleading' },
  { key: 'HARASSMENT', label: 'Harassment or bullying' },
  { key: 'HATE_SPEECH', label: 'Hate speech' },
  { key: 'INAPPROPRIATE_MEDIA', label: 'Inappropriate content' },
  { key: 'IMPERSONATION', label: 'Impersonation' },
  { key: 'SCAM', label: 'Scam or fraud' },
  { key: 'OTHER', label: 'Other' },
];
import {
  InvitePlayerToTeamModal,
  type InvitePlayerTarget,
} from '../../components/players/InvitePlayerToTeamModal.tsx';

type ReelsFeedMode = 'for-you' | 'following' | 'verified';

interface FromPostVideoState {
  postId: string;
  videoUrl: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  caption?: string;
  sportType?: string;
  authorUserId?: string;
  author?: SocialAuthorSummary | null;
  likesCount?: number;
  commentsCount?: number;
  sharesCount?: number;
  likedByMe?: boolean;
  createdAt?: string;
  skillId?: string;
}

interface ReelsPageProps {
  isTabActive?: boolean;
}

export function ReelsPage({ isTabActive = true }: ReelsPageProps = {}) {
  const { reelId: routeReelId } = useParams<{ reelId?: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const fromPostVideo =
    (location.state as { fromPostVideo?: FromPostVideoState } | null)?.fromPostVideo || null;
  const postIdParam = searchParams.get('postId') || fromPostVideo?.postId || '';
  const videoUrlParam = searchParams.get('videoUrl') || fromPostVideo?.videoUrl || '';
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const queryClient = useQueryClient();
  const { lowDataMode, toggleLowDataMode } = useLowDataMode();
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isOnline = useOnlineStatus();

  const [feedMode, setFeedMode] = useState<ReelsFeedMode>('for-you');
  const [sportFilter, setSportFilter] = useState<string>('ALL');
  const [skillFilter, setSkillFilter] = useState<string>('ALL');
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('maidanlive_reels_muted_v1') === 'true';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('maidanlive_reels_muted_v1', muted ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [muted]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [followingOverrides, setFollowingOverrides] = useState<Record<string, boolean>>({});
  const [postVideoOverride, setPostVideoOverride] = useState<{
    likedByMe?: boolean;
    likesCount?: number;
    commentsCount?: number;
    sharesCount?: number;
  }>({});
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [commentsPostTarget, setCommentsPostTarget] = useState<{
    postId: string;
    authorId: string;
  } | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareModalPayload | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftSportFilter, setDraftSportFilter] = useState<string>('ALL');
  const [draftSkillFilter, setDraftSkillFilter] = useState<string>('ALL');
  const [huddleReshare, setHuddleReshare] = useState<HuddleReshareSource | null>(null);
  const [inviteTarget, setInviteTarget] = useState<InvitePlayerTarget | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmReel, setDeleteConfirmReel] = useState<ReelItem | null>(null);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [cssFullscreen, setCssFullscreen] = useState(false);
  const [dataSaverNotice, setDataSaverNotice] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    message: string;
    undoLabel?: string;
    onUndo?: () => void;
  } | null>(null);
  const [autoScroll, setAutoScroll] = useState(false);
  const [hiddenReelIds, setHiddenReelIds] = useState<Set<string>>(new Set());
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, 'INTERESTED' | 'NOT_INTERESTED' | null>
  >({});
  const [reportReel, setReportReel] = useState<ReelItem | null>(null);
  const [reportReason, setReportReason] = useState('SPAM');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const dataSaverNoticeTimerRef = useRef<number | null>(null);
  const actionNoticeTimerRef = useRef<number | null>(null);

  const showActionNotice = useCallback(
    (
      message: string,
      options?: { undoLabel?: string; onUndo?: () => void; durationMs?: number }
    ) => {
      if (actionNoticeTimerRef.current) {
        window.clearTimeout(actionNoticeTimerRef.current);
      }
      setActionNotice({
        message,
        undoLabel: options?.undoLabel,
        onUndo: options?.onUndo,
      });
      actionNoticeTimerRef.current = window.setTimeout(() => {
        setActionNotice(null);
      }, options?.durationMs ?? 3200);
    },
    []
  );

  const isFullscreen = nativeFullscreen || cssFullscreen;
  const activeFilterCount = (sportFilter !== 'ALL' ? 1 : 0) + (skillFilter !== 'ALL' ? 1 : 0);
  const draftDrillOptions = useMemo(
    () => getSkillDrillTags(draftSportFilter === 'ALL' ? undefined : draftSportFilter),
    [draftSportFilter]
  );

  const filters = useMemo(
    () => ({
      feedMode,
      sportType: sportFilter === 'ALL' ? '' : sportFilter,
      skillTag: skillFilter === 'ALL' ? '' : skillFilter,
      limit: 8,
    }),
    [feedMode, sportFilter, skillFilter]
  );

  const feedQueryKey = queryKeys.reelsFeed(customerScope, filters);

  const feedQuery = useInfiniteQuery({
    queryKey: feedQueryKey,
    initialPageParam: null as string | null,
    enabled: !(feedMode === 'following' && !customerUser),
    queryFn: ({ pageParam }) =>
      reelService.listReels(
        {
          cursor: pageParam,
          limit: 8,
          feedMode,
          sportType: sportFilter === 'ALL' ? undefined : sportFilter,
          skillTag: skillFilter === 'ALL' ? undefined : skillFilter,
        },
        isCustomer
      ),
    getNextPageParam: (lastPage) => (lastPage?.hasMore ? lastPage.nextCursor : undefined),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  const deepLinkQuery = useQuery({
    queryKey: queryKeys.reelDetail(routeReelId || '', customerScope),
    queryFn: () => reelService.getReelById(routeReelId || '', isCustomer),
    enabled: Boolean(routeReelId),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  const postVideoQuery = useQuery({
    queryKey: ['post-video-detail', postIdParam, customerScope],
    queryFn: () => communityService.getPost(postIdParam, isCustomer),
    enabled: Boolean(postIdParam && !fromPostVideo),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  useEffect(() => {
    setPostVideoOverride({});
  }, [postIdParam, videoUrlParam]);

  const reels = useMemo(() => {
    const pages = feedQuery.data?.pages || [];
    const merged: ReelItem[] = [];
    const seen = new Set<string>();
    if (deepLinkQuery.data) {
      merged.push(deepLinkQuery.data);
      seen.add(deepLinkQuery.data.id);
    }
    for (const p of pages) {
      for (const r of p.reels || []) {
        if (!seen.has(r.id)) {
          seen.add(r.id);
          merged.push(r);
        }
      }
    }

    const postRecord = postVideoQuery.data || null;
    const postMediaVideo = postRecord?.mediaItems?.find((m) => m.type === 'video');
    const resolvedTargetVideoUrl = videoUrlParam || postMediaVideo?.url || '';

    if (resolvedTargetVideoUrl) {
      const targetResolved = resolveApiMediaUrl(resolvedTargetVideoUrl);
      const matchIdx = merged.findIndex(
        (r) =>
          r.playbackUrl === resolvedTargetVideoUrl ||
          r.dataSaverUrl === resolvedTargetVideoUrl ||
          resolveApiMediaUrl(r.playbackUrl) === targetResolved ||
          resolveApiMediaUrl(r.dataSaverUrl) === targetResolved
      );
      if (matchIdx > 0) {
        const [matched] = merged.splice(matchIdx, 1);
        merged.unshift(matched);
      } else if (
        matchIdx === -1 &&
        !deepLinkQuery.data &&
        feedMode === 'for-you' &&
        sportFilter === 'ALL' &&
        skillFilter === 'ALL'
      ) {
        const authorSummary = fromPostVideo?.author || postRecord?.author || null;
        const syntheticId = postIdParam ? `post-video:${postIdParam}` : 'post-video:clip';
        const syntheticReel: ReelItem = {
          id: syntheticId,
          authorUserId: fromPostVideo?.authorUserId || postRecord?.authorUserId || '',
          author: authorSummary
            ? {
                id: authorSummary.id,
                name: authorSummary.name,
                username: authorSummary.username,
                avatarUrl: authorSummary.avatarUrl,
                favoriteSport: authorSummary.favoriteSport,
                city: authorSummary.city,
                isFollowedByMe: authorSummary.isFollowedByMe,
              }
            : null,
          caption: fromPostVideo?.caption ?? postRecord?.caption ?? '',
          sportType: fromPostVideo?.sportType || postRecord?.sportType || 'Sports',
          skillTag: 'Highlight',
          playbackUrl: resolvedTargetVideoUrl,
          dataSaverUrl: resolvedTargetVideoUrl,
          thumbnailUrl: fromPostVideo?.thumbnailUrl || postMediaVideo?.thumbnailUrl || '',
          cloudinaryPublicId: '',
          storageProvider: 'local',
          mimeType: 'video/mp4',
          bytes: 0,
          durationSeconds:
            fromPostVideo?.durationSeconds ?? postMediaVideo?.durationSeconds ?? 0,
          width: null,
          height: null,
          aspectRatio: '9:16',
          uploadStatus: 'READY',
          processingStatus: 'READY',
          likesCount:
            postVideoOverride.likesCount ??
            fromPostVideo?.likesCount ??
            postRecord?.likesCount ??
            0,
          commentsCount:
            postVideoOverride.commentsCount ??
            fromPostVideo?.commentsCount ??
            postRecord?.commentsCount ??
            0,
          sharesCount:
            postVideoOverride.sharesCount ??
            fromPostVideo?.sharesCount ??
            postRecord?.sharesCount ??
            0,
          viewsCount: 0,
          likedByMe:
            postVideoOverride.likedByMe ??
            fromPostVideo?.likedByMe ??
            postRecord?.likedByMe ??
            false,
          createdAt: fromPostVideo?.createdAt || postRecord?.createdAt || new Date().toISOString(),
        };
        merged.unshift(syntheticReel);
      }
    }
    return merged.filter((r) => !hiddenReelIds.has(r.id));
  }, [
    feedQuery.data,
    deepLinkQuery.data,
    postVideoQuery.data,
    fromPostVideo,
    postIdParam,
    videoUrlParam,
    postVideoOverride,
    feedMode,
    sportFilter,
    skillFilter,
    hiddenReelIds,
  ]);

  // Reset to top when feed mode, sport, drill, or deep-link ID changes
  useEffect(() => {
    setActiveIndex(0);
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTop = 0;
    }
  }, [feedMode, sportFilter, skillFilter, routeReelId, videoUrlParam, postIdParam]);

  // IntersectionObserver + scroll-settle sync for responsive Instagram-style reel transitions
  useEffect(() => {
    const root = feedContainerRef.current;
    if (!root || reels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const idx = Number((entry.target as HTMLElement).dataset.reelIndex);
            if (!Number.isNaN(idx)) {
              bestRatio = entry.intersectionRatio;
              bestIdx = idx;
            }
          }
        }
        if (bestIdx >= 0 && bestRatio >= 0.5) {
          setActiveIndex(bestIdx);
        }
      },
      { root, threshold: [0.35, 0.5, 0.75] }
    );

    itemRefs.current.forEach((el) => observer.observe(el));

    let settleTimer: number | null = null;
    const onScrollSettle = () => {
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        const h = root.clientHeight;
        if (h <= 0) return;
        const estimated = Math.max(0, Math.min(reels.length - 1, Math.round(root.scrollTop / h)));
        setActiveIndex((curr) => (curr === estimated ? curr : estimated));
      }, 110);
    };
    root.addEventListener('scroll', onScrollSettle, { passive: true });

    return () => {
      observer.disconnect();
      root.removeEventListener('scroll', onScrollSettle);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [reels.length]);

  // Cursor prefetch when approaching tail
  useEffect(() => {
    if (
      reels.length > 0 &&
      activeIndex >= reels.length - 3 &&
      feedQuery.hasNextPage &&
      !feedQuery.isFetchingNextPage
    ) {
      void feedQuery.fetchNextPage();
    }
  }, [activeIndex, reels.length, feedQuery.hasNextPage, feedQuery.isFetchingNextPage]);

  const scrollToIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(reels.length - 1, targetIdx));
      const el = itemRefs.current.get(clamped);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveIndex(clamped);
      }
    },
    [reels.length]
  );

  useEffect(() => {
    const onFsChange = () => {
      setNativeFullscreen(Boolean(document.fullscreenElement === stageRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (dataSaverNoticeTimerRef.current) {
        window.clearTimeout(dataSaverNoticeTimerRef.current);
      }
      if (actionNoticeTimerRef.current) {
        window.clearTimeout(actionNoticeTimerRef.current);
      }
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    if (nativeFullscreen) {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        setNativeFullscreen(false);
      }
      setCssFullscreen(false);
      return;
    }
    if (cssFullscreen) {
      setCssFullscreen(false);
      return;
    }
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        return;
      }
    } catch {
      // Fallback to CSS fullscreen when native fullscreen is blocked (e.g., embedded iframe)
    }
    setCssFullscreen(true);
  }, [nativeFullscreen, cssFullscreen]);

  const handleToggleDataSaver = useCallback(() => {
    const nextEnabled = !lowDataMode;
    toggleLowDataMode();
    if (dataSaverNoticeTimerRef.current) {
      window.clearTimeout(dataSaverNoticeTimerRef.current);
    }
    setDataSaverNotice(
      nextEnabled
        ? 'Data Saver ON — Switched to 480p eco streaming to save mobile data & load faster on slow internet.'
        : 'Data Saver OFF — Switched to Standard HD quality for sharpest video playback.'
    );
    dataSaverNoticeTimerRef.current = window.setTimeout(() => {
      setDataSaverNotice(null);
    }, 4500);
  }, [lowDataMode, toggleLowDataMode]);

  useEffect(() => {
    const onHeaderToggle = () => {
      handleToggleDataSaver();
    };
    window.addEventListener('maidanlive:reels-toggle-data-saver', onHeaderToggle);
    return () => {
      window.removeEventListener('maidanlive:reels-toggle-data-saver', onHeaderToggle);
    };
  }, [handleToggleDataSaver]);

  // Pause any active video immediately when swiping away from Skills tab
  useEffect(() => {
    if (isTabActive) return;
    const container = feedContainerRef.current;
    if (!container) return;
    container.querySelectorAll('video').forEach((video) => {
      try {
        video.pause();
      } catch {
        // ignore pause errors
      }
    });
  }, [isTabActive]);

  // Keyboard navigation on desktop
  useEffect(() => {
    if (!isTabActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (commentsReel || commentsPostTarget || sharePayload || reportReel || deleteConfirmReel) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((prev) => !prev);
      } else if (e.key === 'Escape' && cssFullscreen) {
        setCssFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTabActive, activeIndex, scrollToIndex, commentsReel, commentsPostTarget, sharePayload, reportReel, deleteConfirmReel, cssFullscreen]);

  function patchReelInCaches(reelId: string, updater: (r: ReelItem) => ReelItem) {
    queryClient.setQueryData<InfiniteData<ReelsFeedPage>>(feedQueryKey, (prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pages: prev.pages.map((p) => ({
          ...p,
          reels: p.reels.map((r) => (r.id === reelId ? updater(r) : r)),
        })),
      };
    });
    if (routeReelId === reelId) {
      queryClient.setQueryData<ReelItem>(
        queryKeys.reelDetail(reelId, customerScope),
        (prev) => (prev ? updater(prev) : prev)
      );
    }
  }

  useEffect(() => {
    const release = retainCommunityRoom();
    const socket = getSocketClient();

    const lastVersions = new Map<string, number>();
    const acceptEventVersion = (key: string, version?: number): boolean => {
      if (typeof version !== 'number' || !Number.isFinite(version)) return true;
      const prev = lastVersions.get(key) ?? 0;
      if (version < prev) return false;
      lastVersions.set(key, version);
      return true;
    };

    const onReelLiked = (payload: { reelId?: string; likesCount?: number; version?: number }) => {
      if (
        !payload?.reelId ||
        typeof payload.likesCount !== 'number' ||
        isInteractionActive(`reel-like:${payload.reelId}`) ||
        !acceptEventVersion(`liked:${payload.reelId}`, payload.version)
      ) {
        return;
      }
      patchReelInCaches(payload.reelId, (r) => ({ ...r, likesCount: payload.likesCount! }));
    };

    const onReelBookmarked = (payload: {
      reelId?: string;
      bookmarksCount?: number;
      version?: number;
    }) => {
      if (
        !payload?.reelId ||
        typeof payload.bookmarksCount !== 'number' ||
        isInteractionActive(`reel-bookmark:${payload.reelId}`) ||
        !acceptEventVersion(`bookmarked:${payload.reelId}`, payload.version)
      ) {
        return;
      }
      patchReelInCaches(payload.reelId, (r) => ({
        ...r,
        bookmarksCount: payload.bookmarksCount!,
      }));
    };

    const onReelCommented = (payload: {
      reelId?: string;
      commentsCount?: number;
      deletedCommentIds?: string[];
      version?: number;
    }) => {
      if (
        !payload?.reelId ||
        typeof payload.commentsCount !== 'number' ||
        !acceptEventVersion(`commented:${payload.reelId}`, payload.version)
      ) {
        return;
      }
      patchReelInCaches(payload.reelId, (r) => ({
        ...r,
        commentsCount: payload.commentsCount!,
      }));
      if (Array.isArray(payload.deletedCommentIds) && payload.deletedCommentIds.length > 0) {
        const removed = new Set(payload.deletedCommentIds);
        queryClient.setQueryData<{ comments: Array<{ id: string; parentCommentId?: string | null }> }>(
          queryKeys.reelComments(payload.reelId),
          (prev) =>
            prev
              ? {
                  comments: prev.comments.filter(
                    (c) => !removed.has(c.id) && !removed.has(c.parentCommentId || '')
                  ),
                }
              : prev
        );
      }
    };

    const onReelDeleted = (payload: { reelId?: string }) => {
      if (!payload?.reelId) return;
      setHiddenReelIds((prev) => {
        if (prev.has(payload.reelId!)) return prev;
        const next = new Set(prev);
        next.add(payload.reelId!);
        return next;
      });
      setCommentsReel((curr) => (curr?.id === payload.reelId ? null : curr));
    };

    socket.on('community:reel:liked', onReelLiked);
    socket.on('community:reel:bookmarked', onReelBookmarked);
    socket.on('community:reel:commented', onReelCommented);
    socket.on('community:reel:deleted', onReelDeleted);

    return () => {
      release();
      socket.off('community:reel:liked', onReelLiked);
      socket.off('community:reel:bookmarked', onReelBookmarked);
      socket.off('community:reel:commented', onReelCommented);
      socket.off('community:reel:deleted', onReelDeleted);
    };
  }, [feedQueryKey, routeReelId, customerScope, queryClient]);

  async function handleLike(reel: ReelItem, onlyIfNotLiked = false) {
    if (!customerUser) {
      navigate(
        `/login?next=${encodeURIComponent(
          routeReelId ? `/skills/${routeReelId}` : '/skills'
        )}`
      );
      return;
    }
    if (onlyIfNotLiked && reel.likedByMe) return;

    const prevLiked = reel.likedByMe;
    const prevCount = reel.likesCount;
    const nextLiked = onlyIfNotLiked ? true : !prevLiked;
    if (onlyIfNotLiked && prevLiked) return;

    if (reel.id.startsWith('post-video:')) {
      if (!postIdParam) return;
      setPostVideoOverride((prev) => ({
        ...prev,
        likedByMe: nextLiked,
        likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
      }));
      enqueueLatestAction(
        `post:like:${postIdParam}`,
        () => communityService.setLike(postIdParam, nextLiked),
        {
          onSuccess: (res) => {
            setPostVideoOverride((prev) => ({
              ...prev,
              likedByMe: res.liked,
              likesCount: res.likesCount,
            }));
          },
          onError: (err) => {
            setPostVideoOverride((prev) => ({
              ...prev,
              likedByMe: prevLiked,
              likesCount: prevCount,
            }));
            showActionNotice(extractApiError(err, 'Could not update like. Please retry.'));
          },
        }
      );
      return;
    }

    patchReelInCaches(reel.id, (r) => ({
      ...r,
      likedByMe: nextLiked,
      likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
    }));

    enqueueLatestAction(
      `reel:like:${reel.id}`,
      () => reelService.setLike(reel.id, nextLiked),
      {
        onSuccess: (res) => {
          patchReelInCaches(reel.id, (r) => ({
            ...r,
            likedByMe: res.liked,
            likesCount: res.likesCount,
          }));
        },
        onError: (err) => {
          patchReelInCaches(reel.id, (r) => ({
            ...r,
            likedByMe: prevLiked,
            likesCount: prevCount,
          }));
          showActionNotice(extractApiError(err, 'Could not update like. Please retry.'));
        },
      }
    );
  }

  async function handleSaveReel(reel: ReelItem) {
    if (!customerUser) {
      navigate('/login?next=/skills');
      return;
    }
    if (reel.id.startsWith('post-video:')) return;
    const prevSaved = Boolean(reel.bookmarkedByMe);
    const prevCount = Number(reel.bookmarksCount || 0);
    const nextSaved = !prevSaved;
    patchReelInCaches(reel.id, (r) => ({
      ...r,
      bookmarkedByMe: nextSaved,
      bookmarksCount: Math.max(0, prevCount + (nextSaved ? 1 : -1)),
    }));
    enqueueLatestAction(
      `reel:bookmark:${reel.id}`,
      () => reelService.setBookmark(reel.id, nextSaved),
      {
        onSuccess: (res) => {
          patchReelInCaches(reel.id, (r) => ({
            ...r,
            bookmarkedByMe: res.bookmarked,
            bookmarksCount: res.bookmarksCount,
          }));
          void queryClient.invalidateQueries({ queryKey: ['savedHub', 'reels'] });
          showActionNotice(res.bookmarked ? 'Saved to your collection.' : 'Removed from Saved.');
        },
        onError: (err) => {
          patchReelInCaches(reel.id, (r) => ({
            ...r,
            bookmarkedByMe: prevSaved,
            bookmarksCount: prevCount,
          }));
          showActionNotice(extractApiError(err, 'Could not update saved state.'));
        },
      }
    );
  }

  async function handleReelFeedback(reel: ReelItem, value: 'INTERESTED' | 'NOT_INTERESTED') {
    if (!customerUser) {
      navigate('/login?next=/skills');
      return;
    }
    setFeedbackMap((prev) => ({ ...prev, [reel.id]: value }));
    if (value === 'NOT_INTERESTED') {
      setHiddenReelIds((prev) => new Set(prev).add(reel.id));
      showActionNotice("We'll show fewer videos like this.", {
        undoLabel: 'Undo',
        durationMs: 4200,
        onUndo: () => {
          setHiddenReelIds((prev) => {
            const next = new Set(prev);
            next.delete(reel.id);
            return next;
          });
          setFeedbackMap((prev) => ({ ...prev, [reel.id]: null }));
          void reelService.setFeedback(reel.id, 'NONE').catch(() => {});
        },
      });
    } else {
      showActionNotice("Got it! We'll show more like this.");
    }
    try {
      await reelService.setFeedback(reel.id, value);
    } catch (err) {
      showActionNotice(extractApiError(err, 'Could not save preference.'));
    }
  }

  async function handleSubmitReelReport() {
    if (!reportReel || reportBusy) return;
    if (!customerUser) {
      navigate('/login?next=/skills');
      return;
    }
    setReportBusy(true);
    try {
      await communityService.submitContentReport({
        targetType: 'reel',
        targetId: reportReel.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportReel(null);
      setReportDetails('');
      setReportReason('SPAM');
      showActionNotice('Report submitted. Our team will review it.');
    } catch (err) {
      showActionNotice(extractApiError(err, 'Could not submit report.'));
    } finally {
      setReportBusy(false);
    }
  }

  async function handleFollowAuthor(authorId: string) {
    if (!customerUser) {
      navigate('/login?next=/skills');
      return;
    }
    try {
      const res = await communityService.toggleFollowUser(authorId);
      const isNowFollowing = res.followStatus === 'ACCEPTED';
      setFollowingOverrides((p) => ({ ...p, [authorId]: isNowFollowing }));
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
      void queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
    } catch (err) {
      showActionNotice(extractApiError(err, 'Could not update follow status.'));
    }
  }

  async function handleDeleteReel(reel: ReelItem) {
    if (deletingId) return;
    setDeletingId(reel.id);
    try {
      await reelService.deleteReel(reel.id);
      queryClient.setQueryData<InfiniteData<ReelsFeedPage>>(feedQueryKey, (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          pages: prev.pages.map((p) => ({
            ...p,
            reels: p.reels.filter((r) => r.id !== reel.id),
          })),
        };
      });
      setHiddenReelIds((prev) => new Set(prev).add(reel.id));
      setDeleteConfirmReel(null);
      showActionNotice('Skill video deleted.');
      if (routeReelId === reel.id) {
        navigate('/skills', { replace: true });
      }
    } catch (err) {
      showActionNotice(extractApiError(err, 'Failed to delete Skill.'));
    } finally {
      setDeletingId(null);
    }
  }

  const useDarkControls = isDarkArena || isFullscreen;
  const selectOptionClass = useDarkControls ? 'bg-slate-900 text-white' : 'bg-white text-slate-900';

  return (
    <div
      ref={stageRef}
      className={
        cssFullscreen
          ? 'fixed inset-0 z-[95] flex flex-col bg-black text-white overflow-hidden'
          : `relative flex flex-col w-full h-full overflow-hidden transition-colors ${
              isDarkArena ? 'bg-[#080C16] text-white' : 'bg-slate-50 text-slate-900'
            }`
      }
    >
      {/* Compact Single-Row Top Navigation (hidden completely during Full Screen mode) */}
      {!isFullscreen && (
        <div
          className={`shrink-0 z-40 px-2.5 sm:px-5 py-2 border-b backdrop-blur-xs transition-colors ${
            isDarkArena
              ? 'bg-[#0B101B]/95 border-white/10 text-white'
              : 'bg-white/95 border-slate-200 text-slate-900'
          }`}
        >
        <div className="pointer-events-auto w-full flex items-center justify-between gap-2 max-w-[460px] mx-auto">
          <div
            role="tablist"
            aria-label="Skills feed mode"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={feedMode === 'for-you'}
              onClick={() => setFeedMode('for-you')}
              className={`shrink-0 h-8 sm:h-9 px-3 sm:px-4 rounded-full text-[11.5px] sm:text-xs font-bold whitespace-nowrap transition inline-flex items-center justify-center cursor-pointer ${
                feedMode === 'for-you'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : useDarkControls
                    ? 'bg-white/10 hover:bg-white/15 border border-white/15 text-white/90'
                    : 'bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700'
              }`}
            >
              For You
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={feedMode === 'verified'}
              aria-label="Verified Talent"
              onClick={() => setFeedMode('verified')}
              className={`shrink-0 h-8 sm:h-9 px-3 sm:px-4 rounded-full text-[11.5px] sm:text-xs font-bold whitespace-nowrap transition inline-flex items-center gap-1 cursor-pointer ${
                feedMode === 'verified'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : useDarkControls
                    ? 'bg-white/10 hover:bg-white/15 border border-white/15 text-white/90'
                    : 'bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700'
              }`}
            >
              <ShieldCheck
                className={`w-3.5 h-3.5 shrink-0 ${
                  feedMode === 'verified' ? 'text-white' : 'text-[#EA580C]'
                }`}
              />
              <span>Verified</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={feedMode === 'following'}
              onClick={() => setFeedMode('following')}
              className={`shrink-0 h-8 sm:h-9 px-3 sm:px-4 rounded-full text-[11.5px] sm:text-xs font-bold whitespace-nowrap transition inline-flex items-center justify-center cursor-pointer ${
                feedMode === 'following'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : useDarkControls
                    ? 'bg-white/10 hover:bg-white/15 border border-white/15 text-white/90'
                    : 'bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700'
              }`}
            >
              Following
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setDraftSportFilter(sportFilter);
              setDraftSkillFilter(skillFilter);
              setFilterOpen(true);
            }}
            aria-label="Filter Skills"
            title="Filter Skills"
            className={`relative shrink-0 h-8 sm:h-9 min-w-[34px] px-2.5 rounded-full border inline-flex items-center justify-center gap-1 text-xs font-bold transition cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-[#EA580C] border-[#EA580C] text-white shadow-sm'
                : useDarkControls
                  ? 'bg-white/10 hover:bg-white/15 border-white/15 text-white/90'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {activeFilterCount > 0 && (
              <span className="text-[10px] font-mono tabular-nums">{activeFilterCount}</span>
            )}
          </button>
        </div>
        </div>
      )}

      {/* Main Feed Stage Area */}
      <div className="relative flex-1 min-h-0 w-full">
        {/* Data Saver Toggle Explanation Banner */}
        {dataSaverNotice && (
          <div
            className={`absolute top-3 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,26rem)] px-3.5 py-2.5 rounded-xl backdrop-blur-xs border text-xs font-medium shadow-xl flex items-start justify-between gap-2 ${
              useDarkControls
                ? 'bg-slate-900/95 border-white/20 text-white'
                : 'bg-white/95 border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              <Wifi
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  lowDataMode ? 'text-emerald-500' : 'text-orange-500'
                }`}
              />
              <span className="leading-snug">{dataSaverNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setDataSaverNotice(null)}
              aria-label="Dismiss Data Saver notice"
              className={`p-0.5 rounded shrink-0 ${
                useDarkControls
                  ? 'text-white/70 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {actionNotice && (
          <div
            role="status"
            className="pointer-events-auto absolute bottom-10 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2 rounded-full bg-slate-950/80 backdrop-blur-sm border border-white/15 text-white text-xs font-semibold shadow-xl flex items-center gap-3"
          >
            <span className="leading-snug">{actionNotice.message}</span>
            {actionNotice.undoLabel && actionNotice.onUndo && (
              <button
                type="button"
                onClick={() => {
                  const fn = actionNotice.onUndo;
                  setActionNotice(null);
                  fn?.();
                }}
                className="font-bold text-[#FB923C] hover:text-[#FDBA74] cursor-pointer"
              >
                {actionNotice.undoLabel}
              </button>
            )}
          </div>
        )}

        {/* Desktop Previous / Next Skill Controls (hidden in Full Screen) */}
        {reels.length > 1 && !isFullscreen && (
          <div className="hidden md:flex flex-col gap-2 absolute right-6 top-1/2 -translate-y-1/2 z-40">
            <button
              type="button"
              disabled={activeIndex <= 0}
              onClick={() => scrollToIndex(activeIndex - 1)}
              aria-label="Previous skill"
              className={`w-11 h-11 rounded-full disabled:opacity-30 border flex items-center justify-center backdrop-blur-xs transition ${
                useDarkControls
                  ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                  : 'bg-white/95 hover:bg-white border-slate-200 text-slate-800 shadow-md'
              }`}
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              disabled={activeIndex >= reels.length - 1}
              onClick={() => scrollToIndex(activeIndex + 1)}
              aria-label="Next skill"
              className={`w-11 h-11 rounded-full disabled:opacity-30 border flex items-center justify-center backdrop-blur-xs transition ${
                useDarkControls
                  ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                  : 'bg-white/95 hover:bg-white border-slate-200 text-slate-800 shadow-md'
              }`}
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Vertical Snap Feed */}
        {feedMode === 'following' && !customerUser ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                useDarkControls ? 'bg-white/10' : 'bg-orange-50 border border-orange-200'
              }`}
            >
              <Film className="w-8 h-8 text-[#EA580C]" />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <h1 className="font-display font-bold text-lg">Following Feed</h1>
              <p className={`text-xs ${useDarkControls ? 'text-slate-300' : 'text-slate-600'}`}>
                Sign in to watch Skills from athletes, coaches, and teammates you follow.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/login?next=/skills')}
              className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold"
            >
              Sign In
            </button>
          </div>
        ) : (feedQuery.isLoading || (Boolean(postIdParam) && !videoUrlParam && postVideoQuery.isLoading)) &&
          reels.length === 0 ? (
          <div
            aria-label="Loading sports Skills"
            className="w-full h-full flex items-center justify-center p-0 sm:p-4"
          >
            <div
              className={`relative w-full h-full sm:max-w-[430px] sm:rounded-2xl overflow-hidden animate-pulse ${
                useDarkControls ? 'bg-[#121927]' : 'bg-slate-200'
              }`}
            >
              <div
                className={`absolute inset-x-0 bottom-0 h-44 ${
                  useDarkControls
                    ? 'bg-gradient-to-t from-black/70 via-black/25 to-transparent'
                    : 'bg-gradient-to-t from-slate-300/80 via-slate-200/30 to-transparent'
                }`}
              />
              {/* Side action rail shimmer */}
              <div className="absolute right-3.5 bottom-24 flex flex-col items-center gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className={`w-10 h-10 rounded-full ${
                      useDarkControls ? 'bg-white/15' : 'bg-white/70'
                    }`}
                  />
                ))}
              </div>
              {/* Bottom author + caption shimmer */}
              <div className="absolute left-4 right-16 bottom-6 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-full shrink-0 ${
                      useDarkControls ? 'bg-white/20' : 'bg-white/80'
                    }`}
                  />
                  <div
                    className={`h-3.5 w-32 rounded-full ${
                      useDarkControls ? 'bg-white/20' : 'bg-white/80'
                    }`}
                  />
                </div>
                <div
                  className={`h-3 w-3/4 rounded-full ${
                    useDarkControls ? 'bg-white/15' : 'bg-white/70'
                  }`}
                />
                <div
                  className={`h-3 w-1/2 rounded-full ${
                    useDarkControls ? 'bg-white/10' : 'bg-white/60'
                  }`}
                />
              </div>
            </div>
          </div>
        ) : feedQuery.isError && reels.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3.5 p-6 text-center">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                useDarkControls ? 'bg-white/10 text-red-400' : 'bg-red-50 border border-red-200 text-red-600'
              }`}
            >
              {isOnline ? <RefreshCw className="w-7 h-7" /> : <WifiOff className="w-7 h-7" />}
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="font-display font-bold text-base">
                {isOnline ? 'Could not load Skills right now' : 'You are offline'}
              </p>
              <p className={`text-xs ${useDarkControls ? 'text-slate-300' : 'text-slate-600'}`}>
                {isOnline
                  ? extractApiError(feedQuery.error, 'Please check your connection and try again.')
                  : 'Reconnect to the internet to watch the latest sports Skills.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void feedQuery.refetch()}
              className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : reels.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                useDarkControls ? 'bg-white/10' : 'bg-orange-50 border border-orange-200'
              }`}
            >
              <Film className="w-8 h-8 text-[#EA580C]" />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <h1 className="font-display font-bold text-lg">No Skills match yet</h1>
              <p className={`text-xs ${useDarkControls ? 'text-slate-300' : 'text-slate-600'}`}>
                {feedMode === 'following'
                  ? 'Follow athletes from the For You or Verified Talent tabs to build your feed.'
                  : feedMode === 'verified'
                    ? 'No verified athlete Skills found for this filter yet.'
                    : sportFilter !== 'ALL' || skillFilter !== 'ALL'
                      ? 'Try clearing your active sport or drill filters to see more Skills.'
                      : t(
                          'reels.uploadViaPlusHint',
                          'Upload your first Skill clip and share it with athletes across MaidanLive.'
                        )}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(sportFilter !== 'ALL' || skillFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSportFilter('ALL');
                    setSkillFilter('ALL');
                  }}
                  className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold cursor-pointer ${
                    useDarkControls
                      ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                      : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  Clear Filters
                </button>
              )}
              {feedMode !== 'for-you' && (
                <button
                  type="button"
                  onClick={() => setFeedMode('for-you')}
                  className="min-h-[42px] px-4 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                >
                  Browse For You
                </button>
              )}
              {feedMode === 'for-you' && sportFilter === 'ALL' && skillFilter === 'ALL' && (
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent('maidanlive:open-reel-composer'))
                  }
                  className="min-h-[42px] px-4 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Upload Skill</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            ref={feedContainerRef}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar touch-pan-y overscroll-y-contain"
          >
            {reels.map((reel, idx) => {
              const isPostProxy = reel.id.startsWith('post-video:');
              const lifecycle: ReelLifecycleState = !isTabActive
                ? 'idle'
                : idx === activeIndex
                  ? 'active'
                  : idx === activeIndex + 1
                    ? 'preload'
                    : 'idle';
              const isOwner = Boolean(
                customerUser && String(customerUser.id) === String(reel.authorUserId)
              );
              const isFollowing = Boolean(
                followingOverrides[reel.authorUserId] ?? reel.author?.isFollowedByMe ?? isOwner
              );

              return (
                <div
                  key={reel.id}
                  data-reel-index={idx}
                  ref={(el) => {
                    if (el) itemRefs.current.set(idx, el);
                    else itemRefs.current.delete(idx);
                  }}
                  className="w-full h-full shrink-0 snap-start snap-always"
                >
                  <ReelPlayerCard
                    reel={reel}
                    lifecycle={lifecycle}
                    muted={muted}
                    dataSaverMode={lowDataMode}
                    canDelete={!isPostProxy && isOwner}
                    isFollowingAuthor={isFollowing}
                    isFullscreen={isFullscreen}
                    onToggleFullscreen={() => void handleToggleFullscreen()}
                    onToggleMute={() => setMuted((m) => !m)}
                    onLikeToggle={(r) => void handleLike(r, false)}
                    onSaveToggle={(r) => void handleSaveReel(r)}
                    onDoubleTapLike={(r) => void handleLike(r, true)}
                    onReportReel={(r) => setReportReel(r)}
                    onFeedback={(r, v) => void handleReelFeedback(r, v)}
                    feedbackValue={feedbackMap[reel.id] ?? null}
                    autoScroll={autoScroll}
                    onToggleAutoScroll={() => setAutoScroll((v) => !v)}
                    onAutoAdvance={() => {
                      if (idx + 1 < reels.length && !commentsReel && !sharePayload && !filterOpen && !reportReel && !deleteConfirmReel) {
                        scrollToIndex(idx + 1);
                      }
                    }}
                    onOpenComments={(r) => {
                      if (r.id.startsWith('post-video:')) {
                        if (postIdParam) {
                          setCommentsPostTarget({
                            postId: postIdParam,
                            authorId: r.authorUserId,
                          });
                        }
                        return;
                      }
                      setCommentsReel(r);
                    }}
                    onOpenShare={(r) => {
                      if (r.id.startsWith('post-video:')) {
                        if (postIdParam) {
                          const syntheticPost: SocialPostData = postVideoQuery.data || {
                            id: postIdParam,
                            authorUserId: r.authorUserId,
                            author: r.author
                              ? {
                                  id: r.author.id,
                                  name: r.author.name,
                                  username: r.author.username,
                                  avatarUrl: r.author.avatarUrl,
                                  city: r.author.city,
                                  favoriteSport: r.author.favoriteSport,
                                  isFollowedByMe: r.author.isFollowedByMe,
                                }
                              : null,
                            category: 'SPORTS_POST',
                            sportType: r.sportType,
                            caption: r.caption,
                            location: '',
                            mediaItems: [
                              {
                                type: 'video',
                                url: r.playbackUrl,
                                thumbnailUrl: r.thumbnailUrl,
                                durationSeconds: r.durationSeconds,
                              },
                            ],
                            targetRoute: `/updates/${postIdParam}`,
                            hashtags: [],
                            likesCount: r.likesCount,
                            commentsCount: r.commentsCount,
                            sharesCount: r.sharesCount,
                            bookmarksCount: 0,
                            likedByMe: r.likedByMe,
                            bookmarkedByMe: false,
                            createdAt: r.createdAt,
                            updatedAt: r.createdAt,
                          };
                          setSharePayload({ mode: 'post', post: syntheticPost });
                        }
                        return;
                      }
                      setSharePayload({ mode: 'reel', reel: r });
                    }}
                    onFollowAuthor={(authorId) => void handleFollowAuthor(authorId)}
                    onInviteAuthor={
                      !isOwner
                        ? (r) =>
                            setInviteTarget({
                              userId: r.authorUserId,
                              uniquePlayerId: r.author?.uniquePlayerId || null,
                              name:
                                r.author?.name ||
                                (r.author?.username ? `@${r.author.username}` : 'Athlete'),
                              avatarUrl: r.author?.avatarUrl,
                              sportHint: r.sportType,
                              city: r.author?.city,
                            })
                        : undefined
                    }
                    onDeleteReel={(r) => setDeleteConfirmReel(r)}
                    onViewed={(id) => {
                      if (id.startsWith('post-video:')) return;
                      void reelService
                        .recordView(id, isCustomer)
                        .then((res) => {
                          patchReelInCaches(id, (r) => ({ ...r, viewsCount: res.viewsCount }));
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

      <ReelCommentsDrawer
        open={Boolean(commentsReel)}
        reelId={commentsReel?.id || null}
        reelAuthorUserId={commentsReel?.authorUserId}
        onClose={() => setCommentsReel(null)}
        onCountChanged={(id, commentsCount) => {
          patchReelInCaches(id, (r) => ({ ...r, commentsCount }));
        }}
      />

      {commentsPostTarget && (
        <CommentsSheetModal
          open={Boolean(commentsPostTarget)}
          postId={commentsPostTarget.postId}
          postAuthorId={commentsPostTarget.authorId}
          onClose={() => setCommentsPostTarget(null)}
          onCommentsCountChange={(newCount) => {
            setPostVideoOverride((prev) => ({ ...prev, commentsCount: newCount }));
          }}
        />
      )}

      <ShareContentModal
        open={Boolean(sharePayload)}
        payload={sharePayload}
        onAddToHuddle={(p) => {
          if (!customerUser) {
            navigate('/login?next=/skills');
            return;
          }
          if (p.mode === 'reel') {
            setHuddleReshare({
              huddleId: `reel:${p.reel.id}`,
              mediaType: 'video',
              mediaUrl: p.reel.playbackUrl || p.reel.dataSaverUrl || '',
              thumbnailUrl: p.reel.thumbnailUrl || '',
              durationSeconds: p.reel.durationSeconds ?? null,
              sportType: p.reel.sportType || '',
              creatorUserId: p.reel.authorUserId,
              creatorName: p.reel.author?.name || 'Athlete',
              creatorUsername: p.reel.author?.username || '',
              creatorAvatarUrl: p.reel.author?.avatarUrl || '',
            });
          } else if (p.mode === 'post') {
            const firstMedia = p.post.mediaItems?.[0] || null;
            const mediaType: 'image' | 'video' | 'text' = firstMedia
              ? firstMedia.type === 'video'
                ? 'video'
                : 'image'
              : 'text';
            setHuddleReshare({
              huddleId: `post:${p.post.id}`,
              postId: p.post.id,
              mediaType,
              mediaUrl: firstMedia?.url || firstMedia?.thumbnailUrl || '',
              thumbnailUrl: firstMedia?.thumbnailUrl || firstMedia?.url || '',
              durationSeconds: firstMedia?.durationSeconds ?? null,
              textCard:
                mediaType === 'text'
                  ? { text: p.post.caption || 'Shared post', bgStyle: 'ember' }
                  : null,
              sportType: p.post.sportType || '',
              creatorUserId: p.post.authorUserId,
              creatorName: p.post.author?.name || 'Athlete',
              creatorUsername: p.post.author?.username || '',
              creatorAvatarUrl: p.post.author?.avatarUrl || '',
            });
          }
        }}
        onClose={() => setSharePayload(null)}
        onShared={(info) => {
          if (sharePayload?.mode === 'reel' && typeof info?.sharesCount === 'number') {
            patchReelInCaches(sharePayload.reel.id, (r) => ({
              ...r,
              sharesCount: info.sharesCount!,
            }));
          } else if (sharePayload?.mode === 'post' && typeof info?.sharesCount === 'number') {
            setPostVideoOverride((prev) => ({
              ...prev,
              sharesCount: info.sharesCount!,
            }));
          }
        }}
      />

      <CreateHuddleModal
        open={Boolean(huddleReshare)}
        reshareSource={huddleReshare}
        onClose={() => setHuddleReshare(null)}
        onCreated={() => {
          setHuddleReshare(null);
          void queryClient.invalidateQueries({ queryKey: ['community', 'huddles'] });
          showActionNotice('Added to your Huddle!');
        }}
      />

      {reportReel && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setReportReel(null);
          }}
          className="fixed inset-0 z-[95] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        >
          <div
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border shadow-2xl p-4 space-y-3 ${
              isDarkArena
                ? 'bg-[#0F1624] border-white/10 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm">Report Video</h2>
              <button
                type="button"
                onClick={() => setReportReel(null)}
                aria-label="Close report sheet"
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {REPORT_REASONS.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setReportReason(r.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    reportReason === r.key
                      ? 'bg-[#EA580C] border-[#EA580C] text-white'
                      : isDarkArena
                        ? 'bg-[#121927] border-white/15 text-slate-200'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Optional notes..."
              maxLength={600}
              rows={3}
              className={`w-full rounded-xl border p-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#EA580C] ${
                isDarkArena
                  ? 'bg-[#121927] border-white/15 text-white placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
              }`}
            />
            <button
              type="button"
              disabled={reportBusy}
              onClick={() => void handleSubmitReelReport()}
              className="w-full min-h-[42px] rounded-xl bg-[#EA580C] hover:bg-[#DC4E06] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
            >
              {reportBusy ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </div>
      )}

      {filterOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilterOpen(false);
          }}
          className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        >
          <div
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden ${
              isDarkArena
                ? 'bg-[#0F1624] border-white/10 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div
              className={`px-4 py-3.5 border-b flex items-center justify-between ${
                isDarkArena ? 'border-white/10' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#EA580C]" />
                <h2 className="font-display font-bold text-sm">Filter Skills</h2>
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Close filter sheet"
                className={`w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer ${
                  isDarkArena ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-bold flex items-center gap-1.5 ${isDarkArena ? 'text-slate-300' : 'text-slate-700'}`}>
                  <Activity className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>Sport</span>
                </label>
                <select
                  value={draftSportFilter}
                  onChange={(e) => {
                    setDraftSportFilter(e.target.value);
                    setDraftSkillFilter('ALL');
                  }}
                  className={`w-full min-h-[42px] px-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#EA580C] ${
                    isDarkArena
                      ? 'bg-[#121927] border-white/15 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <option value="ALL" className={selectOptionClass}>
                    {t('common.allSports', 'All Sports')}
                  </option>
                  {SPORT_OPTIONS.map((sp) => (
                    <option key={sp} value={sp} className={selectOptionClass}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={`text-xs font-bold flex items-center gap-1.5 ${isDarkArena ? 'text-slate-300' : 'text-slate-700'}`}>
                  <Target className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>Drill / Category</span>
                </label>
                <select
                  value={draftSkillFilter}
                  onChange={(e) => setDraftSkillFilter(e.target.value)}
                  className={`w-full min-h-[42px] px-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#EA580C] ${
                    isDarkArena
                      ? 'bg-[#121927] border-white/15 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <option value="ALL" className={selectOptionClass}>
                    All Drills
                  </option>
                  {draftDrillOptions.map((tag) => (
                    <option key={tag} value={tag} className={selectOptionClass}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className={`px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t flex items-center gap-2.5 ${
                isDarkArena ? 'border-white/10 bg-[#0B101B]' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setDraftSportFilter('ALL');
                  setDraftSkillFilter('ALL');
                  setSportFilter('ALL');
                  setSkillFilter('ALL');
                  setFilterOpen(false);
                }}
                className={`flex-1 min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                  isDarkArena
                    ? 'border-white/15 text-slate-200 hover:bg-white/10'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setSportFilter(draftSportFilter);
                  setSkillFilter(draftSkillFilter);
                  setFilterOpen(false);
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmReel && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingId) setDeleteConfirmReel(null);
          }}
          className="fixed inset-0 z-[96] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-reel-title"
            className={`w-full max-w-sm rounded-2xl border shadow-2xl p-5 space-y-4 ${
              isDarkArena
                ? 'bg-[#0F1624] border-white/10 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="space-y-1.5">
              <h2 id="delete-reel-title" className="font-display font-bold text-base">
                Delete Skill Video
              </h2>
              <p className={`text-xs leading-relaxed ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                Are you sure you want to permanently delete this video? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setDeleteConfirmReel(null)}
                className={`flex-1 min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-50 ${
                  isDarkArena
                    ? 'border-white/15 text-slate-200 hover:bg-white/10'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => void handleDeleteReel(deleteConfirmReel)}
                className="flex-1 min-h-[42px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {deletingId ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <InvitePlayerToTeamModal
        open={Boolean(inviteTarget)}
        player={inviteTarget}
        onClose={() => setInviteTarget(null)}
      />
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronUp,
  Film,
  Loader2,
  RefreshCw,
  Wifi,
  X,
} from 'lucide-react';
import {
  reelService,
  type ReelItem,
  type ReelsFeedPage,
} from '../../services/community/reelService.ts';
import { communityService } from '../../services/community/communityService.ts';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { ReelPlayerCard, type ReelLifecycleState } from '../../components/community/ReelPlayerCard.tsx';
import { ReelCommentsDrawer } from '../../components/community/ReelCommentsDrawer.tsx';
import { ShareContentModal, type ShareModalPayload } from '../../components/community/ShareContentModal.tsx';

export function ReelsPage() {
  const { reelId: routeReelId } = useParams<{ reelId?: string }>();
  const [searchParams] = useSearchParams();
  const videoUrlParam = searchParams.get('videoUrl') || '';
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const queryClient = useQueryClient();
  const { lowDataMode, toggleLowDataMode } = useLowDataMode();
  const { t } = useLanguage();

  const [sportFilter, setSportFilter] = useState<string>('ALL');
  const [muted, setMuted] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [followingOverrides, setFollowingOverrides] = useState<Record<string, boolean>>({});
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareModalPayload | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [cssFullscreen, setCssFullscreen] = useState(false);
  const [dataSaverNotice, setDataSaverNotice] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const dataSaverNoticeTimerRef = useRef<number | null>(null);

  const isFullscreen = nativeFullscreen || cssFullscreen;

  const filters = useMemo(
    () => ({ sportType: sportFilter === 'ALL' ? '' : sportFilter, limit: 8 }),
    [sportFilter]
  );

  const feedQueryKey = queryKeys.reelsFeed(customerScope, filters);

  const feedQuery = useInfiniteQuery({
    queryKey: feedQueryKey,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      reelService.listReels(
        {
          cursor: pageParam,
          limit: 8,
          sportType: sportFilter === 'ALL' ? undefined : sportFilter,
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
    if (!routeReelId && videoUrlParam && merged.length > 1) {
      const targetResolved = resolveApiMediaUrl(videoUrlParam);
      const matchIdx = merged.findIndex(
        (r) =>
          r.playbackUrl === videoUrlParam ||
          r.rawUrl === videoUrlParam ||
          resolveApiMediaUrl(r.playbackUrl) === targetResolved ||
          resolveApiMediaUrl(r.rawUrl) === targetResolved
      );
      if (matchIdx > 0) {
        const [matched] = merged.splice(matchIdx, 1);
        merged.unshift(matched);
      }
    }
    return merged;
  }, [feedQuery.data, deepLinkQuery.data, routeReelId, videoUrlParam]);

  // Reset to top when sport filter or deep-link ID changes
  useEffect(() => {
    setActiveIndex(0);
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTop = 0;
    }
  }, [sportFilter, routeReelId, videoUrlParam]);

  // IntersectionObserver for active Reel detection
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
        if (bestIdx >= 0 && bestRatio >= 0.55) {
          setActiveIndex(bestIdx);
        }
      },
      { root, threshold: [0.55, 0.75] }
    );

    itemRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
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

  function handleToggleDataSaver() {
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
  }

  // Keyboard navigation on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (commentsReel || sharePayload) return;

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
  }, [activeIndex, scrollToIndex, commentsReel, sharePayload, cssFullscreen]);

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

  async function handleLike(reel: ReelItem, onlyIfNotLiked = false) {
    if (!customerUser) {
      navigate(`/login?next=${encodeURIComponent(routeReelId ? `/skills/${routeReelId}` : '/skills')}`);
      return;
    }
    if (onlyIfNotLiked && reel.likedByMe) return;

    const prevLiked = reel.likedByMe;
    const prevCount = reel.likesCount;
    const nextLiked = !prevLiked;
    patchReelInCaches(reel.id, (r) => ({
      ...r,
      likedByMe: nextLiked,
      likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
    }));

    try {
      const res = await reelService.toggleLike(reel.id);
      patchReelInCaches(reel.id, (r) => ({
        ...r,
        likedByMe: res.liked,
        likesCount: res.likesCount,
      }));
    } catch {
      patchReelInCaches(reel.id, (r) => ({
        ...r,
        likedByMe: prevLiked,
        likesCount: prevCount,
      }));
    }
  }

  async function handleFollowAuthor(authorId: string) {
    if (!customerUser) {
      navigate('/login?next=/skills');
      return;
    }
    setFollowingOverrides((p) => ({ ...p, [authorId]: true }));
    try {
      await communityService.toggleFollowUser(authorId);
    } catch {
      setFollowingOverrides((p) => ({ ...p, [authorId]: false }));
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
      if (routeReelId === reel.id) {
        navigate('/skills', { replace: true });
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div
      ref={stageRef}
      className={
        cssFullscreen
          ? 'fixed inset-0 z-[95] bg-black text-white overflow-hidden'
          : 'relative w-full h-full bg-black text-white overflow-hidden'
      }
    >
      {/* Floating Top Bar */}
      <div className="absolute inset-x-0 top-0 z-40 px-3 sm:px-5 pt-3 pb-2 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <select
            aria-label="Filter skills by sport"
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="min-h-[44px] px-2.5 rounded-xl bg-black/55 backdrop-blur-xs border border-white/15 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
          >
            <option value="ALL" className="bg-slate-900 text-white">
              {t('common.allSports', 'All Sports')}
            </option>
            {SPORT_OPTIONS.map((sp) => (
              <option key={sp} value={sp} className="bg-slate-900 text-white">
                {sp}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={handleToggleDataSaver}
            aria-pressed={lowDataMode}
            aria-label="Toggle Data Saver"
            title={
              lowDataMode
                ? 'Data Saver ON (480p eco delivery)'
                : 'Standard HD delivery (tap for Data Saver 480p)'
            }
            className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 backdrop-blur-xs transition ${
              lowDataMode
                ? 'bg-emerald-600/90 border-emerald-400 text-white'
                : 'bg-black/55 hover:bg-black/75 border-white/15 text-white/90'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {lowDataMode ? 'Data Saver On' : 'Data Saver'}
            </span>
          </button>
        </div>
      </div>

      {/* Data Saver Toggle Explanation Banner */}
      {dataSaverNotice && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,26rem)] px-3.5 py-2.5 rounded-xl bg-slate-900/95 backdrop-blur-xs border border-white/20 text-xs font-medium text-white shadow-xl flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <Wifi
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                lowDataMode ? 'text-emerald-400' : 'text-orange-400'
              }`}
            />
            <span className="leading-snug">{dataSaverNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDataSaverNotice(null)}
            aria-label="Dismiss Data Saver notice"
            className="p-0.5 rounded text-white/70 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Desktop Previous / Next Skill Controls */}
      {reels.length > 1 && (
        <div className="hidden md:flex flex-col gap-2 absolute right-6 top-1/2 -translate-y-1/2 z-40">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Previous skill"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 border border-white/20 text-white flex items-center justify-center backdrop-blur-xs"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={activeIndex >= reels.length - 1}
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="Next skill"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 border border-white/20 text-white flex items-center justify-center backdrop-blur-xs"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Vertical Snap Feed */}
      {feedQuery.isLoading && reels.length === 0 ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#EA580C]" />
          <p className="text-xs text-slate-300">Loading sports Skills...</p>
        </div>
      ) : feedQuery.isError && reels.length === 0 ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm font-semibold text-white">Could not load Skills right now.</p>
          <button
            type="button"
            onClick={() => void feedQuery.refetch()}
            className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : reels.length === 0 ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center">
            <Film className="w-8 h-8 text-[#EA580C]" />
          </div>
          <div className="space-y-1.5 max-w-xs">
            <h1 className="font-display font-bold text-lg">No Skills yet</h1>
            <p className="text-xs text-slate-300">
              {t(
                'reels.uploadViaPlusHint',
                'Tap the + button in the navigation bar to upload your first Skill.'
              )}
            </p>
          </div>
        </div>
      ) : (
        <div
          ref={feedContainerRef}
          className="w-full h-full overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar"
        >
          {reels.map((reel, idx) => {
            const lifecycle: ReelLifecycleState =
              idx === activeIndex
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
                  canDelete={isOwner}
                  isFollowingAuthor={isFollowing}
                  isFullscreen={isFullscreen}
                  onToggleFullscreen={() => void handleToggleFullscreen()}
                  onToggleMute={() => setMuted((m) => !m)}
                  onLikeToggle={(r) => void handleLike(r, false)}
                  onDoubleTapLike={(r) => void handleLike(r, true)}
                  onOpenComments={(r) => setCommentsReel(r)}
                  onOpenShare={(r) => setSharePayload({ mode: 'reel', reel: r })}
                  onFollowAuthor={(authorId) => void handleFollowAuthor(authorId)}
                  onDeleteReel={(r) => void handleDeleteReel(r)}
                  onViewed={(id) => {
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

      <ReelCommentsDrawer
        open={Boolean(commentsReel)}
        reelId={commentsReel?.id || null}
        reelAuthorUserId={commentsReel?.authorUserId}
        onClose={() => setCommentsReel(null)}
        onCountChanged={(id, commentsCount) => {
          patchReelInCaches(id, (r) => ({ ...r, commentsCount }));
        }}
      />

      <ShareContentModal
        open={Boolean(sharePayload)}
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
        onShared={(info) => {
          if (sharePayload?.mode === 'reel' && typeof info?.sharesCount === 'number') {
            patchReelInCaches(sharePayload.reel.id, (r) => ({
              ...r,
              sharesCount: info.sharesCount!,
            }));
          }
        }}
      />
    </div>
  );
}

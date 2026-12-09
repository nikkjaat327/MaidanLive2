import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Film,
  Loader2,
  Plus,
  RefreshCw,
  Wifi,
} from 'lucide-react';
import {
  reelService,
  type ReelItem,
  type ReelsFeedPage,
} from '../../services/community/reelService.ts';
import { communityService } from '../../services/community/communityService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';
import { ReelPlayerCard, type ReelLifecycleState } from '../../components/community/ReelPlayerCard.tsx';
import { ReelCommentsDrawer } from '../../components/community/ReelCommentsDrawer.tsx';
import { CreateReelModal } from '../../components/community/CreateReelModal.tsx';
import { ShareContentModal, type ShareModalPayload } from '../../components/community/ShareContentModal.tsx';

export function ReelsPage() {
  const { reelId: routeReelId } = useParams<{ reelId?: string }>();
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const queryClient = useQueryClient();
  const { lowDataMode, toggleLowDataMode } = useLowDataMode();

  const [sportFilter, setSportFilter] = useState<string>('ALL');
  const [muted, setMuted] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [followingOverrides, setFollowingOverrides] = useState<Record<string, boolean>>({});
  const [uploadOpen, setUploadOpen] = useState(false);
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareModalPayload | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());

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
    return merged;
  }, [feedQuery.data, deepLinkQuery.data]);

  // Reset to top when sport filter or deep-link ID changes
  useEffect(() => {
    setActiveIndex(0);
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTop = 0;
    }
  }, [sportFilter, routeReelId]);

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

  // Keyboard navigation on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (uploadOpen || commentsReel || sharePayload) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, scrollToIndex, uploadOpen, commentsReel, sharePayload]);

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
      navigate(`/login?next=${encodeURIComponent(routeReelId ? `/reels/${routeReelId}` : '/reels')}`);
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
      navigate('/login?next=/reels');
      return;
    }
    setFollowingOverrides((p) => ({ ...p, [authorId]: true }));
    try {
      await communityService.followUser(authorId);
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
        navigate('/reels', { replace: true });
      }
    } finally {
      setDeletingId(null);
    }
  }

  const handleOpenUpload = () => {
    if (!customerUser) {
      navigate('/login?next=/reels');
      return;
    }
    setUploadOpen(true);
  };

  return (
    <div className="relative w-full h-full bg-black text-white overflow-hidden">
      {/* Floating Top Bar */}
      <div className="absolute inset-x-0 top-0 z-40 px-3 sm:px-5 pt-3 pb-2 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => navigate('/updates')}
            aria-label="Back to Updates"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-black/55 hover:bg-black/75 backdrop-blur-xs border border-white/15 flex items-center justify-center text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-black/55 backdrop-blur-xs border border-white/15">
            <Film className="w-4 h-4 text-[#EA580C]" />
            <span className="font-display font-bold text-sm">Reels</span>
          </div>
          <select
            aria-label="Filter reels by sport"
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="min-h-[40px] px-2.5 rounded-xl bg-black/55 backdrop-blur-xs border border-white/15 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
          >
            <option value="ALL" className="bg-slate-900 text-white">
              All Sports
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
            onClick={toggleLowDataMode}
            aria-pressed={lowDataMode}
            aria-label="Toggle Data Saver"
            title={
              lowDataMode
                ? 'Data Saver ON (480p eco delivery)'
                : 'Standard HD delivery (tap for Data Saver 480p)'
            }
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 backdrop-blur-xs transition ${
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

          <button
            type="button"
            onClick={handleOpenUpload}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Reel</span>
          </button>
        </div>
      </div>

      {/* Desktop Previous / Next Reel Controls */}
      {reels.length > 1 && (
        <div className="hidden md:flex flex-col gap-2 fixed right-6 top-1/2 -translate-y-1/2 z-40">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Previous reel"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 border border-white/20 text-white flex items-center justify-center backdrop-blur-xs"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={activeIndex >= reels.length - 1}
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="Next reel"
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
          <p className="text-xs text-slate-300">Loading sports Reels...</p>
        </div>
      ) : feedQuery.isError && reels.length === 0 ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm font-semibold text-white">Could not load Reels right now.</p>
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
          <div className="space-y-1 max-w-xs">
            <h1 className="font-display font-bold text-lg">No Reels yet</h1>
            <p className="text-xs text-slate-300">
              Upload the first vertical match clip, training drill, or highlight on MaidanLive.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenUpload}
            className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Reel</span>
          </button>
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

      <CreateReelModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onCreated={(created) => {
          setUploadOpen(false);
          queryClient.setQueryData<InfiniteData<ReelsFeedPage>>(feedQueryKey, (prev) => {
            if (!prev) {
              return {
                pages: [{ reels: [created], nextCursor: null, hasMore: false }],
                pageParams: [null],
              };
            }
            const [first, ...rest] = prev.pages;
            return {
              ...prev,
              pages: [
                {
                  ...(first || { nextCursor: null, hasMore: false }),
                  reels: [created, ...(first?.reels || []).filter((r) => r.id !== created.id)],
                },
                ...rest,
              ],
            };
          });
          setActiveIndex(0);
          if (feedContainerRef.current) {
            feedContainerRef.current.scrollTop = 0;
          }
        }}
      />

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

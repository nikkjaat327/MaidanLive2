import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  Loader2,
  Plus,
  Sparkles,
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
import { useHorizontalSwipe } from '../../hooks/useHorizontalSwipe.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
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

type FeedTab = 'all' | 'following' | 'tournaments' | 'academies' | 'teams' | 'saved';

export function UpdatesPage() {
  const { customerUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isLoggedIn = Boolean(customerUser);

  const [tab, setTab] = useState<FeedTab>('all');
  const [sportFilter, setSportFilter] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');

  const [huddleGroups, setHuddleGroups] = useState<HuddleGroup[]>([]);
  const [loadingHuddles, setLoadingHuddles] = useState(true);
  const [createHuddleOpen, setCreateHuddleOpen] = useState(false);
  const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);
  const [viewerItemId, setViewerItemId] = useState<string | null>(null);
  const viewerOpenRef = useRef(false);
  const pendingHuddleRefreshRef = useRef(false);
  viewerOpenRef.current = viewerGroupIdx !== null;

  const [posts, setPosts] = useState<SocialPostData[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SocialPostData | null>(null);
  const [commentsPost, setCommentsPost] = useState<SocialPostData | null>(null);
  const [sharingPost, setSharingPost] = useState<SocialPostData | null>(null);
  const [standaloneHuddleGroup, setStandaloneHuddleGroup] = useState<HuddleGroup | null>(null);
  const [deletingPost, setDeletingPost] = useState<SocialPostData | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  }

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

  const loadHuddles = useCallback(async () => {
    setLoadingHuddles(true);
    try {
      const res = await communityService.listHuddles(isLoggedIn);
      setHuddleGroups(res.groups || []);
    } catch {
      setHuddleGroups([]);
    } finally {
      setLoadingHuddles(false);
    }
  }, [isLoggedIn]);

  const loadPosts = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoadingPosts(true);
      setError(null);

      try {
        let category: string | undefined;
        if (tab === 'tournaments') category = 'TOURNAMENT_ANNOUNCEMENT';
        else if (tab === 'academies') category = 'ACADEMY_ANNOUNCEMENT';
        else if (tab === 'teams') category = 'TEAM_UPDATE';

        const res = await communityService.listPosts(
          {
            category,
            sportType: sportFilter || undefined,
            followingOnly: tab === 'following',
            savedOnly: tab === 'saved',
            sort,
            page: targetPage,
            limit: 15,
          },
          isLoggedIn
        );
        setPosts((prev) => (append ? [...prev, ...res.posts] : res.posts));
        setPage(res.page);
        setHasMore(res.hasMore);
      } catch (err) {
        setError(extractApiError(err, 'Unable to load community updates.'));
      } finally {
        setLoadingPosts(false);
        setLoadingMore(false);
      }
    },
    [tab, sportFilter, sort, isLoggedIn]
  );

  useEffect(() => {
    loadHuddles();
  }, [loadHuddles]);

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

  useEffect(() => {
    loadPosts(1, false);
  }, [loadPosts]);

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

      setPosts((prev) => {
        const existsIdx = prev.findIndex((p) => p.id === incoming.id);
        if (existsIdx >= 0) {
          const next = [...prev];
          next[existsIdx] = {
            ...next[existsIdx],
            ...incoming,
            approvalStatus: 'APPROVED',
          };
          return next;
        }
        if (tab === 'following') {
          loadPosts(1, false);
          return prev;
        }
        return [incoming, ...prev];
      });
    };

    const onPostLiked = (payload: { postId?: string; likesCount?: number }) => {
      if (!payload?.postId || typeof payload.likesCount !== 'number') return;
      setPosts((prev) =>
        prev.map((p) => (p.id === payload.postId ? { ...p, likesCount: payload.likesCount! } : p))
      );
    };

    const onPostCommented = (payload: { postId?: string; commentsCount?: number }) => {
      if (!payload?.postId || typeof payload.commentsCount !== 'number') return;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === payload.postId ? { ...p, commentsCount: payload.commentsCount! } : p
        )
      );
    };

    const onPostShared = (payload: { postId?: string; sharesCount?: number }) => {
      if (!payload?.postId || typeof payload.sharesCount !== 'number') return;
      setPosts((prev) =>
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
        setPosts((prev) =>
          prev.map((p) =>
            p.authorUserId === targetId && p.author
              ? { ...p, author: { ...p.author, isFollowedByMe: isFollowing } }
              : p
          )
        );
        if (!viewerOpenRef.current) {
          loadHuddles();
        } else {
          pendingHuddleRefreshRef.current = true;
        }
      }
    };

    const onPostDeleted = (payload: { postId?: string }) => {
      if (!payload?.postId) return;
      setPosts((prev) => prev.filter((p) => p.id !== payload.postId));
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
  }, [customerUser, sportFilter, tab, loadHuddles, loadPosts]);

  async function handleFollowAuthor(authorUserId: string) {
    if (!customerUser) {
      showToast('Please sign in to follow users.');
      return;
    }
    try {
      const res = await communityService.toggleFollowUser(authorUserId);
      const isNowFollowing = res.followStatus === 'ACCEPTED';
      setPosts((prev) =>
        prev.map((p) =>
          p.authorUserId === authorUserId && p.author
            ? { ...p, author: { ...p.author, isFollowedByMe: isNowFollowing } }
            : p
        )
      );
      loadHuddles();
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
    setPosts((prev) =>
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
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p
        )
      );
    } catch {
      loadPosts(1, false);
    }
  }

  async function handleToggleBookmark(postId: string) {
    if (!customerUser) {
      showToast('Please sign in to save updates.');
      return;
    }
    setPosts((prev) =>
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
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, bookmarkedByMe: res.bookmarked, bookmarksCount: res.bookmarksCount }
            : p
        )
      );
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.');
    } catch {
      loadPosts(1, false);
    }
  }

  function handleShare(post: SocialPostData) {
    setSharingPost(post);
  }

  async function confirmDeletePost() {
    if (!deletingPost || deletingBusy) return;
    setDeletingBusy(true);
    try {
      await communityService.deletePost(deletingPost.id);
      setPosts((prev) => prev.filter((p) => p.id !== deletingPost.id));
      setDeletingPost(null);
      showToast('Post deleted.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete post.'));
    } finally {
      setDeletingBusy(false);
    }
  }

  function handleHuddleCreated(_created: HuddleItem) {
    loadHuddles();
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

  const visibleTabs = tabs.filter((item) => !item.authOnly || isLoggedIn);
  const feedSwipeHandlers = useHorizontalSwipe({
    enabled:
      viewerGroupIdx === null &&
      !createHuddleOpen &&
      !createPostOpen &&
      !commentsPost &&
      !sharingPost,
    onSwipeLeft: () => {
      const idx = visibleTabs.findIndex((t) => t.id === tab);
      if (idx >= 0 && idx + 1 < visibleTabs.length) {
        setTab(visibleTabs[idx + 1].id);
      } else if (customerUser) {
        navigate('/messages');
      } else {
        navigate('/search');
      }
    },
    onSwipeRight: () => {
      const idx = visibleTabs.findIndex((t) => t.id === tab);
      if (idx > 0) {
        setTab(visibleTabs[idx - 1].id);
      } else {
        navigate('/');
      }
    },
  });

  return (
    <div
      onTouchStart={feedSwipeHandlers.onTouchStart}
      onTouchEnd={feedSwipeHandlers.onTouchEnd}
      className="max-w-3xl mx-auto px-3 sm:px-4 py-3 sm:py-5 space-y-3.5"
    >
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

      {/* Feed Error */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadPosts(1, false)}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Posts Feed */}
      {loadingPosts ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200" />
                <div className="space-y-1.5 flex-1">
                  <div className="w-32 h-3 bg-slate-200 rounded" />
                  <div className="w-24 h-2.5 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="w-full h-56 rounded-xl bg-slate-100" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="font-display font-bold text-slate-900 text-base">
            {tab === 'following'
              ? 'No updates from people you follow yet'
              : tab === 'saved'
                ? 'No saved updates yet'
                : 'No sports updates yet'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {tab === 'following'
              ? 'Follow players, teams, academies, and organizers to see their latest posts here.'
              : 'Be the first to share match highlights, team achievements, or tournament announcements.'}
          </p>
          {customerUser && (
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
          )}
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
              onFollowAuthor={handleFollowAuthor}
              onEdit={(p) => {
                setEditingPost(p);
                setCreatePostOpen(true);
              }}
              onDelete={(p) => setDeletingPost(p)}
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
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadPosts(page + 1, true)}
                className="min-h-[42px] px-5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
              >
                {loadingMore && <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />}
                <span>Load More Updates</span>
              </button>
            </div>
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
            setPosts((prev) => prev.map((p) => (p.id === savedPost.id ? savedPost : p)));
            showToast('Update saved.');
          } else {
            setPosts((prev) =>
              prev.some((p) => p.id === savedPost.id) ? prev : [savedPost, ...prev]
            );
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
          setPosts((prev) =>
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
            loadHuddles();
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
            setPosts((prev) =>
              prev.map((p) => (p.id === sharingPost.id ? { ...p, sharesCount: info.sharesCount! } : p))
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

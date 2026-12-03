import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Flame,
  Loader2,
  MessageCircle,
  Plus,
  Search,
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
import { extractApiError } from '../../services/api/httpClient.ts';
import { HuddleStrip } from '../../components/community/HuddleStrip.tsx';
import { CreateHuddleModal } from '../../components/community/CreateHuddleModal.tsx';
import { HuddleViewerModal } from '../../components/community/HuddleViewerModal.tsx';
import { PostCard } from '../../components/community/PostCard.tsx';
import { CreatePostModal } from '../../components/community/CreatePostModal.tsx';
import { CommentsSheetModal } from '../../components/community/CommentsSheetModal.tsx';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';

type FeedTab = 'all' | 'following' | 'tournaments' | 'academies' | 'teams' | 'saved';

export function UpdatesPage() {
  const { customerUser } = useAuth();
  const isLoggedIn = Boolean(customerUser);

  const [tab, setTab] = useState<FeedTab>('all');
  const [sportFilter, setSportFilter] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');

  const [huddleGroups, setHuddleGroups] = useState<HuddleGroup[]>([]);
  const [loadingHuddles, setLoadingHuddles] = useState(true);
  const [createHuddleOpen, setCreateHuddleOpen] = useState(false);
  const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);

  const [posts, setPosts] = useState<SocialPostData[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SocialPostData | null>(null);
  const [commentsPost, setCommentsPost] = useState<SocialPostData | null>(null);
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

  useEffect(() => {
    loadPosts(1, false);
  }, [loadPosts]);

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

  async function handleShare(post: SocialPostData) {
    const shareUrl = `${window.location.origin}/updates/${encodeURIComponent(post.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.author?.name ? `${post.author.name} on MaidanLive` : 'MaidanLive Update',
          text: post.caption?.slice(0, 140) || 'Check out this sports update on MaidanLive',
          url: shareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Post link copied to clipboard.');
      }
      const res = await communityService.recordShare(post.id);
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, sharesCount: res.sharesCount } : p))
      );
    } catch {
      // User cancelled native share
    }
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
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 truncate">
              Sports Updates
            </h1>
            <p className="text-xs text-slate-500 truncate">
              Match clips, team news, tournament posters &amp; 24h Huddles
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/search"
            aria-label="Search athletes and teams"
            className="min-h-[40px] min-w-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 text-xs font-semibold"
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Discover</span>
          </Link>
          {customerUser && (
            <Link
              to="/messages"
              aria-label="Direct messages"
              className="min-h-[40px] min-w-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4 text-[#EA580C]" />
              <span className="hidden sm:inline">Messages</span>
            </Link>
          )}
          {customerUser ? (
            <button
              type="button"
              onClick={() => {
                setEditingPost(null);
                setCreatePostOpen(true);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EA580C] text-white text-xs sm:text-sm font-bold hover:bg-orange-700 inline-flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Post Update</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-bold hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <span>Sign in to Post</span>
            </Link>
          )}
        </div>
      </div>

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
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
            setPosts((prev) => [savedPost, ...prev]);
            showToast('Update published!');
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
        groups={huddleGroups}
        initialGroupIndex={viewerGroupIdx ?? 0}
        open={viewerGroupIdx !== null}
        onClose={() => setViewerGroupIdx(null)}
        onHuddleViewed={handleHuddleViewed}
        onHuddleDeleted={handleHuddleDeleted}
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

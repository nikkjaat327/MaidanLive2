import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Loader2, X } from 'lucide-react';
import {
  communityService,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';
import { isInteractionActive } from '../../utils/interactionQueue.ts';
import { PostCard } from './PostCard.tsx';
import { CommentsSheetModal } from './CommentsSheetModal.tsx';
import { ShareContentModal } from './ShareContentModal.tsx';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from './ReportContentModal.tsx';
import { useUndoToast } from '../../context/UndoToastContext.tsx';

interface PostViewerModalProps {
  open: boolean;
  postId: string | null;
  manageOverlayAttr?: boolean;
  onEditPost?: (post: SocialPostData) => void;
  onDeletePost?: (post: SocialPostData) => void;
  onClose: () => void;
}

export function PostViewerModal({
  open,
  postId,
  manageOverlayAttr = true,
  onEditPost,
  onDeletePost,
  onClose,
}: PostViewerModalProps) {
  const { customerUser } = useAuth();
  const { showUndoToast } = useUndoToast();
  const [post, setPost] = useState<SocialPostData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 2400);
  }

  useEffect(() => {
    if (!open || !postId) {
      setPost(null);
      setError(null);
      setCommentsOpen(false);
      setShareOpen(false);
      setReportTarget(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    communityService
      .getPost(postId, Boolean(customerUser))
      .then((data) => {
        if (!cancelled) setPost(data);
      })
      .catch((err) => {
        if (!cancelled) setError(extractApiError(err, 'This post is unavailable or was deleted.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, postId, customerUser?.id]);

  useEffect(() => {
    if (!open || !postId) return;
    const releaseCommunity = retainCommunityRoom();
    const socket = getSocketClient();

    const lastVersions = new Map<string, number>();
    const acceptEventVersion = (key: string, version?: number): boolean => {
      if (typeof version !== 'number' || !Number.isFinite(version)) return true;
      const prev = lastVersions.get(key) ?? 0;
      if (version < prev) return false;
      lastVersions.set(key, version);
      return true;
    };
    const onPostLiked = (payload: { postId?: string; likesCount?: number; version?: number }) => {
      if (
        payload?.postId === postId &&
        typeof payload.likesCount === 'number' &&
        !isInteractionActive(`post-like:${postId}`) &&
        acceptEventVersion(`liked:${postId}`, payload.version)
      ) {
        setPost((curr) => (curr ? { ...curr, likesCount: payload.likesCount! } : curr));
      }
    };
    const onPostCommented = (payload: {
      postId?: string;
      commentsCount?: number;
      version?: number;
    }) => {
      if (
        payload?.postId === postId &&
        typeof payload.commentsCount === 'number' &&
        acceptEventVersion(`commented:${postId}`, payload.version)
      ) {
        setPost((curr) => (curr ? { ...curr, commentsCount: payload.commentsCount! } : curr));
      }
    };
    const onPostShared = (payload: { postId?: string; sharesCount?: number }) => {
      if (payload?.postId === postId && typeof payload.sharesCount === 'number') {
        setPost((curr) => (curr ? { ...curr, sharesCount: payload.sharesCount! } : curr));
      }
    };
    const onPostDeleted = (payload: { postId?: string }) => {
      if (payload?.postId === postId) {
        setError('This post was deleted.');
        setPost(null);
      }
    };
    const onFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: string;
      following?: boolean;
    }) => {
      if (!customerUser) return;
      const targetId = payload?.targetUserId || payload?.followingUserId;
      if (!targetId || payload.followerUserId !== customerUser.id) return;
      const isFollowing =
        payload.followStatus ? payload.followStatus === 'ACCEPTED' : Boolean(payload.following);
      setPost((curr) =>
        curr && curr.authorUserId === targetId && curr.author
          ? { ...curr, author: { ...curr.author, isFollowedByMe: isFollowing } }
          : curr
      );
    };

    socket.on('community:post:liked', onPostLiked);
    socket.on('community:post:commented', onPostCommented);
    socket.on('community:post:shared', onPostShared);
    socket.on('community:post:deleted', onPostDeleted);
    socket.on('community:follow-changed', onFollowChanged);
    return () => {
      releaseCommunity();
      socket.off('community:post:liked', onPostLiked);
      socket.off('community:post:commented', onPostCommented);
      socket.off('community:post:shared', onPostShared);
      socket.off('community:post:deleted', onPostDeleted);
      socket.off('community:follow-changed', onFollowChanged);
    };
  }, [open, postId, customerUser?.id]);

  useEffect(() => {
    if (!open || !manageOverlayAttr) return;
    document.documentElement.dataset.modalOverlayOpen = 'true';
    const onCloseOverlay = () => {
      if (reportTarget) setReportTarget(null);
      else if (shareOpen) setShareOpen(false);
      else if (commentsOpen) setCommentsOpen(false);
      else onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseOverlay();
      }
    };
    window.addEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      delete document.documentElement.dataset.modalOverlayOpen;
      window.removeEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, manageOverlayAttr, reportTarget, shareOpen, commentsOpen, onClose]);

  if (!open || !postId) return null;

  async function handleToggleLike(id: string) {
    if (!customerUser || !post) {
      showToast('Please sign in to like posts.');
      return;
    }
    setPost((p) =>
      p
        ? {
            ...p,
            likedByMe: !p.likedByMe,
            likesCount: Math.max(0, p.likesCount + (p.likedByMe ? -1 : 1)),
          }
        : p
    );
    const res = await communityService.toggleLike(id).catch(() => null);
    if (res) {
      setPost((p) => (p ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p));
    }
  }

  async function handleToggleBookmark(id: string) {
    if (!customerUser || !post) {
      showToast('Please sign in to save posts.');
      return;
    }
    const res = await communityService.toggleBookmark(id).catch(() => null);
    if (res) {
      setPost((p) =>
        p ? { ...p, bookmarkedByMe: res.bookmarked, bookmarksCount: res.bookmarksCount } : p
      );
      if (res.bookmarked) {
        showToast('Saved to bookmarks.');
      } else {
        showUndoToast({
          message: 'Removed from bookmarks.',
          onUndo: async () => {
            await handleToggleBookmark(id);
          },
        });
      }
    }
  }

  async function handleFollowAuthor(authorUserId: string) {
    if (!customerUser || !post) {
      showToast('Please sign in to follow users.');
      return;
    }
    try {
      const res = await communityService.toggleFollowUser(authorUserId);
      const isNowFollowing = res.followStatus === 'ACCEPTED';
      setPost((curr) =>
        curr && curr.author
          ? { ...curr, author: { ...curr.author, isFollowedByMe: isNowFollowing } }
          : curr
      );
      showToast(isNowFollowing ? 'Following athlete.' : 'Unfollowed.');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update follow status.'));
    }
  }

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Post viewer"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[72] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl max-h-[92dvh] bg-slate-50 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Top Modal Header */}
          <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-slate-900 truncate">
                {post?.author?.name ? `${post.author.name}'s Post` : 'Shared Post'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/updates/${encodeURIComponent(postId)}`}
                onClick={onClose}
                className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
              >
                <span>Full Page</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close post viewer"
                className="min-h-[34px] min-w-[34px] rounded-xl inline-flex items-center justify-center text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 sm:p-4">
            {loading ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#EA580C]" />
              </div>
            ) : error || !post ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-slate-800">
                  {error || 'Post is no longer available.'}
                </p>
                <p className="text-xs text-slate-500">
                  It may have been deleted or made private by the author.
                </p>
              </div>
            ) : (
              <PostCard
                post={post}
                onToggleLike={handleToggleLike}
                onToggleBookmark={handleToggleBookmark}
                onOpenComments={() => setCommentsOpen(true)}
                onShare={() => setShareOpen(true)}
                onFollowAuthor={handleFollowAuthor}
                onEdit={
                  onEditPost
                    ? (p) => {
                        onClose();
                        onEditPost(p);
                      }
                    : undefined
                }
                onDelete={
                  onDeletePost
                    ? (p) => {
                        onClose();
                        onDeletePost(p);
                      }
                    : undefined
                }
                onReport={(p) =>
                  setReportTarget({
                    targetType: 'post',
                    targetId: p.id,
                    label: 'Update',
                  })
                }
              />
            )}
          </div>
        </div>
      </div>

      {post && (
        <>
          <CommentsSheetModal
            open={commentsOpen}
            postId={post.id}
            postAuthorId={post.authorUserId}
            onClose={() => setCommentsOpen(false)}
            onCommentsCountChange={(count) =>
              setPost((curr) => (curr ? { ...curr, commentsCount: count } : curr))
            }
          />
          <ShareContentModal
            open={shareOpen}
            payload={{ mode: 'post', post }}
            manageOverlayAttr={false}
            zIndexClass="z-[85]"
            onClose={() => setShareOpen(false)}
            onShared={(info) => {
              if (typeof info?.sharesCount === 'number') {
                setPost((curr) => (curr ? { ...curr, sharesCount: info.sharesCount! } : curr));
              }
              if (info?.kind === 'chat') showToast('Post sent to chat.');
            }}
          />
        </>
      )}

      <ReportContentModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitted={(msg) => showToast(msg)}
      />

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[95] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}

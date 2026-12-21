import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import {
  communityService,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';
import { PostCard } from '../../components/community/PostCard.tsx';
import { CreatePostModal } from '../../components/community/CreatePostModal.tsx';
import { CommentsSheetModal } from '../../components/community/CommentsSheetModal.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { usePostDetailQuery } from '../../hooks/queries/useCommunityQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useUndoToast } from '../../context/UndoToastContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function PostDetailPage() {
  const { postId = '' } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const { t } = useLanguage();

  const postQuery = usePostDetailQuery(postId);
  const post = postQuery.data ?? null;
  const loading = postQuery.isLoading && !post;
  const [deletedError, setDeletedError] = useState<string | null>(null);
  const error =
    deletedError ||
    (postQuery.isError
      ? extractApiError(postQuery.error, 'Post not found or unavailable.')
      : null);

  const setPost = (
    updater:
      | SocialPostData
      | null
      | ((curr: SocialPostData | null) => SocialPostData | null)
  ) => {
    queryClient.setQueryData<SocialPostData | null>(
      queryKeys.postDetail(postId, customerScope),
      (curr) => {
        const nextVal =
          typeof updater === 'function' ? updater(curr ?? null) : updater;
        return nextVal ?? undefined;
      }
    );
  };

  useScrollRestoration(`post-detail-${postId}`, { ready: !loading });

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [sharingPost, setSharingPost] = useState<SocialPostData | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((c) => (c === msg ? null : c)), 2500);
  }

  useEffect(() => {
    setDeletedError(null);
  }, [postId]);

  useEffect(() => {
    if (!postId) return;
    const releaseCommunity = retainCommunityRoom();
    const socket = getSocketClient();
    const postKey = queryKeys.postDetail(postId, customerScope);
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
      queryClient.setQueryData<SocialPostData>(postKey, (curr) =>
        curr && curr.authorUserId === targetId && curr.author
          ? { ...curr, author: { ...curr.author, isFollowedByMe: isFollowing } }
          : curr
      );
    };
    const onPostLiked = (payload: { postId?: string; likesCount?: number }) => {
      if (payload?.postId === postId && typeof payload.likesCount === 'number') {
        queryClient.setQueryData<SocialPostData>(postKey, (curr) =>
          curr ? { ...curr, likesCount: payload.likesCount! } : curr
        );
      }
    };
    const onPostCommented = (payload: { postId?: string; commentsCount?: number }) => {
      if (payload?.postId === postId && typeof payload.commentsCount === 'number') {
        queryClient.setQueryData<SocialPostData>(postKey, (curr) =>
          curr ? { ...curr, commentsCount: payload.commentsCount! } : curr
        );
      }
    };
    const onPostShared = (payload: { postId?: string; sharesCount?: number }) => {
      if (payload?.postId === postId && typeof payload.sharesCount === 'number') {
        queryClient.setQueryData<SocialPostData>(postKey, (curr) =>
          curr ? { ...curr, sharesCount: payload.sharesCount! } : curr
        );
      }
    };
    const onPostDeleted = (payload: { postId?: string }) => {
      if (payload?.postId === postId) {
        setDeletedError('This update was deleted.');
        queryClient.removeQueries({ queryKey: postKey, exact: true });
      }
    };
    socket.on('community:follow-changed', onFollowChanged);
    socket.on('community:post:liked', onPostLiked);
    socket.on('community:post:commented', onPostCommented);
    socket.on('community:post:shared', onPostShared);
    socket.on('community:post:deleted', onPostDeleted);
    return () => {
      releaseCommunity();
      socket.off('community:follow-changed', onFollowChanged);
      socket.off('community:post:liked', onPostLiked);
      socket.off('community:post:commented', onPostCommented);
      socket.off('community:post:shared', onPostShared);
      socket.off('community:post:deleted', onPostDeleted);
    };
  }, [postId, customerUser?.id, customerScope, queryClient]);

  async function handleToggleLike(id: string) {
    if (!customerUser || !post) {
      showToast('Please sign in to like updates.');
      return;
    }
    const res = await communityService.toggleLike(id).catch(() => null);
    if (res) {
      setPost((p) => (p ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p));
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
    }
  }

  async function handleToggleBookmark(id: string) {
    if (!customerUser || !post) {
      showToast('Please sign in to save updates.');
      return;
    }
    const res = await communityService.toggleBookmark(id).catch(() => null);
    if (res) {
      setPost((p) =>
        p ? { ...p, bookmarkedByMe: res.bookmarked, bookmarksCount: res.bookmarksCount } : p
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
      void queryClient.invalidateQueries({ queryKey: ['savedHub'] });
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

  function handleShare(p: SocialPostData) {
    setSharingPost(p);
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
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

  async function handleDelete(p: SocialPostData) {
    try {
      await communityService.deletePost(p.id);
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
      navigate('/updates', { replace: true });
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete post.'));
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4">
      <div className="flex items-center justify-between">
        <Link
          to="/updates"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('post.backToUpdates', 'Back to Updates')}</span>
        </Link>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#EA580C]" />
        </div>
      ) : error || !post ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">{error || 'Update not found.'}</p>
          <Link
            to="/updates"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold"
          >
            Go to Updates Feed
          </Link>
        </div>
      ) : (
        <>
          <PostCard
            post={post}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onOpenComments={() => setCommentsOpen(true)}
            onShare={handleShare}
            onFollowAuthor={handleFollowAuthor}
            onEdit={() => setEditOpen(true)}
            onDelete={handleDelete}
            onReport={(p) =>
              setReportTarget({
                targetType: 'post',
                targetId: p.id,
                label: 'Update',
              })
            }
          />

          <CreatePostModal
            open={editOpen}
            editingPost={post}
            onClose={() => setEditOpen(false)}
            onSaved={(saved) => setPost(saved)}
          />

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
            open={Boolean(sharingPost)}
            payload={sharingPost ? { mode: 'post', post: sharingPost } : null}
            onClose={() => setSharingPost(null)}
            onShared={(info) => {
              if (typeof info?.sharesCount === 'number') {
                setPost((curr) => (curr ? { ...curr, sharesCount: info.sharesCount! } : curr));
              }
            }}
          />

          <ReportContentModal
            target={reportTarget}
            onClose={() => setReportTarget(null)}
            onSubmitted={(msg) => showToast(msg)}
          />
        </>
      )}

      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, Loader2, RefreshCw } from 'lucide-react';
import {
  communityService,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';
import { enqueueLatestAction, isInteractionActive } from '../../utils/interactionQueue.ts';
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
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';

export function PostDetailPage() {
  const { postId = '' } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const { t, language } = useLanguage();
  const isHi = language === 'hi';
  const { isDarkArena } = useCustomerTheme();

  const postQuery = usePostDetailQuery(postId);
  const post = postQuery.data ?? null;
  const loading = postQuery.isLoading && !post;
  const [deletedError, setDeletedError] = useState<string | null>(null);
  const error =
    deletedError ||
    (postQuery.isError
      ? extractApiError(
          postQuery.error,
          isHi ? 'पोस्ट नहीं मिली या उपलब्ध नहीं है।' : 'Post not found or unavailable.'
        )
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
        queryClient.setQueryData<SocialPostData>(postKey, (curr) =>
          curr ? { ...curr, likesCount: payload.likesCount! } : curr
        );
      }
    };
    const onPostBookmarked = (payload: {
      postId?: string;
      bookmarksCount?: number;
      version?: number;
    }) => {
      if (
        payload?.postId === postId &&
        typeof payload.bookmarksCount === 'number' &&
        !isInteractionActive(`post-bookmark:${postId}`) &&
        acceptEventVersion(`bookmarked:${postId}`, payload.version)
      ) {
        queryClient.setQueryData<SocialPostData>(postKey, (curr) =>
          curr ? { ...curr, bookmarksCount: payload.bookmarksCount! } : curr
        );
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
        setDeletedError(isHi ? 'यह अपडेट हटा दिया गया है।' : 'This update was deleted.');
        queryClient.removeQueries({ queryKey: postKey, exact: true });
      }
    };
    socket.on('community:follow-changed', onFollowChanged);
    socket.on('community:post:liked', onPostLiked);
    socket.on('community:post:bookmarked', onPostBookmarked);
    socket.on('community:post:commented', onPostCommented);
    socket.on('community:post:shared', onPostShared);
    socket.on('community:post:deleted', onPostDeleted);
    return () => {
      releaseCommunity();
      socket.off('community:follow-changed', onFollowChanged);
      socket.off('community:post:liked', onPostLiked);
      socket.off('community:post:bookmarked', onPostBookmarked);
      socket.off('community:post:commented', onPostCommented);
      socket.off('community:post:shared', onPostShared);
      socket.off('community:post:deleted', onPostDeleted);
    };
  }, [postId, customerUser?.id, customerScope, queryClient]);

  function handleToggleLike(id: string) {
    if (!customerUser || !post) {
      showToast(isHi ? 'अपडेट पसंद करने के लिए साइन इन करें।' : 'Please sign in to like updates.');
      return;
    }
    const prevLiked = Boolean(post.likedByMe);
    const prevCount = Number(post.likesCount || 0);
    const nextLiked = !prevLiked;
    setPost((p) =>
      p
        ? { ...p, likedByMe: nextLiked, likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)) }
        : p
    );
    enqueueLatestAction(
      `post-like:${id}`,
      () => communityService.setLike(id, nextLiked),
      {
        onSuccess: (res) => {
          setPost((p) => (p ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p));
        },
        onError: (err) => {
          setPost((p) => (p ? { ...p, likedByMe: prevLiked, likesCount: prevCount } : p));
          showToast(extractApiError(err, isHi ? 'लाइक अपडेट नहीं हो सका।' : 'Could not update like.'));
        },
      }
    );
  }

  function handleToggleBookmark(id: string) {
    if (!customerUser || !post) {
      showToast(isHi ? 'अपडेट सेव करने के लिए साइन इन करें।' : 'Please sign in to save updates.');
      return;
    }
    const prevSaved = Boolean(post.bookmarkedByMe);
    const prevCount = Number(post.bookmarksCount || 0);
    const nextSaved = !prevSaved;
    setPost((p) =>
      p
        ? {
            ...p,
            bookmarkedByMe: nextSaved,
            bookmarksCount: Math.max(0, prevCount + (nextSaved ? 1 : -1)),
          }
        : p
    );
    enqueueLatestAction(
      `post-bookmark:${id}`,
      () => communityService.setBookmark(id, nextSaved),
      {
        onSuccess: (res) => {
          setPost((p) =>
            p ? { ...p, bookmarkedByMe: res.bookmarked, bookmarksCount: res.bookmarksCount } : p
          );
          void queryClient.invalidateQueries({ queryKey: ['savedHub'] });
          if (res.bookmarked) {
            showToast(isHi ? 'बुकमार्क में सेव हो गया।' : 'Saved to bookmarks.');
          } else {
            showUndoToast({
              message: isHi ? 'बुकमार्क से हटा दिया गया।' : 'Removed from bookmarks.',
              onUndo: () => {
                handleToggleBookmark(id);
              },
            });
          }
        },
        onError: (err) => {
          setPost((p) =>
            p ? { ...p, bookmarkedByMe: prevSaved, bookmarksCount: prevCount } : p
          );
          showToast(extractApiError(err, isHi ? 'बुकमार्क अपडेट नहीं हो सका।' : 'Could not update bookmark.'));
        },
      }
    );
  }

  function handleShare(p: SocialPostData) {
    setSharingPost(p);
  }

  async function handleFollowAuthor(authorUserId: string) {
    if (!customerUser || !post) {
      showToast(isHi ? 'खिलाड़ी को फ़ॉलो करने के लिए साइन इन करें।' : 'Please sign in to follow users.');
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
          ? isHi
            ? 'खिलाड़ी को फ़ॉलो कर लिया।'
            : 'Following athlete.'
          : res.followStatus === 'PENDING'
            ? isHi
              ? 'फ़ॉलो अनुरोध भेजा गया।'
              : 'Follow request sent.'
            : isHi
              ? 'अनफ़ॉलो कर दिया गया।'
              : 'Unfollowed.'
      );
    } catch (err) {
      showToast(
        extractApiError(
          err,
          isHi ? 'फ़ॉलो स्थिति अपडेट नहीं हो सकी।' : 'Unable to update follow status.'
        )
      );
    }
  }

  async function handleDelete(p: SocialPostData) {
    try {
      await communityService.deletePost(p.id);
      void queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
      navigate('/updates', { replace: true });
    } catch (err) {
      showToast(
        extractApiError(err, isHi ? 'पोस्ट हटाई नहीं जा सकी।' : 'Unable to delete post.')
      );
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-0 sm:px-4 py-2.5 sm:py-5 space-y-2.5 sm:space-y-3">
      {loading ? (
        <div
          className={`mx-3 sm:mx-0 border rounded-2xl p-10 flex justify-center ${
            isDarkArena ? 'bg-[#121927] border-white/10' : 'bg-white border-slate-200'
          }`}
        >
          <Loader2 className="w-6 h-6 animate-spin text-[#F97316]" />
        </div>
      ) : error || !post ? (
        <div
          className={`mx-3 sm:mx-0 border rounded-2xl p-6 sm:p-8 text-center space-y-3.5 ${
            isDarkArena
              ? 'bg-[#121927] border-white/10 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <AlertTriangle className="w-9 h-9 text-[#F97316] mx-auto" />
          <p className={`text-sm font-semibold ${isDarkArena ? 'text-slate-200' : 'text-slate-800'}`}>
            {error || (isHi ? 'अपडेट नहीं मिला।' : 'Update not found.')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {!deletedError && (
              <button
                type="button"
                onClick={() => void postQuery.refetch()}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  isDarkArena
                    ? 'border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]'
                    : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isHi ? 'पुनः प्रयास करें' : 'Retry'}</span>
              </button>
            )}
            <Link
              to="/updates"
              className="min-h-[38px] inline-flex items-center px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold"
            >
              {isHi ? 'अपडेट फ़ीड पर जाएं' : 'Go to Updates Feed'}
            </Link>
          </div>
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
                label: isHi ? 'अपडेट' : 'Update',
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
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-white text-xs font-semibold shadow-xl flex items-center gap-2 border ${
            isDarkArena ? 'bg-[#172133] border-white/15' : 'bg-slate-900 border-transparent'
          }`}
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

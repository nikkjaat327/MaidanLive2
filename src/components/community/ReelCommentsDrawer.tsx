import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ClipboardCheck,
  CornerDownRight,
  Flag,
  Heart,
  Loader2,
  MessageCircle,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { reelService, type ReelCommentItem } from '../../services/community/reelService.ts';
import { communityService, type FollowUserItem } from '../../services/community/communityService.ts';
import { COACH_FEEDBACK_FOCUS_OPTIONS } from '../../constants/skillsDrills.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { enqueueLatestAction } from '../../utils/interactionQueue.ts';
import { AppImage } from '../common/AppImage.tsx';

const COMMENT_REPORT_REASONS: Array<{ key: string; label: string }> = [
  { key: 'SPAM', label: 'Spam or misleading' },
  { key: 'HARASSMENT', label: 'Harassment or bullying' },
  { key: 'HATE_SPEECH', label: 'Hate speech' },
  { key: 'INAPPROPRIATE_MEDIA', label: 'Inappropriate content' },
  { key: 'IMPERSONATION', label: 'Impersonation' },
  { key: 'SCAM', label: 'Scam or fraud' },
  { key: 'OTHER', label: 'Other' },
];

interface ReelCommentsDrawerProps {
  open: boolean;
  reelId: string | null;
  reelAuthorUserId?: string;
  onClose: () => void;
  onCountChanged?: (reelId: string, commentsCount: number) => void;
}

function formatTimeAgo(iso: string): string {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function ReelCommentsDrawer({
  open,
  reelId,
  reelAuthorUserId,
  onClose,
  onCountChanged,
}: ReelCommentsDrawerProps) {
  const { customerUser } = useAuth();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [commentKind, setCommentKind] = useState<'COMMENT' | 'COACH_FEEDBACK'>('COMMENT');
  const [feedbackFocus, setFeedbackFocus] = useState<string>(COACH_FEEDBACK_FOCUS_OPTIONS[0]);
  const [replyTo, setReplyTo] = useState<ReelCommentItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [mentionUsers, setMentionUsers] = useState<FollowUserItem[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());
  const [reportTarget, setReportTarget] = useState<ReelCommentItem | null>(null);
  const [reportReason, setReportReason] = useState<string>('HARASSMENT');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const deletingRef = useRef<Set<string>>(new Set());

  const isModViewer = Boolean(
    customerUser && ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(customerUser.role)
  );

  const commentsQuery = useQuery({
    queryKey: queryKeys.reelComments(reelId || ''),
    queryFn: () => reelService.listComments(reelId || '', Boolean(customerUser)),
    enabled: open && Boolean(reelId),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  useEffect(() => {
    if (!open) {
      setText('');
      setCommentKind('COMMENT');
      setFeedbackFocus(COACH_FEEDBACK_FOCUS_OPTIONS[0]);
      setReplyTo(null);
      setErrorMsg(null);
      setNoticeMsg(null);
      setMentionUsers([]);
      setConfirmDeleteId(null);
      setReportTarget(null);
      setReportDetails('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !customerUser) {
      setMentionUsers([]);
      return;
    }
    const match = text.match(/(?:^|\s)@([a-zA-Z0-9._]{1,24})$/);
    if (!match) {
      setMentionUsers([]);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(() => {
      communityService
        .discover({ q: match[1], type: 'users' }, true)
        .then((res) => {
          if (!cancelled) setMentionUsers((res.users || []).slice(0, 5));
        })
        .catch(() => {
          if (!cancelled) setMentionUsers([]);
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [open, customerUser, text]);

  const addMutation = useMutation({
    mutationFn: async (payload: {
      text: string;
      parentCommentId?: string | null;
      commentKind?: 'COMMENT' | 'COACH_FEEDBACK';
      feedbackFocus?: string;
    }) => {
      if (!reelId) throw new Error('Missing reel');
      return reelService.addComment(reelId, payload);
    },
    onSuccess: (res) => {
      if (!reelId) return;
      queryClient.setQueryData<{ comments: ReelCommentItem[] }>(
        queryKeys.reelComments(reelId),
        (prev) => {
          const existing = prev?.comments || [];
          if (existing.some((c) => c.id === res.comment.id)) {
            return { comments: existing };
          }
          return { comments: [...existing, res.comment] };
        }
      );
      setText('');
      setReplyTo(null);
      setErrorMsg(null);
      onCountChanged?.(reelId, res.commentsCount);
    },
    onError: (err) => {
      setErrorMsg(extractApiError(err, 'Could not post comment.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      if (!reelId) throw new Error('Missing reel');
      return reelService.deleteComment(reelId, commentId);
    },
    onMutate: (commentId: string) => {
      deletingRef.current.add(commentId);
      setDeletingIds(new Set(deletingRef.current));
      setErrorMsg(null);
    },
    onSuccess: (res, commentId) => {
      if (!reelId) return;
      const removed = new Set<string>(
        Array.isArray(res.deletedCommentIds) && res.deletedCommentIds.length > 0
          ? res.deletedCommentIds
          : [res.commentId || commentId]
      );
      queryClient.setQueryData<{ comments: ReelCommentItem[] }>(
        queryKeys.reelComments(reelId),
        (prev) => ({
          comments: (prev?.comments || []).filter(
            (c) => !removed.has(c.id) && !removed.has(c.parentCommentId || '')
          ),
        })
      );
      setConfirmDeleteId((curr) => (curr && removed.has(curr) ? null : curr));
      if (replyTo && removed.has(replyTo.id)) setReplyTo(null);
      onCountChanged?.(reelId, res.commentsCount);
      setNoticeMsg('Comment deleted.');
    },
    onError: (err) => {
      setErrorMsg(extractApiError(err, 'Could not delete comment.'));
    },
    onSettled: (_data, _err, commentId) => {
      deletingRef.current.delete(commentId);
      setDeletingIds(new Set(deletingRef.current));
    },
  });

  const handleConfirmDelete = (commentId: string) => {
    if (deletingRef.current.has(commentId)) return;
    deleteMutation.mutate(commentId);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || reportBusy) return;
    setReportBusy(true);
    setErrorMsg(null);
    try {
      const res = await communityService.submitContentReport({
        targetType: 'reel_comment',
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setNoticeMsg(res.message || 'Comment reported for review.');
      setReportTarget(null);
      setReportDetails('');
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not report comment.'));
    } finally {
      setReportBusy(false);
    }
  };

  const handleToggleCommentLike = (comment: ReelCommentItem) => {
    if (!reelId || !customerUser) return;
    const prevLiked = Boolean(comment.likedByMe);
    const prevCount = Number(comment.likesCount || 0);
    const nextLiked = !prevLiked;
    queryClient.setQueryData<{ comments: ReelCommentItem[] }>(
      queryKeys.reelComments(reelId),
      (prev) => ({
        comments: (prev?.comments || []).map((c) =>
          c.id === comment.id
            ? {
                ...c,
                likedByMe: nextLiked,
                likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
              }
            : c
        ),
      })
    );
    enqueueLatestAction(
      `reel-comment-like:${reelId}:${comment.id}`,
      () => reelService.setCommentLike(reelId, comment.id, nextLiked),
      {
        onSuccess: (res) => {
          queryClient.setQueryData<{ comments: ReelCommentItem[] }>(
            queryKeys.reelComments(reelId),
            (prev) => ({
              comments: (prev?.comments || []).map((c) =>
                c.id === comment.id
                  ? { ...c, likedByMe: res.liked, likesCount: res.likesCount }
                  : c
              ),
            })
          );
        },
        onError: () => {
          queryClient.setQueryData<{ comments: ReelCommentItem[] }>(
            queryKeys.reelComments(reelId),
            (prev) => ({
              comments: (prev?.comments || []).map((c) =>
                c.id === comment.id
                  ? { ...c, likedByMe: prevLiked, likesCount: prevCount }
                  : c
              ),
            })
          );
        },
      }
    );
  };

  const comments = commentsQuery.data?.comments || [];
  const grouped = useMemo(() => {
    const roots = comments.filter((c) => !c.parentCommentId);
    const repliesMap = new Map<string, ReelCommentItem[]>();
    for (const c of comments) {
      if (c.parentCommentId) {
        const list = repliesMap.get(c.parentCommentId) || [];
        list.push(c);
        repliesMap.set(c.parentCommentId, list);
      }
    }
    return { roots, repliesMap };
  }, [comments]);

  if (!open || !reelId) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || addMutation.isPending) return;
    addMutation.mutate({
      text: trimmed,
      parentCommentId: replyTo ? replyTo.id : null,
      commentKind: replyTo ? 'COMMENT' : commentKind,
      feedbackFocus: !replyTo && commentKind === 'COACH_FEEDBACK' ? feedbackFocus : '',
    });
  };

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[85] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Skill comments"
        className="w-full sm:max-w-md bg-white text-slate-900 rounded-t-2xl sm:rounded-2xl max-h-[82dvh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
      >
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#EA580C]" />
            <span className="font-display font-bold text-sm tabular-nums">
              Comments &amp; Feedback ({comments.length})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-4 mt-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 shrink-0">
            {errorMsg}
          </div>
        )}
        {noticeMsg && !errorMsg && (
          <div className="mx-4 mt-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center justify-between gap-2 shrink-0">
            <span>{noticeMsg}</span>
            <button
              type="button"
              onClick={() => setNoticeMsg(null)}
              className="text-emerald-700 font-bold"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[180px]">
          {commentsQuery.isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
            </div>
          ) : grouped.roots.length === 0 ? (
            <div className="text-center py-10 space-y-1">
              <p className="text-sm font-semibold text-slate-700">No comments yet</p>
              <p className="text-xs text-slate-500">
                Share encouragement or structured coach technique feedback.
              </p>
            </div>
          ) : (
            grouped.roots.map((comment) => {
              const replies = grouped.repliesMap.get(comment.id) || [];
              const isCoachNote = comment.commentKind === 'COACH_FEEDBACK';
              const canDeleteRoot =
                Boolean(customerUser) &&
                (customerUser?.id === comment.userId ||
                  customerUser?.id === reelAuthorUserId ||
                  isModViewer);
              const canReportRoot =
                Boolean(customerUser) &&
                (customerUser?.id !== comment.userId || customerUser?.id === reelAuthorUserId);
              return (
                <div
                  key={comment.id}
                  className={
                    isCoachNote
                      ? 'space-y-2 p-3 rounded-xl bg-orange-50/75 border border-orange-200/80'
                      : 'space-y-2'
                  }
                >
                  <div className="flex items-start gap-2.5">
                    <AppImage
                      src={comment.user?.avatarUrl}
                      name={comment.user?.name || 'Athlete'}
                      alt={comment.user?.name || 'Athlete'}
                      variant="avatar"
                      maxWidth={64}
                      showSkeleton={false}
                      className="w-8 h-8 rounded-full text-[11px] font-bold shrink-0"
                      fallbackClassName="bg-slate-900 text-white"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {comment.user?.username
                            ? `@${comment.user.username}`
                            : comment.user?.name || 'Athlete'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      {isCoachNote && (
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-bold text-[#EA580C]">
                          <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Coach Feedback
                            {comment.feedbackFocus ? ` · ${comment.feedbackFocus}` : ''}
                          </span>
                        </div>
                      )}
                      <p className="text-xs text-slate-800 whitespace-pre-wrap break-words mt-0.5">
                        {comment.text}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        {customerUser && (
                          <button
                            type="button"
                            onClick={() => void handleToggleCommentLike(comment)}
                            className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                              comment.likedByMe
                                ? 'text-rose-500'
                                : 'text-slate-500 hover:text-rose-500'
                            }`}
                          >
                            <Heart
                              className={`w-3 h-3 ${comment.likedByMe ? 'fill-rose-500' : ''}`}
                            />
                            {(comment.likesCount || 0) > 0 && (
                              <span className="tabular-nums">{comment.likesCount}</span>
                            )}
                          </button>
                        )}
                        {customerUser && (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyTo(comment);
                              window.setTimeout(() => inputRef.current?.focus(), 40);
                            }}
                            className="text-[11px] font-semibold text-slate-500 hover:text-[#EA580C]"
                          >
                            Reply
                          </button>
                        )}
                        {canReportRoot && (
                          <button
                            type="button"
                            onClick={() => {
                              setReportTarget(comment);
                              setReportReason('HARASSMENT');
                              setReportDetails('');
                            }}
                            className="text-[11px] font-semibold text-slate-500 hover:text-amber-600 inline-flex items-center gap-0.5"
                          >
                            <Flag className="w-3 h-3" />
                            <span>Report</span>
                          </button>
                        )}
                        {canDeleteRoot && confirmDeleteId !== comment.id && (
                          <button
                            type="button"
                            disabled={deletingIds.has(comment.id)}
                            onClick={() => setConfirmDeleteId(comment.id)}
                            className="text-[11px] font-semibold text-red-500 hover:text-red-700 disabled:opacity-50 inline-flex items-center gap-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        )}
                        {canDeleteRoot && confirmDeleteId === comment.id && (
                          <span className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-md px-1.5 py-0.5">
                            <span className="text-[10px] font-semibold text-red-700">Delete?</span>
                            <button
                              type="button"
                              disabled={deletingIds.has(comment.id)}
                              onClick={() => handleConfirmDelete(comment.id)}
                              className="text-[10px] font-bold text-red-600 hover:text-red-800 disabled:opacity-50"
                            >
                              {deletingIds.has(comment.id) ? '...' : 'Yes'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingIds.has(comment.id)}
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[10px] font-semibold text-slate-500 hover:text-slate-700"
                            >
                              No
                            </button>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {replies.length > 0 && (
                    <div className="pl-9 space-y-2 border-l border-slate-200 ml-4">
                      {replies.map((rep) => {
                        const canDeleteReply =
                          Boolean(customerUser) &&
                          (customerUser?.id === rep.userId ||
                            customerUser?.id === reelAuthorUserId ||
                            isModViewer);
                        const canReportReply =
                          Boolean(customerUser) &&
                          (customerUser?.id !== rep.userId ||
                            customerUser?.id === reelAuthorUserId);
                        return (
                          <div key={rep.id} className="flex items-start gap-2">
                            <AppImage
                              src={rep.user?.avatarUrl}
                              name={rep.user?.name || 'Athlete'}
                              alt={rep.user?.name || 'Athlete'}
                              variant="avatar"
                              maxWidth={48}
                              showSkeleton={false}
                              className="w-6 h-6 rounded-full text-[10px] font-bold shrink-0"
                              fallbackClassName="bg-slate-800 text-white"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-slate-900 truncate">
                                  {rep.user?.username
                                    ? `@${rep.user.username}`
                                    : rep.user?.name || 'Athlete'}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {formatTimeAgo(rep.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-slate-800 whitespace-pre-wrap break-words">
                                {rep.text}
                              </p>
                              <div className="flex items-center gap-2.5 mt-0.5">
                                {customerUser && (
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleCommentLike(rep)}
                                    className={`text-[10px] font-semibold inline-flex items-center gap-1 ${
                                      rep.likedByMe
                                        ? 'text-rose-500'
                                        : 'text-slate-500 hover:text-rose-500'
                                    }`}
                                  >
                                    <Heart
                                      className={`w-2.5 h-2.5 ${rep.likedByMe ? 'fill-rose-500' : ''}`}
                                    />
                                    {(rep.likesCount || 0) > 0 && (
                                      <span className="tabular-nums">{rep.likesCount}</span>
                                    )}
                                  </button>
                                )}
                                {canReportReply && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReportTarget(rep);
                                      setReportReason('HARASSMENT');
                                      setReportDetails('');
                                    }}
                                    className="text-[10px] font-semibold text-slate-500 hover:text-amber-600 inline-flex items-center gap-0.5"
                                  >
                                    <Flag className="w-2.5 h-2.5" />
                                    <span>Report</span>
                                  </button>
                                )}
                                {canDeleteReply && confirmDeleteId !== rep.id && (
                                  <button
                                    type="button"
                                    disabled={deletingIds.has(rep.id)}
                                    onClick={() => setConfirmDeleteId(rep.id)}
                                    className="text-[10px] font-semibold text-red-500 hover:text-red-700 disabled:opacity-50"
                                  >
                                    Delete
                                  </button>
                                )}
                                {canDeleteReply && confirmDeleteId === rep.id && (
                                  <span className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-md px-1.5 py-0.5">
                                    <span className="text-[10px] font-semibold text-red-700">Delete?</span>
                                    <button
                                      type="button"
                                      disabled={deletingIds.has(rep.id)}
                                      onClick={() => handleConfirmDelete(rep.id)}
                                      className="text-[10px] font-bold text-red-600 hover:text-red-800 disabled:opacity-50"
                                    >
                                      {deletingIds.has(rep.id) ? '...' : 'Yes'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={deletingIds.has(rep.id)}
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="text-[10px] font-semibold text-slate-500 hover:text-slate-700"
                                    >
                                      No
                                    </button>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
          {!customerUser ? (
            <div className="flex items-center justify-between gap-3 py-1">
              <span className="text-xs text-slate-600">Sign in to join the conversation.</span>
              <Link
                to={`/login?next=${encodeURIComponent(`/skills/${reelId}`)}`}
                onClick={onClose}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#EA580C] text-white text-xs font-bold inline-flex items-center justify-center"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2">
              {!replyTo && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5">
                    <button
                      type="button"
                      onClick={() => setCommentKind('COMMENT')}
                      className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-bold transition ${
                        commentKind === 'COMMENT'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Comment
                    </button>
                    <button
                      type="button"
                      onClick={() => setCommentKind('COACH_FEEDBACK')}
                      className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition ${
                        commentKind === 'COACH_FEEDBACK'
                          ? 'bg-[#EA580C] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ClipboardCheck className="w-3 h-3" />
                      <span>Coach Feedback</span>
                    </button>
                  </div>

                  {commentKind === 'COACH_FEEDBACK' && (
                    <select
                      aria-label="Feedback focus area"
                      value={feedbackFocus}
                      onChange={(e) => setFeedbackFocus(e.target.value)}
                      className="min-h-[32px] px-2.5 rounded-lg border border-orange-200 bg-white text-[11px] font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    >
                      {COACH_FEEDBACK_FOCUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {mentionUsers.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm max-h-36 overflow-y-auto divide-y divide-slate-100">
                  {mentionUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        const handle = u.username || u.name.replace(/\s+/g, '').toLowerCase();
                        setText((curr) =>
                          curr.replace(/(^|\s)@([a-zA-Z0-9._]{1,24})$/, `$1@${handle} `)
                        );
                        setMentionUsers([]);
                        inputRef.current?.focus();
                      }}
                      className="w-full px-2.5 py-1.5 flex items-center gap-2 hover:bg-orange-50 text-left"
                    >
                      <AppImage
                        src={u.avatarUrl}
                        name={u.name}
                        alt={u.name}
                        variant="avatar"
                        maxWidth={40}
                        showSkeleton={false}
                        className="w-6 h-6 rounded-full text-[10px] font-bold shrink-0"
                        fallbackClassName="bg-slate-800 text-white"
                      />
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {u.username ? `@${u.username}` : u.name}
                      </span>
                      <span className="text-[11px] text-slate-500 truncate">{u.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {replyTo && (
                <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[11px] text-slate-700">
                  <span className="inline-flex items-center gap-1 truncate">
                    <CornerDownRight className="w-3 h-3 text-[#EA580C] shrink-0" />
                    Replying to{' '}
                    <strong>
                      {replyTo.user?.username
                        ? `@${replyTo.user.username}`
                        : replyTo.user?.name || 'Athlete'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-slate-500 hover:text-slate-800 font-bold px-1"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={500}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={
                    !replyTo && commentKind === 'COACH_FEEDBACK'
                      ? 'Share technique cues, stance tips, or release feedback...'
                      : 'Add a comment...'
                  }
                  className="flex-1 min-h-[44px] px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
                <button
                  type="submit"
                  disabled={!text.trim() || addMutation.isPending}
                  aria-label={
                    !replyTo && commentKind === 'COACH_FEEDBACK'
                      ? 'Post coach feedback'
                      : 'Post comment'
                  }
                  className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center justify-center shrink-0"
                >
                  {addMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {reportTarget && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (!reportBusy && e.target === e.currentTarget) setReportTarget(null);
          }}
          className="fixed inset-0 z-[95] bg-black/70 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white text-slate-900 rounded-2xl p-4 shadow-2xl border border-slate-200 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-red-500" />
                <h4 className="font-display font-bold text-sm">Report Comment</h4>
              </div>
              <button
                type="button"
                disabled={reportBusy}
                onClick={() => setReportTarget(null)}
                aria-label="Close report dialog"
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMMENT_REPORT_REASONS.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setReportReason(r.key)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                    reportReason === r.key
                      ? 'bg-[#EA580C] text-white border-[#EA580C]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              maxLength={400}
              rows={3}
              placeholder="Optional note for moderators..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={reportBusy}
                onClick={() => setReportTarget(null)}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportBusy}
                className="min-h-[38px] px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold"
              >
                {reportBusy ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

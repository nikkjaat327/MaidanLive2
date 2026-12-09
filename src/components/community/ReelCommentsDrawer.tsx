import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CornerDownRight,
  Loader2,
  MessageCircle,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { reelService, type ReelCommentItem } from '../../services/community/reelService.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { AppImage } from '../common/AppImage.tsx';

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
  const [replyTo, setReplyTo] = useState<ReelCommentItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const commentsQuery = useQuery({
    queryKey: queryKeys.reelComments(reelId || ''),
    queryFn: () => reelService.listComments(reelId || '', Boolean(customerUser)),
    enabled: open && Boolean(reelId),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  useEffect(() => {
    if (!open) {
      setText('');
      setReplyTo(null);
      setErrorMsg(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const addMutation = useMutation({
    mutationFn: async (payload: { text: string; parentCommentId?: string | null }) => {
      if (!reelId) throw new Error('Missing reel');
      return reelService.addComment(reelId, payload);
    },
    onSuccess: (res) => {
      if (!reelId) return;
      queryClient.setQueryData<{ comments: ReelCommentItem[] }>(
        queryKeys.reelComments(reelId),
        (prev) => ({
          comments: [...(prev?.comments || []), res.comment],
        })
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
    onSuccess: (res) => {
      if (!reelId) return;
      queryClient.setQueryData<{ comments: ReelCommentItem[] }>(
        queryKeys.reelComments(reelId),
        (prev) => ({
          comments: (prev?.comments || []).filter(
            (c) => c.id !== res.commentId && c.parentCommentId !== res.commentId
          ),
        })
      );
      onCountChanged?.(reelId, res.commentsCount);
    },
    onError: (err) => {
      setErrorMsg(extractApiError(err, 'Could not delete comment.'));
    },
  });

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
            <span className="font-display font-bold text-sm">
              Comments ({comments.length})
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

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[180px]">
          {commentsQuery.isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
            </div>
          ) : grouped.roots.length === 0 ? (
            <div className="text-center py-10 space-y-1">
              <p className="text-sm font-semibold text-slate-700">No comments yet</p>
              <p className="text-xs text-slate-500">Be the first to react to this Skill.</p>
            </div>
          ) : (
            grouped.roots.map((comment) => {
              const replies = grouped.repliesMap.get(comment.id) || [];
              const canDeleteRoot =
                Boolean(customerUser) &&
                (customerUser?.id === comment.userId ||
                  customerUser?.id === reelAuthorUserId);
              return (
                <div key={comment.id} className="space-y-2">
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
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {comment.user?.username
                            ? `@${comment.user.username}`
                            : comment.user?.name || 'Athlete'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 whitespace-pre-wrap break-words mt-0.5">
                        {comment.text}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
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
                        {canDeleteRoot && (
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => deleteMutation.mutate(comment.id)}
                            className="text-[11px] font-semibold text-red-500 hover:text-red-700 inline-flex items-center gap-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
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
                              {canDeleteReply && (
                                <button
                                  type="button"
                                  disabled={deleteMutation.isPending}
                                  onClick={() => deleteMutation.mutate(rep.id)}
                                  className="text-[10px] font-semibold text-red-500 hover:text-red-700 mt-0.5"
                                >
                                  Delete
                                </button>
                              )}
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
            <form onSubmit={handleSubmit} className="space-y-1.5">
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
                  placeholder="Add a comment..."
                  className="flex-1 min-h-[44px] px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
                <button
                  type="submit"
                  disabled={!text.trim() || addMutation.isPending}
                  aria-label="Post comment"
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
    </div>
  );
}

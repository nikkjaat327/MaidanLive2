import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerDownRight, Loader2, Send, Trash2, X } from 'lucide-react';
import { communityService, type SocialCommentData } from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';

interface CommentsSheetModalProps {
  open: boolean;
  postId: string;
  postAuthorId: string;
  onClose: () => void;
  onCommentsCountChange?: (newCount: number) => void;
}

function formatTimeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min}m`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export function CommentsSheetModal({
  open,
  postId,
  postAuthorId,
  onClose,
  onCommentsCountChange,
}: CommentsSheetModalProps) {
  const { customerUser } = useAuth();
  const [comments, setComments] = useState<SocialCommentData[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !postId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    communityService
      .listComments(postId)
      .then((list) => {
        if (!cancelled) setComments(list);
      })
      .catch((err) => {
        if (!cancelled) setError(extractApiError(err, 'Unable to load comments.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, postId]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerUser || !text.trim()) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await communityService.addComment(postId, {
        text: text.trim(),
        parentCommentId: replyTo?.id || null,
      });
      setComments((prev) => [...prev, res.comment]);
      setText('');
      setReplyTo(null);
      onCommentsCountChange?.(res.commentsCount);
    } catch (err) {
      setError(extractApiError(err, 'Failed to post comment.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string) {
    try {
      const res = await communityService.deleteComment(postId, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onCommentsCountChange?.(res.commentsCount);
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete comment.'));
    }
  }

  const rootComments = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, SocialCommentData[]>();
  for (const c of comments) {
    if (c.parentCommentId) {
      const arr = repliesByParent.get(c.parentCommentId) || [];
      arr.push(c);
      repliesByParent.set(c.parentCommentId, arr);
    }
  }

  const renderComment = (c: SocialCommentData, isReply = false) => {
    const canDelete =
      customerUser &&
      (customerUser.id === c.userId ||
        customerUser.id === postAuthorId ||
        ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(customerUser.role));

    return (
      <div key={c.id} className={isReply ? 'ml-9 mt-2.5 pl-3 border-l-2 border-slate-100' : ''}>
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold text-slate-600">
            {c.author?.avatarUrl ? (
              <img
                src={c.author.avatarUrl}
                alt={c.author.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              (c.author?.name || 'U').charAt(0).toUpperCase()
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={c.author?.username ? `/u/${c.author.username}` : `/users/${c.userId}`}
                onClick={onClose}
                className="text-xs font-bold text-slate-900 hover:underline"
              >
                {c.author?.username ? `@${c.author.username}` : c.author?.name || 'Member'}
              </Link>
              <span className="text-[11px] text-slate-400">{formatTimeAgo(c.createdAt)}</span>
            </div>
            <p className="text-sm text-slate-800 mt-0.5 break-words">{c.text}</p>
            <div className="flex items-center gap-3 mt-1">
              {customerUser && !isReply && (
                <button
                  type="button"
                  onClick={() => {
                    const handle = c.author?.username ? `@${c.author.username}` : c.author?.name || 'member';
                    setReplyTo({ id: c.id, label: handle });
                    if (c.author?.username && !text.startsWith(`@${c.author.username}`)) {
                      setText(`@${c.author.username} `);
                    }
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                >
                  Reply
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>
        </div>
        {(repliesByParent.get(c.id) || []).map((r) => renderComment(r, true))}
      </div>
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[85vh]">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display font-bold text-slate-900 text-base">
            Comments ({comments.length})
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#EA580C]" />
            </div>
          ) : comments.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              No comments yet. Start the conversation!
            </p>
          ) : (
            rootComments.map((c) => renderComment(c, false))
          )}
        </div>

        <div className="p-3 border-t border-slate-200 bg-slate-50 rounded-b-2xl safe-pb">
          {replyTo && (
            <div className="flex items-center justify-between text-xs text-slate-600 mb-2 px-1">
              <span className="inline-flex items-center gap-1">
                <CornerDownRight className="w-3.5 h-3.5 text-[#EA580C]" />
                Replying to <strong>{replyTo.label}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="text-slate-400 hover:text-slate-700 font-semibold"
              >
                Cancel
              </button>
            </div>
          )}

          {customerUser ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={800}
                placeholder="Write a comment or tag @username..."
                className="flex-1 min-h-[42px] px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
              <button
                type="submit"
                disabled={submitting || !text.trim()}
                className="min-h-[42px] min-w-[44px] px-3.5 rounded-xl bg-[#EA580C] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-orange-700 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <div className="text-center py-1">
              <Link to="/login" onClick={onClose} className="text-sm font-semibold text-[#EA580C] hover:underline">
                Sign in to add a comment
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

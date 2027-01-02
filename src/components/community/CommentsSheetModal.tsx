import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { CornerDownRight, Flag, Loader2, Send, Trash2, X } from 'lucide-react';
import { communityService, type SocialCommentData } from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { hapticLight } from '../../utils/haptics.ts';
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
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());
  const [reportTarget, setReportTarget] = useState<SocialCommentData | null>(null);
  const [reportReason, setReportReason] = useState<string>('HARASSMENT');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const deletingRef = useRef<Set<string>>(new Set());
  const [dragY, setDragY] = useState(0);
  const [draggingSheet, setDraggingSheet] = useState(false);
  const sheetDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    startTime: number;
    lastDy: number;
  }>({ active: false, pointerId: null, startY: 0, startTime: 0, lastDy: 0 });

  useEffect(() => {
    if (!open) {
      setDragY(0);
      setDraggingSheet(false);
      setConfirmDeleteId(null);
      setReportTarget(null);
      setReportDetails('');
      setNotice(null);
      sheetDragRef.current.active = false;
    }
  }, [open]);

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
    if (!customerUser || !text.trim() || submitting) return;
    const trimmed = text.trim();
    const replySnapshot = replyTo;
    const tempId = `tmp_comment_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const prevCount = comments.length;
    const optimisticComment: SocialCommentData = {
      id: tempId,
      postId,
      userId: customerUser.id,
      author: {
        id: customerUser.id,
        name: customerUser.name,
        username: customerUser.username || '',
        avatarUrl: customerUser.avatarUrl || '',
      },
      parentCommentId: replySnapshot?.id || null,
      text: trimmed,
      createdAt: new Date().toISOString(),
    };

    setSubmitting(true);
    setError(null);
    setNotice(null);
    setText('');
    setReplyTo(null);
    hapticLight();
    setComments((prev) => [...prev, optimisticComment]);
    onCommentsCountChange?.(prevCount + 1);

    try {
      const res = await communityService.addComment(postId, {
        text: trimmed,
        parentCommentId: replySnapshot?.id || null,
      });
      setComments((prev) =>
        prev.some((c) => c.id === res.comment.id)
          ? prev.filter((c) => c.id !== tempId)
          : prev.map((c) => (c.id === tempId ? res.comment : c))
      );
      onCommentsCountChange?.(res.commentsCount);
    } catch (err) {
      setComments((prev) => prev.filter((c) => c.id !== tempId));
      onCommentsCountChange?.(prevCount);
      setText(trimmed);
      setReplyTo(replySnapshot);
      setError(extractApiError(err, 'Failed to post comment.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string) {
    if (deletingRef.current.has(commentId)) return;
    deletingRef.current.add(commentId);
    setDeletingIds(new Set(deletingRef.current));
    setError(null);
    try {
      const res = await communityService.deleteComment(postId, commentId);
      const removed = new Set<string>(
        Array.isArray(res.deletedCommentIds) && res.deletedCommentIds.length > 0
          ? res.deletedCommentIds
          : [commentId]
      );
      setComments((prev) =>
        prev.filter((c) => !removed.has(c.id) && !removed.has(c.parentCommentId || ''))
      );
      setConfirmDeleteId((curr) => (curr && removed.has(curr) ? null : curr));
      if (replyTo && removed.has(replyTo.id)) setReplyTo(null);
      onCommentsCountChange?.(res.commentsCount);
      setNotice('Comment deleted.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete comment.'));
    } finally {
      deletingRef.current.delete(commentId);
      setDeletingIds(new Set(deletingRef.current));
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTarget || reportBusy) return;
    setReportBusy(true);
    setError(null);
    try {
      const res = await communityService.submitContentReport({
        targetType: 'comment',
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setNotice(res.message || 'Comment reported for review.');
      setReportTarget(null);
      setReportDetails('');
    } catch (err) {
      setError(extractApiError(err, 'Unable to report comment.'));
    } finally {
      setReportBusy(false);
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
        ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(customerUser.role) ||
        Boolean(customerUser.permissions?.moderateChat));
    const canReport =
      Boolean(customerUser) &&
      !c.id.startsWith('tmp_comment_') &&
      (customerUser!.id !== c.userId || customerUser!.id === postAuthorId);

    return (
      <div key={c.id} className={isReply ? 'ml-9 mt-2.5 pl-3 border-l-2 border-slate-100' : ''}>
        <div className="flex items-start gap-2.5">
          <AppImage
            src={c.author?.avatarUrl}
            name={c.author?.name || 'U'}
            alt={c.author?.name || 'Member'}
            variant="avatar"
            maxWidth={96}
            showSkeleton={false}
            className="w-8 h-8 rounded-full shrink-0 text-xs font-bold"
            fallbackClassName="bg-slate-200 text-slate-600"
          />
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
            <div className="flex items-center gap-3 mt-1 flex-wrap">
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
              {canReport && (
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget(c);
                    setReportReason('HARASSMENT');
                    setReportDetails('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-amber-600"
                >
                  <Flag className="w-3 h-3" />
                  <span>Report</span>
                </button>
              )}
              {canDelete && !c.id.startsWith('tmp_comment_') && confirmDeleteId !== c.id && (
                <button
                  type="button"
                  disabled={deletingIds.has(c.id)}
                  onClick={() => setConfirmDeleteId(c.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-red-500 hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              )}
              {canDelete && confirmDeleteId === c.id && (
                <span className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-md px-1.5 py-0.5">
                  <span className="text-[10px] font-semibold text-red-700">Delete?</span>
                  <button
                    type="button"
                    disabled={deletingIds.has(c.id)}
                    onClick={() => void handleDelete(c.id)}
                    className="text-[10px] font-bold text-red-600 hover:text-red-800 disabled:opacity-50"
                  >
                    {deletingIds.has(c.id) ? '...' : 'Yes'}
                  </button>
                  <button
                    type="button"
                    disabled={deletingIds.has(c.id)}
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
        {(repliesByParent.get(c.id) || []).map((r) => renderComment(r, true))}
      </div>
    );
  };

  function handleHeaderPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest('button')) return;
    sheetDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startTime: performance.now(),
      lastDy: 0,
    };
    setDraggingSheet(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors
    }
  }

  function handleHeaderPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const st = sheetDragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dy = Math.max(0, e.clientY - st.startY);
    st.lastDy = dy;
    setDragY(dy);
  }

  function handleHeaderPointerEnd(e: React.PointerEvent<HTMLDivElement>, cancelled = false) {
    const st = sheetDragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    st.pointerId = null;
    setDraggingSheet(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    const elapsed = Math.max(16, performance.now() - st.startTime);
    const velocity = st.lastDy / elapsed;
    setDragY(0);
    if (!cancelled && (st.lastDy >= 90 || (st.lastDy >= 36 && velocity >= 0.48))) {
      onClose();
    }
  }

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        style={{
          transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: draggingSheet ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] will-change-transform"
      >
        <div
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={(e) => handleHeaderPointerEnd(e, false)}
          onPointerCancel={(e) => handleHeaderPointerEnd(e, true)}
          style={{ touchAction: 'none' }}
          className="border-b border-slate-200 select-none cursor-grab active:cursor-grabbing"
        >
          <div className="sm:hidden flex justify-center pt-2">
            <span className="w-10 h-1 rounded-full bg-slate-300" aria-hidden="true" />
          </div>
          <div className="px-4 py-3 flex items-center justify-between">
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
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {notice && !error && (
            <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss message"
                className="text-emerald-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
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
                disabled={!text.trim()}
                aria-label="Send comment"
                className="min-h-[42px] min-w-[44px] px-3.5 rounded-xl bg-[#EA580C] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-orange-700 active:scale-95 transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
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

      {reportTarget && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (!reportBusy && e.target === e.currentTarget) setReportTarget(null);
          }}
          className="fixed inset-0 z-[95] bg-slate-950/70 flex items-center justify-center p-4"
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
    </div>,
    document.body
  );
}

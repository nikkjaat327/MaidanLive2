import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, ExternalLink, Trash2 } from 'lucide-react';
import { NotificationData } from '../../types/index.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { resolveNotificationTarget } from '../../utils/notificationNav.ts';

type FilterTab = 'all' | 'unread' | 'read';

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object' || !('response' in err)) return false;
  const status = (err as { response?: { status?: number } }).response?.status;
  return status === 404;
}

export function AdminNotificationsPage() {
  const navigate = useNavigate();
  const { refreshAdminNotifications } = useAuth();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const deletedIdsRef = useRef<Set<string>>(new Set());
  const inFlightDeleteIdsRef = useRef<Set<string>>(new Set());
  const loadRequestIdRef = useRef(0);

  const loadNotifications = useCallback(async () => {
    const reqId = ++loadRequestIdRef.current;
    try {
      setError(null);
      const res = await platformOpsService.listNotifications('admin');
      if (reqId !== loadRequestIdRef.current) return;
      const filtered = (res.notifications || []).filter(
        (n) => !deletedIdsRef.current.has(String(n.id))
      );
      setNotifications(filtered);
      refreshAdminNotifications();
    } catch (err) {
      if (reqId !== loadRequestIdRef.current) return;
      setError(extractApiError(err, 'Failed to load admin notifications.'));
    } finally {
      if (reqId === loadRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, [refreshAdminNotifications]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const socket = getSocketClient();
    const onDeleted = (payload?: { id?: string }) => {
      const deletedId = payload?.id ? String(payload.id) : '';
      if (!deletedId) return;
      deletedIdsRef.current.add(deletedId);
      setNotifications((prev) => prev.filter((n) => String(n.id) !== deletedId));
      refreshAdminNotifications();
    };
    socket.on('notification:deleted', onDeleted);
    return () => {
      socket.off('notification:deleted', onDeleted);
    };
  }, [refreshAdminNotifications]);

  async function handleMarkRead(id: string) {
    try {
      await platformOpsService.markNotificationRead(id, 'admin');
      setNotifications((prev) =>
        prev.map((n) => (String(n.id) === String(id) ? { ...n, isRead: true } : n))
      );
      refreshAdminNotifications();
    } catch (err) {
      if (isNotFoundError(err)) {
        const targetId = String(id);
        deletedIdsRef.current.add(targetId);
        setNotifications((prev) => prev.filter((n) => String(n.id) !== targetId));
        refreshAdminNotifications();
        return;
      }
      setError(extractApiError(err, 'Unable to mark notification as read.'));
    }
  }

  async function handleReadAll() {
    try {
      await platformOpsService.markAllNotificationsRead('admin');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      refreshAdminNotifications();
    } catch (err) {
      setError(extractApiError(err, 'Unable to mark all notifications as read.'));
    }
  }

  async function handleDelete(id: string) {
    const targetId = String(id);
    if (inFlightDeleteIdsRef.current.has(targetId)) return;

    const index = notifications.findIndex((n) => String(n.id) === targetId);
    if (index === -1) return;
    const removedItem = notifications[index];

    inFlightDeleteIdsRef.current.add(targetId);
    deletedIdsRef.current.add(targetId);
    // Invalidate any in-flight list fetch so it can't overwrite the deletion
    loadRequestIdRef.current += 1;
    setError(null);
    setNotifications((prev) => prev.filter((n) => String(n.id) !== targetId));

    try {
      await platformOpsService.deleteNotification(targetId, 'admin');
      refreshAdminNotifications();
    } catch (err) {
      if (isNotFoundError(err)) {
        // Already deleted on server — keep it cleanly removed
        refreshAdminNotifications();
        return;
      }
      deletedIdsRef.current.delete(targetId);
      setNotifications((prev) => {
        if (prev.some((n) => String(n.id) === targetId)) return prev;
        const next = [...prev];
        next.splice(Math.min(index, next.length), 0, removedItem);
        return next;
      });
      setError(extractApiError(err, 'Unable to delete notification.'));
    } finally {
      inFlightDeleteIdsRef.current.delete(targetId);
    }
  }

  function handleClick(n: NotificationData) {
    if (!n.isRead) {
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)));
      platformOpsService
        .markNotificationRead(n.id, 'admin')
        .then(() => refreshAdminNotifications())
        .catch(() => {});
    }
    navigate(resolveNotificationTarget(n, 'admin'));
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visible = notifications.filter((n) => {
    if (filterTab === 'unread') return !n.isRead;
    if (filterTab === 'read') return n.isRead;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Admin &amp; Organizer Notifications
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Team registrations, approved-team edit requests awaiting reapproval, and payment proof alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleReadAll}
            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Read All ({unreadCount})</span>
          </button>
        )}
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      <div className="flex items-center gap-1.5 flex-wrap">
        {[
          { id: 'all' as const, label: `All (${notifications.length})` },
          { id: 'unread' as const, label: `Unread (${unreadCount})` },
          { id: 'read' as const, label: `Read (${notifications.length - unreadCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterTab(tab.id)}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
              filterTab === tab.id
                ? 'bg-[#EA580C] text-white border-[#EA580C]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="No notifications"
          description="Operational alerts for captain registrations, team edits, and payment uploads appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {visible.map((n) => (
            <div
              key={n.id}
              onClick={() => handleClick(n)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleClick(n);
                }
              }}
              className={`p-4 flex items-start justify-between gap-3 cursor-pointer transition-colors hover:bg-slate-50 ${
                !n.isRead ? 'bg-orange-50/45' : 'bg-white'
              }`}
            >
              <div className="min-w-0 space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#EA580C] shrink-0" />}
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                  <span className="inline-flex items-center gap-1 text-[#EA580C] font-semibold">
                    <span>Open Queue</span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Check className="w-3 h-3" />
                    <span>Read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  aria-label="Delete notification"
                  className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

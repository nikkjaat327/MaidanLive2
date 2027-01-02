import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { scrollTabIntoSmartView } from '../../utils/smartTabScroll.ts';
import {
  BadgeCheck,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  ExternalLink,
  Heart,
  Layers,
  Loader2,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { NotificationData } from '../../types/index.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import { resolveNotificationTarget } from '../../utils/notificationNav.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useNotificationsQuery } from '../../hooks/queries/useUserQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import {
  getNotificationId,
  isNotificationDeleted,
  markNotificationDeleted,
  unmarkNotificationDeleted,
} from '../../utils/deletedNotifications.ts';

type NotificationCategory = 'all' | 'matches' | 'teams' | 'social' | 'tournament';

type NotificationsCacheShape = {
  notifications: NotificationData[];
  unreadCount?: number;
};

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object' || !('response' in err)) return false;
  const status = (err as { response?: { status?: number } }).response?.status;
  return status === 404;
}

function classifyNotificationCategory(n: NotificationData): Exclude<NotificationCategory, 'all'> {
  const type = String(n.type || '').toUpperCase();
  const entity = String(n.entityType || '').toUpperCase();
  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();

  if (type.includes('MENTION')) {
    return 'social';
  }

  if (
    type.includes('TOURNAMENT') ||
    type.includes('ROSTER_') ||
    type.includes('BRACKET') ||
    type.includes('FIXTURE') ||
    entity === 'TOURNAMENT'
  ) {
    return 'tournament';
  }

  if (
    type.includes('TEAM') ||
    type.includes('SQUAD') ||
    type.includes('GROUP_INVITE') ||
    type.includes('GROUP_JOIN') ||
    type.includes('PLAYER_ID') ||
    type.includes('PLAYER_VERIF') ||
    type.includes('ACADEMY') ||
    type.includes('APPROVAL_CELEBRATION') ||
    entity === 'TEAM' ||
    entity === 'PLAYER' ||
    entity === 'ACADEMY'
  ) {
    return 'teams';
  }

  if (
    type.includes('MATCH') ||
    type.includes('LIVE') ||
    type.includes('SCORE') ||
    type.includes('STREAM') ||
    entity === 'MATCH' ||
    entity === 'STREAM' ||
    text.includes('match is live') ||
    text.includes('upcoming match')
  ) {
    return 'matches';
  }

  if (
    type.includes('LIKE') ||
    type.includes('COMMENT') ||
    type.includes('REPLY') ||
    type.includes('FOLLOW') ||
    type.includes('MENTION') ||
    type.includes('POST') ||
    type.includes('REEL') ||
    type.includes('SKILL') ||
    entity === 'POST' ||
    entity === 'REEL' ||
    entity === 'USER'
  ) {
    return 'social';
  }

  return 'social';
}

function getNotificationVisual(n: NotificationData): {
  icon: typeof Bell;
  bgLight: string;
  textLight: string;
  bgDark: string;
  textDark: string;
} {
  const type = String(n.type || '').toUpperCase();
  const title = String(n.title || '').toLowerCase();

  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();

  // Weather, Delay, Rain, Resumed & Official Announcements -> Green Megaphone
  if (
    type.includes('DELAY') ||
    type.includes('WEATHER') ||
    type.includes('RAIN') ||
    type.includes('RESUM') ||
    type.includes('ANNOUNCEMENT') ||
    type.includes('BROADCAST') ||
    type.includes('ADMIN_ALERT') ||
    text.includes('weather') ||
    text.includes('delay') ||
    text.includes('heavy rain') ||
    text.includes('match resumed')
  ) {
    return {
      icon: Megaphone,
      bgLight: 'bg-[#DCFCE7]',
      textLight: 'text-[#16A34A]',
      bgDark: 'bg-emerald-500/20',
      textDark: 'text-emerald-300',
    };
  }

  // Social Likes -> Pink/Rose Heart
  if (type.includes('LIKE') || title.includes('liked')) {
    return {
      icon: Heart,
      bgLight: 'bg-[#FFE8EE]',
      textLight: 'text-[#E11D48]',
      bgDark: 'bg-rose-500/20',
      textDark: 'text-rose-300',
    };
  }

  const cat = classifyNotificationCategory(n);

  // Tournament -> Sky Blue Calendar
  if (cat === 'tournament') {
    return {
      icon: Calendar,
      bgLight: 'bg-[#E0F2FE]',
      textLight: 'text-[#0284C7]',
      bgDark: 'bg-sky-500/20',
      textDark: 'text-sky-300',
    };
  }

  // Teams & IDs (Team approved, squad invites, Player ID, academy) -> Purple Users
  if (cat === 'teams') {
    return {
      icon: Users,
      bgLight: 'bg-[#F3E8FF]',
      textLight: 'text-[#7C3AED]',
      bgDark: 'bg-purple-500/20',
      textDark: 'text-purple-300',
    };
  }

  // Matches (Live, kickoff, results, scores, stream) -> Orange Trophy
  if (cat === 'matches') {
    return {
      icon: Trophy,
      bgLight: 'bg-[#FFF0E3]',
      textLight: 'text-[#FF6B00]',
      bgDark: 'bg-[#FF6B00]/20',
      textDark: 'text-[#FF8A3D]',
    };
  }

  // Social Follows -> Soft Indigo UserPlus
  if (type.includes('FOLLOW')) {
    return {
      icon: UserPlus,
      bgLight: 'bg-[#EEF2FF]',
      textLight: 'text-[#4F46E5]',
      bgDark: 'bg-indigo-500/20',
      textDark: 'text-indigo-300',
    };
  }

  // Social Comments / Replies / Mentions / Posts / Skills -> Soft Pink MessageCircle
  if (
    cat === 'social' ||
    type.includes('COMMENT') ||
    type.includes('REPLY') ||
    type.includes('MENTION')
  ) {
    return {
      icon: MessageCircle,
      bgLight: 'bg-[#FFE8EE]',
      textLight: 'text-[#E11D48]',
      bgDark: 'bg-rose-500/20',
      textDark: 'text-rose-300',
    };
  }

  return {
    icon: Bell,
    bgLight: 'bg-[#FFF0E3]',
    textLight: 'text-[#FF6B00]',
    bgDark: 'bg-[#FF6B00]/20',
    textDark: 'text-[#FF8A3D]',
  };
}

function formatNotifTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

type FollowRequestState = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

function isFollowRequestNotification(n: NotificationData): boolean {
  const type = String(n.type || '').toUpperCase();
  if (type === 'FOLLOW_REQUEST') return true;
  if (type === 'NEW_FOLLOWER') {
    return String(n.title || '').toLowerCase().includes('requested to follow');
  }
  return false;
}

function getFollowRequestStatus(n: NotificationData): FollowRequestState {
  const raw = String(n.metadata?.requestStatus || 'PENDING').toUpperCase();
  if (raw === 'ACCEPTED' || raw === 'REJECTED' || raw === 'CANCELLED') {
    return raw;
  }
  return 'PENDING';
}

function getFollowRequestRequesterId(n: NotificationData): string {
  return String(n.metadata?.requesterId || n.entityId || '').trim();
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { customerScope } = useViewerScope();
  const { language, t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';
  const {
    customerUser,
    customerLoading,
    refreshNotifications,
    adjustUnreadNotifications,
    setUnreadNotificationsCount,
  } = useAuth();

  const [category, setCategory] = useState<NotificationCategory>('all');
  const [visibleCount, setVisibleCount] = useState(12);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [followActionBusy, setFollowActionBusy] = useState<
    Record<string, 'ACCEPT' | 'REJECT' | undefined>
  >({});

  const inFlightReadIdsRef = useRef<Set<string>>(new Set());
  const inFlightDeleteIdsRef = useRef<Set<string>>(new Set());
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  const notifKey = queryKeys.notifications('customer', customerScope);

  const notifQuery = useNotificationsQuery('customer', Boolean(customerUser));
  const notifications = useMemo(
    () =>
      (notifQuery.data?.notifications || []).filter(
        (n) => n.type !== 'DIRECT_MESSAGE' && !isNotificationDeleted(getNotificationId(n))
      ),
    [notifQuery.data?.notifications]
  );
  const loading = Boolean(customerUser) && notifQuery.isLoading && !notifQuery.data;

  const queryError =
    error ||
    (notifQuery.isError
      ? extractApiError(notifQuery.error, 'Failed to load notifications.')
      : null);

  useScrollRestoration('notifications', { ready: !customerLoading && !loading });

  // Track latest unread snapshot for cleanup when leaving /notifications
  const latestNotifSnapshotRef = useRef({
    hasUser: Boolean(customerUser),
    notifications,
    notifKey,
    queryClient,
    setUnreadNotificationsCount,
  });
  latestNotifSnapshotRef.current = {
    hasUser: Boolean(customerUser),
    notifications,
    notifKey,
    queryClient,
    setUnreadNotificationsCount,
  };

  const hasLeftPageRef = useRef(false);

  // While viewing /notifications: clear bell badge count immediately,
  // keep unread rows visually highlighted, and mark remaining unread items
  // as read ONLY when genuinely leaving the /notifications page.
  useEffect(() => {
    hasLeftPageRef.current = false;
    if (!customerUser) return;
    setUnreadNotificationsCount(0);

    return () => {
      // Microtask check ensures StrictMode fake unmount (where path is still /notifications)
      // never prematurely clears highlights before the user leaves the page.
      queueMicrotask(() => {
        if (
          typeof window !== 'undefined' &&
          window.location.pathname.startsWith('/notifications')
        ) {
          return;
        }
        hasLeftPageRef.current = true;
        const snap = latestNotifSnapshotRef.current;
        if (!snap.hasUser) return;
        const cached = snap.queryClient.getQueryData<NotificationsCacheShape>(snap.notifKey);
        const list = cached?.notifications || snap.notifications;
        const hasUnread =
          list.some((n) => !n.isRead && n.type !== 'DIRECT_MESSAGE') ||
          (typeof cached?.unreadCount === 'number' && cached.unreadCount > 0);
        if (!hasUnread) return;

        void snap.queryClient.cancelQueries({ queryKey: snap.notifKey });
        snap.queryClient.setQueryData<NotificationsCacheShape>(snap.notifKey, (prev) =>
          prev
            ? {
                ...prev,
                unreadCount: 0,
                notifications: (prev.notifications || []).map((n) =>
                  n.type === 'DIRECT_MESSAGE' ? n : { ...n, isRead: true }
                ),
              }
            : prev
        );
        snap.setUnreadNotificationsCount(0);

        void platformOpsService
          .markAllNotificationsRead('customer')
          .then((res) => {
            if (typeof res?.unreadCount === 'number') {
              snap.setUnreadNotificationsCount(res.unreadCount);
            }
          })
          .catch(() => {
            // Best-effort sync on page exit; next fetch will reconcile.
          });
      });
    };
  }, [customerUser, setUnreadNotificationsCount]);

  // Close row options menu on outside click or Escape
  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuId]);

  const showTransientError = (msg: string) => {
    setError(msg);
  };

  function handleMarkRead(id: string) {
    const target = notifications.find((item) => String(item.id) === String(id));
    if (!target || target.isRead || inFlightReadIdsRef.current.has(id)) return;

    inFlightReadIdsRef.current.add(id);
    setOpenMenuId(null);
    setError(null);

    // Cancel any in-flight list fetch so it cannot overwrite the optimistic update
    void queryClient.cancelQueries({ queryKey: notifKey });

    // 1. Instant optimistic UI & header badge update
    queryClient.setQueryData<NotificationsCacheShape>(notifKey, (prev) => {
      if (!prev) return prev;
      const nextList = (prev.notifications || []).map((n) =>
        String(n.id) === String(id) ? { ...n, isRead: true } : n
      );
      const nextUnread = Math.max(
        0,
        typeof prev.unreadCount === 'number'
          ? prev.unreadCount - 1
          : nextList.filter((n) => !n.isRead && n.type !== 'DIRECT_MESSAGE').length
      );
      return { ...prev, notifications: nextList, unreadCount: nextUnread };
    });
    adjustUnreadNotifications(-1);

    // 2. Background API sync with rollback on failure (404 cleans up stale ghost item)
    platformOpsService
      .markNotificationRead(id, 'customer')
      .then((res) => {
        if (hasLeftPageRef.current) return;
        if (typeof res?.unreadCount === 'number') {
          queryClient.setQueryData<NotificationsCacheShape>(notifKey, (prev) =>
            prev ? { ...prev, unreadCount: res.unreadCount } : prev
          );
        }
      })
      .catch((err) => {
        if (isNotFoundError(err)) {
          const targetId = String(id);
          markNotificationDeleted(targetId);
          void queryClient.cancelQueries({ queryKey: ['notifications'] });
          queryClient.setQueriesData<NotificationsCacheShape>(
            { queryKey: ['notifications'] },
            (prev) => {
              if (!prev) return prev;
              const nextList = (prev.notifications || []).filter(
                (n) => getNotificationId(n) !== targetId
              );
              return { ...prev, notifications: nextList };
            }
          );
          return;
        }
        queryClient.setQueryData<NotificationsCacheShape>(notifKey, (prev) => {
          if (!prev) return prev;
          const restored = (prev.notifications || []).map((n) =>
            String(n.id) === String(id) ? { ...n, isRead: false } : n
          );
          const nextUnread =
            typeof prev.unreadCount === 'number'
              ? prev.unreadCount + 1
              : restored.filter((n) => !n.isRead && n.type !== 'DIRECT_MESSAGE').length;
          return { ...prev, notifications: restored, unreadCount: nextUnread };
        });
        adjustUnreadNotifications(1);
        showTransientError(extractApiError(err, 'Unable to mark notification as read.'));
      })
      .finally(() => {
        inFlightReadIdsRef.current.delete(id);
      });
  }

  function handleNotificationClick(n: NotificationData) {
    setOpenMenuId(null);
    // Mark ONLY this opened notification as read instantly (never mark unopened ones)
    if (!n.isRead && !inFlightReadIdsRef.current.has(n.id)) {
      handleMarkRead(n.id);
    }
    const target = resolveNotificationTarget(n, 'customer');
    navigate(target);
  }

  function applyLocalFollowRequestStatus(
    notifId: string,
    requesterId: string,
    status: FollowRequestState,
    wasUnread: boolean
  ) {
    const statusMessage =
      status === 'ACCEPTED'
        ? isHi
          ? 'फ़ॉलो अनुरोध स्वीकार किया गया।'
          : 'You accepted this follow request.'
        : status === 'REJECTED'
          ? isHi
            ? 'फ़ॉलो अनुरोध अस्वीकार किया गया।'
            : 'Follow request rejected.'
          : isHi
            ? 'अनुरोध रद्द किया गया।'
            : 'This follow request was cancelled.';

    queryClient.setQueriesData<NotificationsCacheShape>(
      { queryKey: ['notifications'] },
      (prev) => {
        if (!prev) return prev;
        const nextList = (prev.notifications || []).map((item) => {
          const sameNotif = getNotificationId(item) === notifId;
          const sameRequester =
            requesterId &&
            isFollowRequestNotification(item) &&
            getFollowRequestRequesterId(item) === requesterId &&
            getFollowRequestStatus(item) === 'PENDING';
          if (!sameNotif && !sameRequester) return item;
          return {
            ...item,
            isRead: true,
            message: statusMessage,
            metadata: {
              ...(item.metadata || {}),
              requestStatus: status,
              respondedAt: new Date().toISOString(),
            },
          };
        });
        const nextUnread = wasUnread
          ? Math.max(0, (prev.unreadCount ?? 1) - 1)
          : prev.unreadCount;
        return { ...prev, notifications: nextList, unreadCount: nextUnread };
      }
    );
    if (wasUnread) {
      adjustUnreadNotifications(-1);
    }
  }

  async function handleRespondFollowRequest(
    n: NotificationData,
    action: 'ACCEPT' | 'REJECT'
  ) {
    const notifId = getNotificationId(n);
    const requesterId = getFollowRequestRequesterId(n);
    if (!requesterId || followActionBusy[notifId]) return;

    setFollowActionBusy((prev) => ({ ...prev, [notifId]: action }));
    setError(null);
    setSuccess(null);

    try {
      await communityService.respondFollowRequest(requesterId, action);
      const nextStatus: FollowRequestState = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
      applyLocalFollowRequestStatus(notifId, requesterId, nextStatus, !n.isRead);
      void queryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      setSuccess(
        action === 'ACCEPT'
          ? isHi
            ? 'फ़ॉलो अनुरोध स्वीकार किया गया।'
            : 'Follow request accepted.'
          : isHi
            ? 'फ़ॉलो अनुरोध अस्वीकार किया गया।'
            : 'Follow request rejected.'
      );
      window.setTimeout(() => setSuccess(null), 2500);
    } catch (err) {
      const resp =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { status?: number; data?: { currentStatus?: string; message?: string } } }).response
          : undefined;
      if (resp?.status === 409 || resp?.status === 404) {
        const rawStatus = String(resp.data?.currentStatus || '').toUpperCase();
        const resolvedStatus: FollowRequestState =
          rawStatus === 'ACCEPTED' || rawStatus === 'REJECTED' || rawStatus === 'CANCELLED'
            ? rawStatus
            : 'CANCELLED';
        applyLocalFollowRequestStatus(notifId, requesterId, resolvedStatus, !n.isRead);
        void queryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
        showTransientError(
          resp.data?.message ||
            (resolvedStatus === 'ACCEPTED'
              ? 'This request was already accepted.'
              : resolvedStatus === 'REJECTED'
                ? 'This request was already rejected.'
                : 'This follow request is no longer active.')
        );
      } else {
        showTransientError(extractApiError(err, 'Unable to update follow request.'));
      }
    } finally {
      setFollowActionBusy((prev) => {
        const next = { ...prev };
        delete next[notifId];
        return next;
      });
    }
  }

  async function handleMarkAllRead() {
    const unreadItems = notifications.filter((n) => !n.isRead);
    if (unreadItems.length === 0) return;

    const previousData = queryClient.getQueryData<NotificationsCacheShape>(notifKey);
    const prevUnreadDelta = unreadItems.length;
    setError(null);

    void queryClient.cancelQueries({ queryKey: notifKey });

    queryClient.setQueryData<NotificationsCacheShape>(notifKey, (prev) =>
      prev
        ? {
            ...prev,
            unreadCount: 0,
            notifications: (prev.notifications || []).map((n) => ({ ...n, isRead: true })),
          }
        : prev
    );
    adjustUnreadNotifications(-prevUnreadDelta);

    try {
      const res = await platformOpsService.markAllNotificationsRead('customer');
      if (typeof res?.unreadCount === 'number') {
        setUnreadNotificationsCount(res.unreadCount);
      } else {
        void refreshNotifications();
      }
      setSuccess(isHi ? 'सभी सूचनाएं पढ़ी हुई मार्क की गईं।' : 'All notifications marked as read.');
      window.setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      if (previousData) {
        queryClient.setQueryData(notifKey, previousData);
      }
      adjustUnreadNotifications(prevUnreadDelta);
      showTransientError(extractApiError(err, 'Unable to mark notifications as read.'));
    }
  }

  function handleDeleteNotification(id: string) {
    const targetId = String(id);
    if (inFlightDeleteIdsRef.current.has(targetId)) return;
    const cached = queryClient.getQueryData<NotificationsCacheShape>(notifKey);
    const list = cached?.notifications || notifications;
    const index = list.findIndex((n) => getNotificationId(n) === targetId);
    const removedItem =
      index !== -1
        ? list[index]
        : notifications.find((n) => getNotificationId(n) === targetId);
    if (!removedItem) return;

    inFlightDeleteIdsRef.current.add(targetId);
    markNotificationDeleted(targetId);
    setOpenMenuId(null);
    setError(null);

    // Cancel any in-flight GET /notifications so stale responses can never resurrect this item
    void queryClient.cancelQueries({ queryKey: ['notifications'] });

    // 1. Optimistic immediate removal across all notification caches + unread decrement if unread
    queryClient.setQueriesData<NotificationsCacheShape>(
      { queryKey: ['notifications'] },
      (prev) => {
        if (!prev) return prev;
        const nextList = (prev.notifications || []).filter(
          (n) => getNotificationId(n) !== targetId
        );
        const nextUnread = removedItem.isRead
          ? prev.unreadCount
          : Math.max(0, (prev.unreadCount ?? 1) - 1);
        return { ...prev, notifications: nextList, unreadCount: nextUnread };
      }
    );
    if (!removedItem.isRead) {
      adjustUnreadNotifications(-1);
    }

    // 2. Background API delete — treat 404 as already deleted, roll back only on real errors
    platformOpsService
      .deleteNotification(targetId, 'customer')
      .then((res) => {
        queryClient.setQueriesData<NotificationsCacheShape>(
          { queryKey: ['notifications'] },
          (prev) =>
            prev
              ? {
                  ...prev,
                  notifications: (prev.notifications || []).filter(
                    (n) => getNotificationId(n) !== targetId
                  ),
                  unreadCount:
                    typeof res?.unreadCount === 'number'
                      ? res.unreadCount
                      : prev.unreadCount,
                }
              : prev
        );
        if (typeof res?.unreadCount === 'number') {
          setUnreadNotificationsCount(res.unreadCount);
        }
      })
      .catch((err) => {
        if (isNotFoundError(err)) {
          // Already deleted on the server — keep permanently removed without surfacing an error
          markNotificationDeleted(targetId);
          queryClient.setQueriesData<NotificationsCacheShape>(
            { queryKey: ['notifications'] },
            (prev) => {
              if (!prev) return prev;
              const nextList = (prev.notifications || []).filter(
                (n) => getNotificationId(n) !== targetId
              );
              return { ...prev, notifications: nextList };
            }
          );
          return;
        }
        unmarkNotificationDeleted(targetId);
        queryClient.setQueryData<NotificationsCacheShape>(notifKey, (prev) => {
          if (!prev) {
            return {
              notifications: [removedItem],
              unreadCount: removedItem.isRead ? 0 : 1,
            };
          }
          const exists = (prev.notifications || []).some(
            (n) => getNotificationId(n) === targetId
          );
          if (exists) return prev;
          const nextList = [...(prev.notifications || [])];
          const insertAt = Math.min(index === -1 ? nextList.length : index, nextList.length);
          nextList.splice(insertAt, 0, removedItem);
          const nextUnread = removedItem.isRead
            ? prev.unreadCount
            : (prev.unreadCount ?? 0) + 1;
          return { ...prev, notifications: nextList, unreadCount: nextUnread };
        });
        if (!removedItem.isRead) {
          adjustUnreadNotifications(1);
        }
        showTransientError(
          extractApiError(err, 'Could not delete notification. It has been restored.')
        );
      })
      .finally(() => {
        inFlightDeleteIdsRef.current.delete(targetId);
      });
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filteredNotifications = useMemo(() => {
    if (category === 'all') return notifications;
    return notifications.filter((n) => classifyNotificationCategory(n) === category);
  }, [notifications, category]);

  const visibleNotifications = useMemo(
    () => filteredNotifications.slice(0, visibleCount),
    [filteredNotifications, visibleCount]
  );
  const hasMoreNotifications = filteredNotifications.length > visibleCount;

  useEffect(() => {
    setVisibleCount(12);
  }, [category]);

  useEffect(() => {
    if (!hasMoreNotifications) return;
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => prev + 12);
        }
      },
      { rootMargin: '220px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreNotifications, visibleNotifications.length]);

  const categoryTabs: Array<{
    id: NotificationCategory;
    label: string;
    icon: typeof Layers;
  }> = [
    { id: 'all', label: isHi ? 'सभी' : 'All', icon: Layers },
    { id: 'matches', label: isHi ? 'मैच' : 'Matches', icon: Trophy },
    { id: 'teams', label: isHi ? 'टीम और ID' : 'Teams & IDs', icon: Users },
    { id: 'social', label: isHi ? 'सोशल' : 'Social', icon: MessageCircle },
    { id: 'tournament', label: isHi ? 'टूर्नामेंट' : 'Tournament', icon: Calendar },
  ];

  const surface = isDarkArena
    ? 'bg-[#121927] border-white/10 text-slate-100'
    : 'bg-white border-slate-100 text-[#0B162B] shadow-[0_4px_20px_rgba(15,23,42,0.05)]';
  const muted = isDarkArena ? 'text-slate-400' : 'text-slate-500';

  if ((customerLoading && !customerUser) || loading) {
    return (
      <div className="w-full max-w-3xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-[14px] bg-orange-100/70 dark:bg-white/10 animate-pulse" />
          <div className="space-y-2 flex-1">
            <div className="h-5 w-40 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
            <div className="h-3.5 w-60 rounded bg-slate-100 dark:bg-white/5 animate-pulse" />
          </div>
        </div>
        <div className="flex gap-2 overflow-hidden">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-[64px] w-[76px] shrink-0 rounded-[16px] bg-slate-100 dark:bg-white/5 animate-pulse"
            />
          ))}
        </div>
        <div className={`rounded-[22px] border p-4 space-y-3 ${surface}`}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-[14px] bg-slate-100 dark:bg-white/10 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-white/10 animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-white/5 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!customerUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="Sign in for match notifications"
          description="Receive live kickoff alerts, match delay notices, and updates from teams, players, and tournaments you follow."
          action={
            <Link
              to="/login?next=/notifications"
              className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-bold transition-colors"
            >
              Sign In
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl lg:max-w-4xl mx-auto px-3.5 sm:px-6 py-3.5 sm:py-5 space-y-4">
      {/* Header matching attached reference */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
              isDarkArena
                ? 'bg-[#FF6B00]/15 text-[#FF8A3D]'
                : 'bg-[#FFF0E3] text-[#FF6B00]'
            }`}
          >
            <Bell className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h1
              className={`font-sans text-[20px] sm:text-[22px] font-extrabold tracking-tight leading-tight truncate ${
                isDarkArena ? 'text-white' : 'text-[#0B162B]'
              }`}
            >
              {t('notifications.title', 'Notifications')}
            </h1>
            <p className={`text-[12px] sm:text-[13px] truncate mt-0.5 ${muted}`}>
              {isHi
                ? 'रीयल-टाइम मैच, टीम और गतिविधि अलर्ट।'
                : 'Real-time match, team, and activity alerts.'}
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            title={isHi ? 'सभी पढ़ें' : 'Mark all as read'}
            className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11.5px] font-bold shrink-0 transition-all active:scale-[.96] cursor-pointer ${
              isDarkArena
                ? 'bg-white/10 text-white hover:bg-white/15'
                : 'bg-[#FFF0E3] text-[#EA580C] hover:bg-[#FFE3C7]'
            }`}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isHi ? 'सभी पढ़ें' : 'Mark all read'}</span>
            <span className="tabular-nums">{unreadCount}</span>
          </button>
        )}
      </div>

      <FeedbackBanner type="error" message={queryError} onDismiss={() => setError(null)} />
      {success && (
        <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />
      )}

      {/* Horizontal Category Filter Cards — fills width when space permits, smoothly scrolls on smaller screens */}
      <div
        role="tablist"
        aria-label="Notification categories"
        className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1 scroll-smooth touch-pan-x"
      >
        {categoryTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={(e) => {
                setCategory(tab.id);
                setOpenMenuId(null);
                scrollTabIntoSmartView(e.currentTarget);
              }}
              className={`flex-1 shrink-0 min-w-[88px] sm:min-w-[96px] rounded-[16px] px-3 py-2.5 border flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-[.97] cursor-pointer whitespace-nowrap ${
                isActive
                  ? isDarkArena
                    ? 'bg-[#FF6B00]/15 border-[#FF6B00]/55 text-[#FF8A3D]'
                    : 'bg-[#FFF4EA] border-[#FFB87A] text-[#EA580C] shadow-[0_2px_10px_rgba(255,107,0,0.08)]'
                  : isDarkArena
                    ? 'bg-[#121927] border-white/10 text-slate-300 hover:bg-white/5'
                    : 'bg-white border-slate-200/80 text-[#334155] hover:bg-slate-50 shadow-[0_1px_4px_rgba(15,23,42,0.03)]'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="text-[11px] sm:text-[11.5px] font-semibold leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Recent Notifications Card */}
      <section
        aria-label="Recent Notifications"
        className={`rounded-[22px] border overflow-visible ${surface}`}
      >
        <div
          className={`px-4 py-3.5 flex items-center justify-between gap-2 border-b ${
            isDarkArena ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          <p
            className={`text-[15px] font-bold tracking-tight ${
              isDarkArena ? 'text-white' : 'text-[#0B162B]'
            }`}
          >
            {isHi ? 'हाल की सूचनाएं' : 'Recent Notifications'}
          </p>
        </div>

        {visibleNotifications.length === 0 ? (
          <div className="p-8 sm:p-10 text-center space-y-2">
            <div
              className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                isDarkArena ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-400'
              }`}
            >
              <Bell className="w-5 h-5" />
            </div>
            <p className={`text-sm font-semibold ${isDarkArena ? 'text-slate-200' : 'text-slate-700'}`}>
              {isHi ? 'कोई सूचना नहीं है' : 'No notifications here'}
            </p>
            <p className={`text-xs ${muted}`}>
              {category === 'all'
                ? isHi
                  ? 'लाइव अलर्ट पाने के लिए टीम, खिलाड़ी या टूर्नामेंट फॉलो करें।'
                  : 'Follow teams, players, or tournaments to get live alerts.'
                : isHi
                  ? 'इस श्रेणी में अभी कोई सूचना नहीं है।'
                  : 'No alerts in this category yet.'}
            </p>
          </div>
        ) : (
          <div
            ref={menuContainerRef}
            className={`divide-y ${isDarkArena ? 'divide-white/[0.07]' : 'divide-slate-100'}`}
          >
            {visibleNotifications.map((n, idx) => {
              const visual = getNotificationVisual(n);
              const Icon = visual.icon;
              const isMenuOpen = openMenuId === n.id;
              const isFirst = idx === 0;
              const isLast = idx === visibleNotifications.length - 1;

              const isFollowReq = isFollowRequestNotification(n);
              const followReqStatus = isFollowReq ? getFollowRequestStatus(n) : 'PENDING';
              const notifId = getNotificationId(n);
              const busyAction = followActionBusy[notifId];
              const requesterAvatar =
                n.metadata?.requesterAvatarUrl || n.metadata?.actorAvatarUrl || '';
              const requesterName = n.metadata?.requesterName || n.metadata?.actorName || '';
              const requesterUsername =
                n.metadata?.requesterUsername || n.metadata?.actorUsername || '';
              const requesterIsVerified = n.metadata?.isVerified === 'true';
              const isMentionNotif = String(n.type || '').toUpperCase().includes('MENTION');
              const mentionThumb = n.metadata?.thumbnailUrl || '';

              return (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleNotificationClick(n);
                    }
                  }}
                  className={`relative px-3.5 sm:px-4 py-3.5 flex items-start justify-between gap-3 cursor-pointer transition-colors duration-200 ${
                    isLast ? 'rounded-b-[22px]' : ''
                  } ${
                    !n.isRead
                      ? isDarkArena
                        ? 'bg-[#FF6B00]/[0.09] hover:bg-[#FF6B00]/[0.14]'
                        : 'bg-[#FFF8F2] hover:bg-[#FFF2E5]'
                      : isDarkArena
                        ? 'bg-transparent hover:bg-white/[0.04]'
                        : 'bg-white hover:bg-slate-50/70'
                  } ${isFirst ? '' : ''}`}
                >
                  {/* Left Category Icon Badge or Requester/Mention Avatar */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {(isFollowReq || (isMentionNotif && requesterAvatar)) ? (
                      <AppImage
                        src={requesterAvatar || null}
                        name={requesterName || n.title}
                        alt={requesterName || n.title}
                        variant="avatar"
                        maxWidth={96}
                        showSkeleton={false}
                        className="w-11 h-11 rounded-full shrink-0 font-bold text-sm"
                        fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                      />
                    ) : (
                      <span
                        className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${
                          isDarkArena
                            ? `${visual.bgDark} ${visual.textDark}`
                            : `${visual.bgLight} ${visual.textLight}`
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {!n.isRead && (
                          <span
                            aria-label="Unread"
                            className="w-2 h-2 rounded-full bg-[#FF6B00] shrink-0 transition-opacity duration-200"
                          />
                        )}
                        <p
                          className={`text-[13.5px] sm:text-[14px] font-bold tracking-tight truncate ${
                            isDarkArena ? 'text-white' : 'text-[#0B162B]'
                          }`}
                        >
                          {isFollowReq && requesterName ? (
                            <span className="inline-flex items-center gap-1">
                              <span>{requesterName}</span>
                              {requesterIsVerified && (
                                <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                              )}
                              <span className={`font-normal ${muted}`}>
                                {isHi ? 'ने आपको फ़ॉलो करने का अनुरोध भेजा' : 'requested to follow you.'}
                              </span>
                            </span>
                          ) : (
                            n.title
                          )}
                        </p>
                      </div>
                      <p
                        className={`text-[12px] leading-snug line-clamp-2 mt-0.5 ${
                          isDarkArena ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {isFollowReq && followReqStatus === 'PENDING' && requesterUsername
                          ? `@${requesterUsername}`
                          : n.message}
                      </p>
                      <div
                        className={`mt-1 inline-flex items-center gap-1.5 text-[11px] tabular-nums ${muted}`}
                      >
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>{formatNotifTimestamp(n.createdAt)}</span>
                      </div>
                      {isMentionNotif && mentionThumb && (
                        <div className="mt-2 w-14 h-14 rounded-xl overflow-hidden bg-slate-900 border border-white/10">
                          <AppImage
                            src={mentionThumb}
                            alt="Content preview"
                            variant="post"
                            maxWidth={112}
                            showSkeleton={false}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      {isFollowReq && (
                        <div
                          className="mt-2.5 flex flex-wrap items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {followReqStatus === 'PENDING' ? (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() => void handleRespondFollowRequest(n, 'ACCEPT')}
                                className="min-h-[34px] px-3.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:brightness-105 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm shadow-orange-600/20 disabled:opacity-60 transition-all active:scale-[.97] cursor-pointer"
                              >
                                {busyAction === 'ACCEPT' ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>{isHi ? 'स्वीकार करें' : 'Accept'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() => void handleRespondFollowRequest(n, 'REJECT')}
                                className={`min-h-[34px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 transition-all active:scale-[.97] cursor-pointer ${
                                  isDarkArena
                                    ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {busyAction === 'REJECT' ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <X className="w-3.5 h-3.5" />
                                )}
                                <span>{isHi ? 'अस्वीकार करें' : 'Reject'}</span>
                              </button>
                            </>
                          ) : followReqStatus === 'ACCEPTED' ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                                isDarkArena
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                              <span>{isHi ? 'स्वीकार किया गया' : 'Accepted'}</span>
                            </span>
                          ) : followReqStatus === 'REJECTED' ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                                isDarkArena
                                  ? 'bg-white/10 text-slate-300'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                              }`}
                            >
                              <span>{isHi ? 'अस्वीकार किया गया' : 'Rejected'}</span>
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                                isDarkArena
                                  ? 'bg-white/10 text-slate-400'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              <span>{isHi ? 'अनुरोध रद्द किया गया' : 'Request cancelled'}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Actions: Soft Orange Open button + More Options (...) */}
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!isFollowReq && (
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        aria-label={isHi ? 'सूचना खोलें' : 'Open notification'}
                        title={isHi ? 'खोलें' : 'Open'}
                        className={`w-9 h-9 rounded-[12px] inline-flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                          isDarkArena
                            ? 'bg-[#FF6B00]/15 text-[#FF8A3D] hover:bg-[#FF6B00]/25'
                            : 'bg-[#FFF0E3] text-[#FF6B00] hover:bg-[#FFE3C7]'
                        }`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    )}

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setOpenMenuId((prev) => (prev === n.id ? null : n.id))}
                        aria-label={isHi ? 'और विकल्प' : 'More options'}
                        aria-expanded={isMenuOpen}
                        title={isHi ? 'विकल्प' : 'More options'}
                        className={`w-8 h-9 rounded-[10px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                          isDarkArena
                            ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                        }`}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {isMenuOpen && (
                        <div
                          role="menu"
                          className={`absolute right-0 top-full mt-1 w-40 rounded-xl border shadow-lg py-1 z-30 ${
                            isDarkArena
                              ? 'bg-[#161F31] border-white/15 text-slate-100'
                              : 'bg-white border-slate-200 text-slate-800'
                          }`}
                        >
                          {!n.isRead && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleMarkRead(n.id)}
                              className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                                isDarkArena ? 'hover:bg-white/10' : 'hover:bg-slate-50'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span>{isHi ? 'पढ़ा मार्क करें' : 'Mark as read'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleNotificationClick(n)}
                            className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                              isDarkArena ? 'hover:bg-white/10' : 'hover:bg-slate-50'
                            }`}
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#FF6B00]" />
                            <span>{isHi ? 'खोलें' : 'Open'}</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleDeleteNotification(n.id)}
                            className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 text-red-600 transition-colors cursor-pointer ${
                              isDarkArena ? 'text-red-400 hover:bg-red-500/15' : 'hover:bg-red-50'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isHi ? 'हटाएं' : 'Delete'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {hasMoreNotifications && (
              <div
                ref={loadMoreSentinelRef}
                className={`py-4 flex items-center justify-center gap-2 text-xs font-semibold ${muted}`}
              >
                <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />
                <span>{isHi ? 'और सूचनाएं लोड हो रही हैं...' : 'Loading more notifications...'}</span>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

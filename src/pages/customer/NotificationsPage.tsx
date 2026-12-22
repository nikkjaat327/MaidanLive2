import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck, ExternalLink, Settings, Trash2 } from 'lucide-react';
import { NotificationData, NotificationPreferences } from '../../types/index.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { resolveNotificationTarget } from '../../utils/notificationNav.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useNotificationsQuery } from '../../hooks/queries/useUserQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import {
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from '../../services/push/pushService.ts';

const DEFAULT_PREFS: NotificationPreferences = {
  matchStart: true,
  matchLive: true,
  matchDelayed: true,
  matchResumed: true,
  followedTeams: true,
  favoritePlayers: true,
  scoreUpdates: false,
  matchResults: true,
  tournamentUpdates: true,
  browserPushEnabled: true,
  socialFollows: true,
  socialLikes: true,
  socialComments: true,
  socialMentions: true,
  followedUserPosts: true,
  teamInvites: true,
  directMessages: true,
};

type FilterTab = 'all' | 'unread' | 'read';

function groupNotificationsByTime(list: NotificationData[]): Array<{
  label: 'Today' | 'This Week' | 'Earlier';
  items: NotificationData[];
}> {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;

  const today: NotificationData[] = [];
  const thisWeek: NotificationData[] = [];
  const earlier: NotificationData[] = [];

  for (const n of list) {
    const ts = new Date(n.createdAt).getTime();
    if (!Number.isFinite(ts) || ts >= startOfToday) {
      today.push(n);
    } else if (ts >= startOfWeek) {
      thisWeek.push(n);
    } else {
      earlier.push(n);
    }
  }

  const groups: Array<{ label: 'Today' | 'This Week' | 'Earlier'; items: NotificationData[] }> = [];
  if (today.length > 0) groups.push({ label: 'Today', items: today });
  if (thisWeek.length > 0) groups.push({ label: 'This Week', items: thisWeek });
  if (earlier.length > 0) groups.push({ label: 'Earlier', items: earlier });
  return groups;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { customerScope } = useViewerScope();
  const { t } = useLanguage();
  const { customerUser, customerLoading, refreshNotifications, updateCustomerUser } = useAuth();
  const notifQuery = useNotificationsQuery('customer', Boolean(customerUser));
  const notifications = useMemo(
    () => (notifQuery.data?.notifications || []).filter((n) => n.type !== 'DIRECT_MESSAGE'),
    [notifQuery.data?.notifications]
  );
  const loading = Boolean(customerUser) && notifQuery.isLoading && !notifQuery.data;
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    ...DEFAULT_PREFS,
    ...(customerUser?.notificationPreferences || {}),
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const queryError =
    error ||
    (notifQuery.isError
      ? extractApiError(notifQuery.error, 'Failed to load notifications.')
      : null);

  useScrollRestoration('notifications', { ready: !customerLoading && !loading });

  useEffect(() => {
    if (customerUser?.notificationPreferences) {
      setPrefs({ ...DEFAULT_PREFS, ...customerUser.notificationPreferences });
    }
  }, [customerUser?.notificationPreferences]);

  const notifKey = queryKeys.notifications('customer', customerScope);

  async function handleMarkRead(id: string) {
    try {
      await platformOpsService.markNotificationRead(id, 'customer');
      queryClient.setQueryData<{ notifications: NotificationData[]; unreadCount?: number }>(
        notifKey,
        (prev) =>
          prev
            ? {
                ...prev,
                notifications: (prev.notifications || []).map((n) =>
                  n.id === id ? { ...n, isRead: true } : n
                ),
              }
            : prev
      );
      refreshNotifications();
    } catch (err) {
      setError(extractApiError(err, 'Unable to mark notification as read.'));
    }
  }

  async function handleNotificationClick(n: NotificationData) {
    if (!n.isRead) {
      queryClient.setQueryData<{ notifications: NotificationData[]; unreadCount?: number }>(
        notifKey,
        (prev) =>
          prev
            ? {
                ...prev,
                notifications: (prev.notifications || []).map((item) =>
                  item.id === n.id ? { ...item, isRead: true } : item
                ),
              }
            : prev
      );
      platformOpsService
        .markNotificationRead(n.id, 'customer')
        .then(() => refreshNotifications())
        .catch(() => {});
    }
    const target = resolveNotificationTarget(n, 'customer');
    navigate(target);
  }

  async function handleMarkAllRead() {
    const previousData = queryClient.getQueryData<{
      notifications: NotificationData[];
      unreadCount?: number;
    }>(notifKey);

    queryClient.setQueryData<{ notifications: NotificationData[]; unreadCount?: number }>(
      notifKey,
      (prev) =>
        prev
          ? {
              ...prev,
              unreadCount: 0,
              notifications: (prev.notifications || []).map((n) => ({ ...n, isRead: true })),
            }
          : prev
    );

    try {
      await platformOpsService.markAllNotificationsRead('customer');
      refreshNotifications();
    } catch (err) {
      if (previousData) {
        queryClient.setQueryData(notifKey, previousData);
      }
      setError(extractApiError(err, 'Unable to mark notifications as read.'));
    }
  }

  async function handleDeleteNotification(id: string) {
    try {
      await platformOpsService.deleteNotification(id, 'customer');
      queryClient.setQueryData<{ notifications: NotificationData[]; unreadCount?: number }>(
        notifKey,
        (prev) =>
          prev
            ? {
                ...prev,
                notifications: (prev.notifications || []).filter((n) => n.id !== id),
              }
            : prev
      );
      refreshNotifications();
    } catch (err) {
      setError(extractApiError(err, 'Unable to remove notification.'));
    }
  }

  async function handleTogglePreference(key: keyof NotificationPreferences) {
    if (!customerUser) return;
    const nextVal = !prefs[key];

    if (key === 'browserPushEnabled') {
      try {
        setSavingPrefs(true);
        setError(null);
        if (nextVal) {
          const pushRes = await subscribeToWebPush();
          if (!pushRes.ok) {
            setError(pushRes.reason || 'Push notifications could not be enabled.');
            setSavingPrefs(false);
            return;
          }
        } else {
          await unsubscribeFromWebPush().catch(() => {});
        }
      } catch (err) {
        setError(extractApiError(err, 'Unable to update push notification subscription.'));
        setSavingPrefs(false);
        return;
      }
    }

    const updatedPrefs = { ...prefs, [key]: nextVal };
    try {
      setSavingPrefs(true);
      setError(null);
      const saved = await platformOpsService.updateNotificationPreferences(updatedPrefs);
      setPrefs({ ...DEFAULT_PREFS, ...saved });
      updateCustomerUser({ ...customerUser, notificationPreferences: saved });
      setSuccess(
        key === 'browserPushEnabled'
          ? nextVal
            ? 'Push notifications enabled for live alerts & messages.'
            : 'Push notifications disabled.'
          : 'Notification preferences updated.'
      );
      window.setTimeout(() => setSuccess(null), 2200);
    } catch (err) {
      setError(extractApiError(err, 'Failed to save preferences.'));
    } finally {
      setSavingPrefs(false);
    }
  }

  if (customerLoading || loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
          {t('notifications.loading')}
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
              to="/login"
              className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
            >
              Sign In
            </Link>
          }
        />
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visibleNotifications = notifications.filter((n) => {
    if (filterTab === 'unread') return !n.isRead;
    if (filterTab === 'read') return n.isRead;
    return true;
  });
  const groupedNotifications = groupNotificationsByTime(visibleNotifications);

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {t('notifications.title')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time match start, weather delay, followed team, and result alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>{t('notifications.markAllRead')} ({unreadCount})</span>
          </button>
        )}
      </div>

      <FeedbackBanner type="error" message={queryError} onDismiss={() => setError(null)} />
      {success && <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all' as const, label: `${t('updates.all')} (${notifications.length})` },
              { id: 'unread' as const, label: `Unread (${unreadCount})` },
              { id: 'read' as const, label: `Read (${notifications.length - unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  filterTab === tab.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {visibleNotifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {filterTab === 'unread'
                  ? 'You are all caught up — zero unread notifications.'
                  : 'No notifications yet. Follow teams, players, or tournaments for live alerts.'}
              </div>
            ) : (
              <div>
                {groupedNotifications.map((group) => (
                  <div key={group.label}>
                    <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {group.label}
                    </div>
                    <div className="divide-y divide-slate-100">
                      {group.items.map((n) => (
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
                          className={`p-4 flex items-start justify-between gap-3 cursor-pointer transition-colors hover:bg-slate-50 ${
                            !n.isRead ? 'bg-emerald-50/45' : 'bg-white'
                          }`}
                        >
                          <div className="min-w-0 space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              {!n.isRead && <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />}
                              <p className="text-sm font-bold text-slate-900">{n.title}</p>
                            </div>
                            <p className="text-xs text-slate-600">{n.message}</p>
                            <div className="flex items-center gap-3 text-[11px] text-slate-400">
                              <span>{new Date(n.createdAt).toLocaleString()}</span>
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <span>Open</span>
                                <ExternalLink className="w-3 h-3" />
                              </span>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-1.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => handleMarkRead(n.id)}
                                title="Mark as read"
                                className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                              >
                                <Check className="w-3 h-3" />
                                <span>Read</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteNotification(n.id)}
                              title="Delete notification"
                              aria-label="Delete notification"
                              className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Preferences Card */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <h2 className="font-sans text-[14.5px] sm:text-[15px] font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Settings className="w-4 h-4 text-emerald-600" />
            <span>Alert Preferences</span>
          </h2>
          <div className="space-y-2.5 text-xs">
            {[
              { key: 'matchLive' as const, label: 'Followed match goes LIVE' },
              { key: 'matchStart' as const, label: 'Upcoming match scheduled' },
              { key: 'matchDelayed' as const, label: 'Match delayed / weather alerts' },
              { key: 'matchResumed' as const, label: 'Match resumed alerts' },
              { key: 'matchResults' as const, label: 'Official match results' },
              { key: 'followedTeams' as const, label: 'Followed team updates' },
              { key: 'favoritePlayers' as const, label: 'Followed player updates' },
              { key: 'tournamentUpdates' as const, label: 'Tournament announcements' },
              { key: 'teamInvites' as const, label: 'Team squad invites & requests' },
              { key: 'socialFollows' as const, label: 'New followers & follow-backs' },
              { key: 'followedUserPosts' as const, label: 'New updates from people you follow' },
              { key: 'socialComments' as const, label: 'Comments & replies on your posts' },
              { key: 'socialMentions' as const, label: '@username mentions' },
              { key: 'socialLikes' as const, label: 'Likes on your updates' },
              { key: 'browserPushEnabled' as const, label: 'Background push alerts (match start & DMs)' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 py-1 cursor-pointer"
              >
                <span className="text-slate-700 font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  disabled={savingPrefs}
                  checked={Boolean(prefs[item.key])}
                  onChange={() => handleTogglePreference(item.key)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

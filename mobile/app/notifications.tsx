import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  ExternalLink,
  Heart,
  Layers,
  LogIn,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { extractApiError, getStoredToken } from '../src/api/client';
import { getSocketClient } from '../src/socket/client';
import { COLORS } from '../src/theme/colors';
import {
  classifyNotificationCategory,
  getNotificationId,
  normalizeNotification,
  notificationsApi,
  resolveNotificationMobileRoute,
  type NotificationCategory,
  type NotificationData,
} from '../src/services/notificationsApi';

const CATEGORY_TABS: Array<{
  id: NotificationCategory;
  label: string;
  icon: typeof Layers;
}> = [
  { id: 'all', label: 'All', icon: Layers },
  { id: 'matches', label: 'Matches', icon: Trophy },
  { id: 'teams', label: 'Teams & IDs', icon: Users },
  { id: 'social', label: 'Social', icon: MessageCircle },
  { id: 'tournament', label: 'Tournament', icon: Calendar },
];

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object' || !('response' in err)) return false;
  const status = (err as { response?: { status?: number } }).response?.status;
  return status === 404;
}

function getNotificationVisual(n: NotificationData): {
  icon: typeof Bell;
  bg: string;
  tint: string;
} {
  const type = String(n.type || '').toUpperCase();
  const title = String(n.title || '').toLowerCase();
  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();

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
      bg: 'rgba(16,185,129,0.18)',
      tint: '#6EE7B7',
    };
  }

  if (type.includes('LIKE') || title.includes('liked')) {
    return {
      icon: Heart,
      bg: 'rgba(244,63,94,0.18)',
      tint: '#FDA4AF',
    };
  }

  const cat = classifyNotificationCategory(n);

  if (cat === 'tournament') {
    return {
      icon: Calendar,
      bg: 'rgba(14,165,233,0.18)',
      tint: '#7DD3FC',
    };
  }

  if (cat === 'teams') {
    return {
      icon: Users,
      bg: 'rgba(168,85,247,0.18)',
      tint: '#D8B4FE',
    };
  }

  if (cat === 'matches') {
    return {
      icon: Trophy,
      bg: COLORS.brandSoft,
      tint: COLORS.brand,
    };
  }

  if (type.includes('FOLLOW')) {
    return {
      icon: UserPlus,
      bg: 'rgba(99,102,241,0.18)',
      tint: '#A5B4FC',
    };
  }

  if (
    cat === 'social' ||
    type.includes('COMMENT') ||
    type.includes('REPLY') ||
    type.includes('MENTION')
  ) {
    return {
      icon: MessageCircle,
      bg: 'rgba(244,63,94,0.18)',
      tint: '#FDA4AF',
    };
  }

  return {
    icon: Bell,
    bg: COLORS.brandSoft,
    tint: COLORS.brand,
  };
}

function formatTimestamp(iso: string): string {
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

export default function NotificationsScreen() {
  const { user, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState<NotificationCategory>('all');
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [menuTarget, setMenuTarget] = useState<NotificationData | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const inFlightReadRef = useRef<Set<string>>(new Set());
  const inFlightDeleteRef = useRef<Set<string>>(new Set());
  const deletedIdsRef = useRef<Set<string>>(new Set());
  const notificationsRef = useRef<NotificationData[]>([]);
  notificationsRef.current = notifications;

  const loadNotifications = useCallback(async (isRefresh = false) => {
    if (!user) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await notificationsApi.list();
      const filtered = res.notifications.filter(
        (n) => n.type !== 'DIRECT_MESSAGE' && !deletedIdsRef.current.has(getNotificationId(n))
      );
      setNotifications(filtered);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications(false);
  }, [loadNotifications]);

  // Real-time Socket.IO listener for incoming notifications
  useEffect(() => {
    if (!user) return;
    const socket = getSocketClient();
    let active = true;

    const joinUserRoom = async () => {
      try {
        const token = await getStoredToken();
        if (active && token) {
          socket.emit('user:join', token);
        }
      } catch {
        // Ignore token lookup failures
      }
    };

    const onConnect = () => {
      void joinUserRoom();
    };

    const onNewNotification = (payload: { notification?: NotificationData } | NotificationData) => {
      const raw =
        payload && typeof payload === 'object' && 'notification' in payload
          ? payload.notification
          : (payload as NotificationData | undefined);
      if (!raw) return;
      const incoming = normalizeNotification(raw);
      if (!incoming.id || incoming.type === 'DIRECT_MESSAGE') return;
      if (deletedIdsRef.current.has(incoming.id)) return;

      setNotifications((prev) => {
        if (prev.some((item) => item.id === incoming.id)) return prev;
        return [incoming, ...prev];
      });
    };

    socket.on('connect', onConnect);
    socket.on('notification:new', onNewNotification);
    if (socket.connected) {
      void joinUserRoom();
    }

    return () => {
      active = false;
      socket.off('connect', onConnect);
      socket.off('notification:new', onNewNotification);
    };
  }, [user]);

  const showTransientSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => {
      setSuccess((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const handleMarkRead = useCallback(async (id: string) => {
    if (!id || inFlightReadRef.current.has(id)) return;
    const target = notificationsRef.current.find((n) => n.id === id);
    if (!target || target.isRead) return;

    inFlightReadRef.current.add(id);
    setError(null);
    setMenuTarget(null);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );

    try {
      await notificationsApi.markRead(id);
    } catch (err) {
      if (isNotFoundError(err)) {
        deletedIdsRef.current.add(id);
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      } else {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: false } : n))
        );
        setError(extractApiError(err, 'Unable to mark notification as read.'));
      }
    } finally {
      inFlightReadRef.current.delete(id);
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    const hasUnread = notifications.some((n) => !n.isRead);
    if (!hasUnread || markingAll) return;

    const snapshot = notifications;
    setMarkingAll(true);
    setError(null);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));

    try {
      await notificationsApi.markAllRead();
      showTransientSuccess('All notifications marked as read.');
    } catch (err) {
      setNotifications(snapshot);
      setError(extractApiError(err, 'Unable to mark notifications as read.'));
    } finally {
      setMarkingAll(false);
    }
  }, [notifications, markingAll]);

  const handleDelete = useCallback(async (item: NotificationData) => {
    const targetId = getNotificationId(item);
    if (!targetId || inFlightDeleteRef.current.has(targetId)) return;

    const removedIndex = notificationsRef.current.findIndex((n) => n.id === targetId);
    inFlightDeleteRef.current.add(targetId);
    deletedIdsRef.current.add(targetId);
    setMenuTarget(null);
    setError(null);
    setNotifications((prev) => prev.filter((n) => n.id !== targetId));

    try {
      await notificationsApi.remove(targetId);
    } catch (err) {
      if (isNotFoundError(err)) {
        return;
      }
      deletedIdsRef.current.delete(targetId);
      setNotifications((prev) => {
        if (prev.some((n) => n.id === targetId)) return prev;
        const next = [...prev];
        const idx = removedIndex >= 0 ? Math.min(removedIndex, next.length) : next.length;
        next.splice(idx, 0, item);
        return next;
      });
      setError(extractApiError(err, 'Could not delete notification. It has been restored.'));
    } finally {
      inFlightDeleteRef.current.delete(targetId);
    }
  }, []);

  const handleOpenNotification = useCallback(
    (item: NotificationData) => {
      setMenuTarget(null);
      if (!item.isRead) {
        void handleMarkRead(item.id);
      }
      const route = resolveNotificationMobileRoute(item);
      if (route === '/notifications') return;
      router.push(route as never);
    },
    [handleMarkRead]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (category === 'all') return notifications;
    return notifications.filter((n) => classifyNotificationCategory(n) === category);
  }, [notifications, category]);

  const visibleNotifications = useMemo(() => {
    if (showAll) return filteredNotifications;
    return filteredNotifications.slice(0, 10);
  }, [filteredNotifications, showAll]);

  if (authLoading || (user && loading && !refreshing && notifications.length === 0)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={COLORS.brand} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.guestWrap}>
        <View style={styles.guestCard}>
          <View style={styles.guestIcon}>
            <Bell size={26} color={COLORS.brand} />
          </View>
          <Text style={styles.guestTitle}>Sign in for match notifications</Text>
          <Text style={styles.guestDesc}>
            Receive live kickoff alerts, match delay notices, and updates from teams,
            players, and tournaments you follow.
          </Text>
          <Pressable
            onPress={() => router.push('/login')}
            style={styles.primaryBtn}
          >
            <LogIn size={16} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/register')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Create Account</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={visibleNotifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadNotifications(true)}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Top summary header */}
            <View style={styles.topRow}>
              <View style={styles.topLeft}>
                <View style={styles.bellBadge}>
                  <Bell size={20} color={COLORS.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heading}>Notifications</Text>
                  <Text style={styles.subheading} numberOfLines={1}>
                    Real-time match, team, and activity alerts.
                  </Text>
                </View>
              </View>

              {unreadCount > 0 ? (
                <Pressable
                  onPress={() => void handleMarkAllRead()}
                  disabled={markingAll}
                  style={[styles.markAllBtn, markingAll && { opacity: 0.6 }]}
                >
                  <CheckCheck size={14} color={COLORS.brand} />
                  <Text style={styles.markAllText}>Read all</Text>
                  <Text style={styles.markAllCount}>{unreadCount}</Text>
                </Pressable>
              ) : null}
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable onPress={() => void loadNotifications(false)} hitSlop={8}>
                  <Text style={styles.retryLink}>Retry</Text>
                </Pressable>
              </View>
            ) : null}

            {success ? (
              <View style={styles.successBanner}>
                <Text style={styles.successText}>{success}</Text>
              </View>
            ) : null}

            {/* Horizontal category filter cards */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabsRow}
            >
              {CATEGORY_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = category === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => {
                      setCategory(tab.id);
                      setMenuTarget(null);
                    }}
                    style={[styles.tabCard, active && styles.tabCardActive]}
                  >
                    <Icon
                      size={18}
                      color={active ? COLORS.brand : COLORS.textSecondary}
                    />
                    <Text
                      style={[styles.tabLabel, active && styles.tabLabelActive]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Section bar */}
            <View style={styles.sectionBar}>
              <Text style={styles.sectionTitle}>Recent Notifications</Text>
              {filteredNotifications.length > 10 || category !== 'all' ? (
                <Pressable
                  onPress={() => {
                    if (category !== 'all') {
                      setCategory('all');
                      setShowAll(true);
                    } else {
                      setShowAll((v) => !v);
                    }
                  }}
                  style={styles.viewAllBtn}
                  hitSlop={8}
                >
                  <Text style={styles.viewAllText}>
                    {showAll && category === 'all' ? 'Show Less' : 'View All'}
                  </Text>
                  <ArrowRight size={13} color={COLORS.brand} />
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item, index }) => {
          const visual = getNotificationVisual(item);
          const Icon = visual.icon;
          const isFirst = index === 0;
          const isLast = index === visibleNotifications.length - 1;

          return (
            <Pressable
              onPress={() => handleOpenNotification(item)}
              style={[
                styles.notifRow,
                !item.isRead && styles.notifRowUnread,
                isFirst && styles.notifRowFirst,
                isLast && styles.notifRowLast,
                !isLast && styles.notifRowBorder,
              ]}
            >
              <View style={[styles.iconBadge, { backgroundColor: visual.bg }]}>
                <Icon size={20} color={visual.tint} />
              </View>

              <View style={styles.notifBody}>
                <View style={styles.titleRow}>
                  {!item.isRead ? <View style={styles.unreadDot} /> : null}
                  <Text style={styles.notifTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                </View>
                <Text style={styles.notifMsg} numberOfLines={2}>
                  {item.message}
                </Text>
                <View style={styles.timeRow}>
                  <Calendar size={11} color={COLORS.textMuted} />
                  <Text style={styles.timeText}>{formatTimestamp(item.createdAt)}</Text>
                </View>
              </View>

              <View style={styles.rowActions}>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    handleOpenNotification(item);
                  }}
                  hitSlop={6}
                  style={styles.openBtn}
                >
                  <ExternalLink size={15} color={COLORS.brand} />
                </Pressable>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setMenuTarget(item);
                  }}
                  hitSlop={6}
                  style={styles.moreBtn}
                >
                  <MoreHorizontal size={17} color={COLORS.textSecondary} />
                </Pressable>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Bell size={22} color={COLORS.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No notifications here</Text>
            <Text style={styles.emptyDesc}>
              {category === 'all'
                ? 'Follow teams, players, or tournaments to get live alerts.'
                : 'No alerts in this category yet.'}
            </Text>
          </View>
        }
      />

      {/* Row options modal */}
      <Modal
        visible={Boolean(menuTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuTarget(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setMenuTarget(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle} numberOfLines={1}>
                {menuTarget?.title || 'Notification options'}
              </Text>
              <Pressable onPress={() => setMenuTarget(null)} hitSlop={8}>
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            {menuTarget && !menuTarget.isRead ? (
              <Pressable
                onPress={() => void handleMarkRead(menuTarget.id)}
                style={styles.sheetRow}
              >
                <Check size={18} color={COLORS.emerald} />
                <Text style={styles.sheetRowText}>Mark as read</Text>
              </Pressable>
            ) : null}

            {menuTarget ? (
              <Pressable
                onPress={() => handleOpenNotification(menuTarget)}
                style={styles.sheetRow}
              >
                <ExternalLink size={18} color={COLORS.brand} />
                <Text style={styles.sheetRowText}>Open</Text>
              </Pressable>
            ) : null}

            {menuTarget ? (
              <Pressable
                onPress={() => void handleDelete(menuTarget)}
                style={[styles.sheetRow, { borderBottomWidth: 0 }]}
              >
                <Trash2 size={18} color={COLORS.live} />
                <Text style={[styles.sheetRowText, { color: COLORS.live }]}>Delete</Text>
              </Pressable>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  listContent: {
    padding: 14,
    paddingBottom: 32,
  },
  guestWrap: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    padding: 20,
  },
  guestCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  guestIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  guestDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  headerBlock: {
    gap: 12,
    marginBottom: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  bellBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  subheading: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  markAllText: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
  },
  markAllCount: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    flex: 1,
  },
  retryLink: {
    color: COLORS.brand,
    fontSize: 12.5,
    fontWeight: '800',
  },
  successBanner: {
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  successText: {
    color: COLORS.emerald,
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  tabCard: {
    minWidth: 88,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  tabCardActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: 'rgba(255,107,0,0.55)',
  },
  tabLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  tabLabelActive: {
    color: COLORS.brand,
  },
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginTop: 4,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    color: COLORS.brand,
    fontSize: 12.5,
    fontWeight: '700',
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 13,
    backgroundColor: COLORS.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.border,
  },
  notifRowUnread: {
    backgroundColor: 'rgba(255,107,0,0.09)',
  },
  notifRowFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  notifRowLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  notifRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBody: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.brand,
  },
  notifTitle: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  notifMsg: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  timeText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreBtn: {
    width: 30,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  sheetTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  sheetRowText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
});

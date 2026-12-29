import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  UIManager,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  ExternalLink,
  Heart,
  Layers,
  LogIn,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Settings,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useToast } from '../src/context/ToastContext';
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
  type NotificationPreferences,
} from '../src/services/notificationsApi';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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

type PrefCategoryId = 'matches' | 'teams' | 'tournament' | 'social' | 'push';

interface AlertCategoryDef {
  id: PrefCategoryId;
  titleEn: string;
  titleHi: string;
  icon: typeof Trophy;
  tintBgDark: string;
  tintBgLight: string;
  tintColor: string;
  items: Array<{
    key: keyof NotificationPreferences;
    labelEn: string;
    labelHi: string;
  }>;
}

const ALERT_CATEGORIES: AlertCategoryDef[] = [
  {
    id: 'matches',
    titleEn: 'Match Alerts',
    titleHi: 'मैच अलर्ट',
    icon: Trophy,
    tintBgDark: 'rgba(255,107,0,0.16)',
    tintBgLight: '#FFF0E3',
    tintColor: '#FF6B00',
    items: [
      {
        key: 'matchLive',
        labelEn: 'Followed match goes LIVE',
        labelHi: 'फ़ॉलो किया गया मैच लाइव होने पर',
      },
      {
        key: 'matchStart',
        labelEn: 'Upcoming match scheduled',
        labelHi: 'आगामी मैच निर्धारित होने पर',
      },
      {
        key: 'matchDelayed',
        labelEn: 'Match delayed / weather alerts',
        labelHi: 'मैच देरी / मौसम अलर्ट',
      },
      {
        key: 'matchResumed',
        labelEn: 'Match resumed alerts',
        labelHi: 'मैच फिर शुरू होने का अलर्ट',
      },
      {
        key: 'matchResults',
        labelEn: 'Official match results',
        labelHi: 'आधिकारिक मैच परिणाम',
      },
      {
        key: 'scoreUpdates',
        labelEn: 'Live score updates',
        labelHi: 'लाइव स्कोर अपडेट',
      },
    ],
  },
  {
    id: 'teams',
    titleEn: 'Teams & Players',
    titleHi: 'टीम और खिलाड़ी',
    icon: Users,
    tintBgDark: 'rgba(16,185,129,0.16)',
    tintBgLight: '#E7FBEF',
    tintColor: '#059669',
    items: [
      {
        key: 'followedTeams',
        labelEn: 'Followed team updates',
        labelHi: 'फ़ॉलो की गई टीम के अपडेट',
      },
      {
        key: 'favoritePlayers',
        labelEn: 'Followed player updates',
        labelHi: 'फ़ॉलो किए गए खिलाड़ी के अपडेट',
      },
      {
        key: 'teamInvites',
        labelEn: 'Team squad invites and requests',
        labelHi: 'टीम स्क्वाड आमंत्रण और अनुरोध',
      },
    ],
  },
  {
    id: 'tournament',
    titleEn: 'Tournament & Announcements',
    titleHi: 'टूर्नामेंट और घोषणाएं',
    icon: Megaphone,
    tintBgDark: 'rgba(99,102,241,0.16)',
    tintBgLight: '#EEF2FF',
    tintColor: '#4F46E5',
    items: [
      {
        key: 'tournamentUpdates',
        labelEn: 'Tournament announcements & official updates',
        labelHi: 'टूर्नामेंट घोषणाएं और आधिकारिक अपडेट',
      },
    ],
  },
  {
    id: 'social',
    titleEn: 'Social & Activity',
    titleHi: 'सोशल और गतिविधि',
    icon: Heart,
    tintBgDark: 'rgba(244,63,94,0.16)',
    tintBgLight: '#FFEBF0',
    tintColor: '#E11D48',
    items: [
      {
        key: 'socialFollows',
        labelEn: 'New followers and follow-backs',
        labelHi: 'नए फ़ॉलोअर्स और फ़ॉलो-बैक',
      },
      {
        key: 'followedUserPosts',
        labelEn: 'New updates from people you follow',
        labelHi: 'जिन लोगों को आप फ़ॉलो करते हैं उनके नए अपडेट',
      },
      {
        key: 'socialComments',
        labelEn: 'Comments and replies on your posts',
        labelHi: 'आपकी पोस्ट पर कमेंट्स और रिप्लाई',
      },
      {
        key: 'socialMentions',
        labelEn: '@username mentions',
        labelHi: '@username मेंशन',
      },
      {
        key: 'socialLikes',
        labelEn: 'Likes on your updates',
        labelHi: 'आपके अपडेट पर लाइक्स',
      },
    ],
  },
  {
    id: 'push',
    titleEn: 'Push & Background Alerts',
    titleHi: 'पुश और बैकग्राउंड अलर्ट',
    icon: BellRing,
    tintBgDark: 'rgba(124,58,237,0.16)',
    tintBgLight: '#F2ECFF',
    tintColor: '#6D28D9',
    items: [
      {
        key: 'browserPushEnabled',
        labelEn: 'Background push alerts (match start and DMs)',
        labelHi: 'बैकग्राउंड पुश अलर्ट (मैच शुरुआत और डीएम)',
      },
    ],
  },
];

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
  const { user, loading: authLoading, setUser } = useAuth();
  const { colors, isDark } = useTheme();
  const { isHindi, tr } = useLanguage();
  const toast = useToast();

  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState<NotificationCategory>('all');
  const [showAll, setShowAll] = useState(false);
  const [menuTarget, setMenuTarget] = useState<NotificationData | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openPrefCategory, setOpenPrefCategory] = useState<PrefCategoryId | null>(null);
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    ...DEFAULT_PREFS,
    ...(user?.notificationPreferences || {}),
  });

  const prefsRef = useRef<NotificationPreferences>(prefs);
  prefsRef.current = prefs;
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const userRef = useRef(user);
  userRef.current = user;

  const inFlightReadRef = useRef<Set<string>>(new Set());
  const inFlightDeleteRef = useRef<Set<string>>(new Set());
  const deletedIdsRef = useRef<Set<string>>(new Set());
  const notificationsRef = useRef<NotificationData[]>([]);
  notificationsRef.current = notifications;

  useEffect(() => {
    if (user?.notificationPreferences) {
      const merged = { ...DEFAULT_PREFS, ...user.notificationPreferences };
      prefsRef.current = merged;
      setPrefs(merged);
    }
  }, [user?.notificationPreferences]);

  const loadNotifications = useCallback(async (isRefresh = false) => {
    if (!user) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await notificationsApi.list();
      const filtered = res.notifications.filter(
        (n) => n.type !== 'DIRECT_MESSAGE' && !deletedIdsRef.current.has(getNotificationId(n))
      );
      setNotifications(filtered);
    } catch (err) {
      toast.show(extractApiError(err, 'Failed to load notifications.'), 'error', 4000);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, toast]);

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

  const togglePrefCategory = useCallback((id: PrefCategoryId) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenPrefCategory((prev) => (prev === id ? null : id));
  }, []);

  const handleTogglePreference = useCallback(
    (key: keyof NotificationPreferences) => {
      if (!userRef.current) return;

      const prevValue = Boolean(prefsRef.current[key]);
      const nextValue = !prevValue;
      const optimisticPrefs: NotificationPreferences = {
        ...prefsRef.current,
        [key]: nextValue,
      };

      // Instant optimistic update
      prefsRef.current = optimisticPrefs;
      setPrefs(optimisticPrefs);

      saveQueueRef.current = saveQueueRef.current
        .then(async () => {
          const payloadToSave = { ...prefsRef.current, [key]: nextValue };
          const saved = await notificationsApi.updatePreferences(payloadToSave);
          const merged = { ...DEFAULT_PREFS, ...saved };
          prefsRef.current = merged;
          setPrefs(merged);
          if (userRef.current) {
            setUser({ ...userRef.current, notificationPreferences: saved });
          }
          toast.show(
            key === 'browserPushEnabled'
              ? nextValue
                ? tr('Push notifications enabled.', 'पुश नोटिफिकेशन चालू किए गए।')
                : tr('Push notifications disabled.', 'पुश नोटिफिकेशन बंद किए गए।')
              : tr('Alert preference saved.', 'अलर्ट प्राथमिकता सहेजी गई।'),
            'success',
            4000
          );
        })
        .catch((err) => {
          const reverted: NotificationPreferences = {
            ...prefsRef.current,
            [key]: prevValue,
          };
          prefsRef.current = reverted;
          setPrefs(reverted);
          toast.show(
            extractApiError(err, tr('Failed to save alert preference.', 'अलर्ट प्राथमिकता सहेजी नहीं जा सकी।')),
            'error',
            4000
          );
        });
    },
    [setUser, toast, tr]
  );

  const handleMarkRead = useCallback(async (id: string) => {
    if (!id || inFlightReadRef.current.has(id)) return;
    const target = notificationsRef.current.find((n) => n.id === id);
    if (!target || target.isRead) return;

    inFlightReadRef.current.add(id);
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
        toast.show(
          extractApiError(err, 'Unable to mark notification as read.'),
          'error',
          4000
        );
      }
    } finally {
      inFlightReadRef.current.delete(id);
    }
  }, [toast]);

  const handleMarkAllRead = useCallback(async () => {
    const hasUnread = notifications.some((n) => !n.isRead);
    if (!hasUnread || markingAll) return;

    const snapshot = notifications;
    setMarkingAll(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));

    try {
      await notificationsApi.markAllRead();
      toast.show(
        tr('All notifications marked as read.', 'सभी नोटिफिकेशन पढ़े हुए चिह्नित किए गए।'),
        'success',
        4000
      );
    } catch (err) {
      setNotifications(snapshot);
      toast.show(
        extractApiError(err, 'Unable to mark notifications as read.'),
        'error',
        4000
      );
    } finally {
      setMarkingAll(false);
    }
  }, [notifications, markingAll, toast, tr]);

  const handleDelete = useCallback(async (item: NotificationData) => {
    const targetId = getNotificationId(item);
    if (!targetId || inFlightDeleteRef.current.has(targetId)) return;

    const removedIndex = notificationsRef.current.findIndex((n) => n.id === targetId);
    inFlightDeleteRef.current.add(targetId);
    deletedIdsRef.current.add(targetId);
    setMenuTarget(null);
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
      toast.show(
        extractApiError(err, 'Could not delete notification. It has been restored.'),
        'error',
        4000
      );
    } finally {
      inFlightDeleteRef.current.delete(targetId);
    }
  }, [toast]);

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
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={visibleNotifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadNotifications(true)}
            tintColor={colors.brand}
            colors={[colors.brand]}
            progressBackgroundColor={colors.surface}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Top summary header — exact wording preserved */}
            <View style={styles.topRow}>
              <View style={styles.topLeft}>
                <View style={styles.bellBadge}>
                  <Bell size={20} color={COLORS.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heading, { color: colors.text }]}>Notifications</Text>
                  <Text style={[styles.subheading, { color: colors.textSecondary }]} numberOfLines={2}>
                    Real-time match, team, and activity alerts.
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {unreadCount > 0 ? (
                  <Pressable
                    onPress={() => void handleMarkAllRead()}
                    disabled={markingAll}
                    style={[styles.markAllBtn, markingAll && { opacity: 0.6 }]}
                  >
                    <CheckCheck size={14} color={COLORS.brand} />
                    <Text style={styles.markAllText}>{tr('Read all', 'सब पढ़ें')}</Text>
                    <Text style={[styles.markAllCount, { color: colors.text }]}>{unreadCount}</Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setSettingsOpen((v) => !v);
                  }}
                  style={[
                    styles.settingsIconBtn,
                    {
                      backgroundColor: settingsOpen ? COLORS.brandSoft : colors.surface,
                      borderColor: settingsOpen ? 'rgba(255,107,0,0.45)' : colors.border,
                    },
                  ]}
                  hitSlop={6}
                  accessibilityLabel={tr('Alert preferences', 'अलर्ट प्राथमिकताएं')}
                >
                  <Settings size={17} color={settingsOpen ? COLORS.brand : colors.textSecondary} />
                </Pressable>
              </View>
            </View>

            {/* Collapsible Alert Preferences — all 5 web categories & 16 switches */}
            {settingsOpen ? (
              <View
                style={[
                  styles.prefsCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.prefsHeaderRow}>
                  <Text style={[styles.prefsTitle, { color: colors.text }]}>
                    {tr('Alert Preferences', 'अलर्ट प्राथमिकताएं')}
                  </Text>
                  <Pressable
                    onPress={() => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      setSettingsOpen(false);
                    }}
                    hitSlop={8}
                  >
                    <X size={16} color={colors.textSecondary} />
                  </Pressable>
                </View>

                {ALERT_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isOpen = openPrefCategory === cat.id;
                  const enabledCount = cat.items.filter((i) => Boolean(prefs[i.key])).length;

                  return (
                    <View
                      key={cat.id}
                      style={[
                        styles.prefCatBox,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F7F9FC',
                          borderColor: isDark ? 'rgba(255,255,255,0.08)' : colors.border,
                        },
                      ]}
                    >
                      <Pressable
                        onPress={() => togglePrefCategory(cat.id)}
                        style={styles.prefCatHeader}
                      >
                        <View style={styles.prefCatLeft}>
                          <View
                            style={[
                              styles.prefCatIcon,
                              { backgroundColor: isDark ? cat.tintBgDark : cat.tintBgLight },
                            ]}
                          >
                            <Icon size={16} color={cat.tintColor} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[styles.prefCatTitle, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {isHindi ? cat.titleHi : cat.titleEn}
                            </Text>
                            <Text style={[styles.prefCatSub, { color: colors.textMuted }]}>
                              {enabledCount}/{cat.items.length} {tr('enabled', 'चालू')}
                            </Text>
                          </View>
                        </View>
                        <ChevronDown
                          size={16}
                          color={colors.textSecondary}
                          style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}
                        />
                      </Pressable>

                      {isOpen ? (
                        <View
                          style={[
                            styles.prefItemsWrap,
                            {
                              borderTopColor: isDark
                                ? 'rgba(255,255,255,0.08)'
                                : colors.border,
                            },
                          ]}
                        >
                          {cat.items.map((item) => {
                            const checked = Boolean(prefs[item.key]);
                            return (
                              <Pressable
                                key={item.key}
                                onPress={() => handleTogglePreference(item.key)}
                                style={styles.prefItemRow}
                              >
                                <Text
                                  style={[styles.prefItemLabel, { color: colors.textBody }]}
                                >
                                  {isHindi ? item.labelHi : item.labelEn}
                                </Text>
                                <Switch
                                  value={checked}
                                  onValueChange={() => handleTogglePreference(item.key)}
                                  trackColor={{
                                    false: isDark ? '#475569' : '#CBD5E1',
                                    true: '#FF6B00',
                                  }}
                                  thumbColor="#FFFFFF"
                                />
                              </Pressable>
                            );
                          })}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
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
  settingsIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  prefsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingBottom: 2,
  },
  prefsTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  prefCatBox: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  prefCatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  prefCatLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prefCatIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefCatTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  prefCatSub: {
    fontSize: 11,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  prefItemsWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    paddingVertical: 6,
    gap: 2,
  },
  prefItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  prefItemLabel: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 17,
  },
});

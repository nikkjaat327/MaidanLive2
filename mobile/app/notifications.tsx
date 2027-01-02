import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { router, Stack } from 'expo-router';
import {
  AlarmClock,
  AtSign,
  BadgeCheck,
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
import { useTheme, type ThemePalette } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useToast } from '../src/context/ToastContext';
import { extractApiError, getStoredToken, resolveApiMediaUrl } from '../src/api/client';
import { CachedImage } from '../src/components/common/CachedImage';
import { getSocketClient } from '../src/socket/client';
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
import {
  registerExpoPushToken,
  unregisterExpoPushToken,
} from '../src/services/pushService';
import { communityApi } from '../src/services/communityApi';
import { isNoteReminderExpired, notesApi } from '../src/services/notesApi';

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

function getNotificationVisual(
  n: NotificationData,
  colors: ThemePalette,
  isDark: boolean
): {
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
      bg: isDark ? 'rgba(16,185,129,0.18)' : '#DCFCE7',
      tint: isDark ? '#6EE7B7' : '#059669',
    };
  }

  if (type.startsWith('NOTE_REMINDER_')) {
    return {
      icon: AlarmClock,
      bg: isDark ? 'rgba(255,107,0,0.20)' : '#FFF0E3',
      tint: colors.brand,
    };
  }

  if (type.includes('LIKE') || title.includes('liked')) {
    return {
      icon: Heart,
      bg: isDark ? 'rgba(244,63,94,0.18)' : '#FFE4E6',
      tint: isDark ? '#FDA4AF' : '#E11D48',
    };
  }

  const cat = classifyNotificationCategory(n);

  if (cat === 'tournament') {
    return {
      icon: Calendar,
      bg: isDark ? 'rgba(14,165,233,0.18)' : '#E0F2FE',
      tint: isDark ? '#7DD3FC' : '#0284C7',
    };
  }

  if (cat === 'teams') {
    return {
      icon: Users,
      bg: isDark ? 'rgba(168,85,247,0.18)' : '#F3E8FF',
      tint: isDark ? '#D8B4FE' : '#7C3AED',
    };
  }

  if (cat === 'matches') {
    return {
      icon: Trophy,
      bg: colors.brandSoft,
      tint: colors.brand,
    };
  }

  if (type.includes('FOLLOW')) {
    return {
      icon: UserPlus,
      bg: isDark ? 'rgba(99,102,241,0.18)' : '#EEF2FF',
      tint: isDark ? '#A5B4FC' : '#4F46E5',
    };
  }

  if (type.includes('MENTION')) {
    return {
      icon: AtSign,
      bg: colors.brandSoft,
      tint: colors.brand,
    };
  }

  if (
    cat === 'social' ||
    type.includes('COMMENT') ||
    type.includes('REPLY')
  ) {
    return {
      icon: MessageCircle,
      bg: isDark ? 'rgba(244,63,94,0.18)' : '#FFE4E6',
      tint: isDark ? '#FDA4AF' : '#E11D48',
    };
  }

  return {
    icon: Bell,
    bg: colors.brandSoft,
    tint: colors.brand,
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

type FollowReqState = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

function isFollowRequestNotification(n: NotificationData): boolean {
  const type = String(n.type || '').toUpperCase();
  if (type === 'FOLLOW_REQUEST') return true;
  if (type === 'NEW_FOLLOWER') {
    return String(n.title || '').toLowerCase().includes('requested to follow');
  }
  return false;
}

function getFollowRequestStatus(n: NotificationData): FollowReqState {
  const raw = String(n.metadata?.requestStatus || 'PENDING').toUpperCase();
  if (raw === 'ACCEPTED' || raw === 'REJECTED' || raw === 'CANCELLED') return raw;
  return 'PENDING';
}

function getFollowRequestRequesterId(n: NotificationData): string {
  return String(n.metadata?.requesterId || n.entityId || '').trim();
}

type NoteInviteState = 'PENDING' | 'APPROVED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED';

function isNoteReminderInviteNotification(n: NotificationData): boolean {
  return String(n.type || '').toUpperCase() === 'NOTE_REMINDER_INVITE';
}

function getNoteReminderId(n: NotificationData): string {
  return String(n.metadata?.noteId || n.entityId || '').trim();
}

function getNoteInviteStatus(n: NotificationData): NoteInviteState {
  const raw = String(n.metadata?.requestStatus || 'PENDING').toUpperCase();
  if (raw === 'APPROVED' || raw === 'DECLINED' || raw === 'CANCELLED' || raw === 'EXPIRED') {
    return raw;
  }
  if (isNoteReminderExpired(n.metadata?.reminderAt)) {
    return 'EXPIRED';
  }
  return 'PENDING';
}

function formatAccurateReminderLocal(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

interface PrefAccordionProps {
  cat: AlertCategoryDef;
  isOpen: boolean;
  onToggle: () => void;
  prefs: NotificationPreferences;
  onTogglePref: (key: keyof NotificationPreferences) => void;
  colors: ThemePalette;
  isDark: boolean;
  isHindi: boolean;
  tr: (en: string, hi: string) => string;
}

function PrefAccordion({
  cat,
  isOpen,
  onToggle,
  prefs,
  onTogglePref,
  colors,
  isDark,
  isHindi,
  tr,
}: PrefAccordionProps) {
  const Icon = cat.icon;
  const enabledCount = cat.items.filter((i) => Boolean(prefs[i.key])).length;
  const estimatedHeight = cat.items.length * 48 + 16;
  const progress = useRef(new Animated.Value(isOpen ? 1 : 0)).current;
  const [contentHeight, setContentHeight] = useState(estimatedHeight);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: isOpen ? 1 : 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isOpen, progress]);

  const maxHeight = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(contentHeight, estimatedHeight)],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.3, 1],
    outputRange: [0, 0.35, 1],
  });

  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View
      style={[
        styles.prefCatBox,
        {
          backgroundColor: isDark ? colors.surfaceElevated : colors.surfaceMuted,
          borderColor: isOpen ? colors.brandBorder : colors.border,
        },
      ]}
    >
      <Pressable
        onPress={onToggle}
        style={styles.prefCatHeader}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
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
            <Text style={[styles.prefCatSub, { color: colors.muted }]}>
              {enabledCount}/{cat.items.length} {tr('enabled', 'चालू')}
            </Text>
          </View>
        </View>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <ChevronDown size={17} color={isOpen ? colors.brand : colors.muted} />
        </Animated.View>
      </Pressable>

      <Animated.View
        style={{
          maxHeight,
          opacity,
          overflow: 'hidden',
        }}
        pointerEvents={isOpen ? 'auto' : 'none'}
      >
        <View
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - contentHeight) > 2) {
              setContentHeight(h);
            }
          }}
          style={[
            styles.prefItemsWrap,
            { borderTopColor: colors.border },
          ]}
        >
          {cat.items.map((item) => {
            const checked = Boolean(prefs[item.key]);
            return (
              <Pressable
                key={item.key}
                onPress={() => onTogglePref(item.key)}
                style={styles.prefItemRow}
              >
                <Text
                  style={[styles.prefItemLabel, { color: colors.textBody }]}
                >
                  {isHindi ? item.labelHi : item.labelEn}
                </Text>
                <Switch
                  value={checked}
                  onValueChange={() => onTogglePref(item.key)}
                  trackColor={{
                    false: isDark ? '#475569' : '#CBD5E1',
                    true: colors.brand,
                  }}
                  thumbColor={colors.white}
                />
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}

export default function NotificationsScreen() {
  const { user, loading: authLoading, setUser } = useAuth();
  const { colors, isDark } = useTheme();
  const { isHi: isHindi, tr } = useLanguage();
  const toast = useToast();

  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState<NotificationCategory>('all');
  const [visibleCount, setVisibleCount] = useState(12);
  const [menuTarget, setMenuTarget] = useState<NotificationData | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [followActionBusy, setFollowActionBusy] = useState<
    Record<string, 'ACCEPT' | 'REJECT' | undefined>
  >({});
  const [noteActionBusy, setNoteActionBusy] = useState<
    Record<string, 'approve' | 'decline' | undefined>
  >({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openPrefCategory, setOpenPrefCategory] = useState<PrefCategoryId | null>('matches');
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

  const tabScrollRef = useRef<ScrollView>(null);
  const tabScrollWidthRef = useRef(0);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});

  const scrollTabIntoView = useCallback((tabId: NotificationCategory) => {
    const layout = tabLayoutsRef.current[tabId];
    if (!layout || !tabScrollRef.current) return;
    const viewport = tabScrollWidthRef.current || 320;
    const targetX = Math.max(0, layout.x - viewport / 2 + layout.width / 2);
    tabScrollRef.current.scrollTo({ x: targetX, animated: true });
  }, []);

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
      toast.showToast(extractApiError(err, 'Failed to load notifications.'), 'err', 4000);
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

    const onNotificationUpdated = (payload: {
      notificationId?: string;
      requesterId?: string;
      entityType?: string;
      entityId?: string;
      metadata?: Record<string, string>;
      isRead?: boolean;
      message?: string;
    }) => {
      if (!payload) return;
      const targetId = String(payload.notificationId || '');
      const reqId = String(payload.requesterId || '');
      const noteId =
        payload.entityType === 'note_reminder'
          ? String(payload.entityId || payload.metadata?.noteId || '')
          : '';
      setNotifications((prev) =>
        prev.map((item) => {
          const sameId = targetId && getNotificationId(item) === targetId;
          const sameReq =
            reqId &&
            isFollowRequestNotification(item) &&
            getFollowRequestRequesterId(item) === reqId;
          const sameNote =
            noteId &&
            isNoteReminderInviteNotification(item) &&
            getNoteReminderId(item) === noteId;
          if (!sameId && !sameReq && !sameNote) return item;
          return {
            ...item,
            isRead: typeof payload.isRead === 'boolean' ? payload.isRead : item.isRead,
            message: typeof payload.message === 'string' ? payload.message : item.message,
            metadata: payload.metadata
              ? { ...(item.metadata || {}), ...payload.metadata }
              : item.metadata,
          };
        })
      );
    };

    socket.on('connect', onConnect);
    socket.on('notification:new', onNewNotification);
    socket.on('notification:updated', onNotificationUpdated);
    if (socket.connected) {
      void joinUserRoom();
    }

    return () => {
      active = false;
      socket.off('connect', onConnect);
      socket.off('notification:new', onNewNotification);
      socket.off('notification:updated', onNotificationUpdated);
    };
  }, [user]);

  const togglePrefCategory = useCallback((id: PrefCategoryId) => {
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

      prefsRef.current = optimisticPrefs;
      setPrefs(optimisticPrefs);

      saveQueueRef.current = saveQueueRef.current
        .then(async () => {
          let pushNote: string | null = null;
          if (key === 'browserPushEnabled') {
            if (nextValue) {
              const pushRes = await registerExpoPushToken();
              if (!pushRes.ok && pushRes.reason) {
                pushNote = pushRes.reason;
              }
            } else {
              await unregisterExpoPushToken().catch(() => {});
            }
          }
          const payloadToSave = { ...prefsRef.current, [key]: nextValue };
          const saved = await notificationsApi.updatePreferences(payloadToSave);
          const merged = { ...DEFAULT_PREFS, ...saved };
          prefsRef.current = merged;
          setPrefs(merged);
          if (userRef.current) {
            setUser({
              ...userRef.current,
              notificationPreferences: saved as unknown as Partial<Record<string, boolean>>,
            });
          }
          if (pushNote) {
            toast.showToast(pushNote, 'info', 4000);
          } else {
            toast.showToast(
              key === 'browserPushEnabled'
                ? nextValue
                  ? tr('Push notifications enabled.', 'पुश नोटिफिकेशन चालू किए गए।')
                  : tr('Push notifications disabled.', 'पुश नोटिफिकेशन बंद किए गए।')
                : tr('Alert preference saved.', 'अलर्ट प्राथमिकता सहेजी गई।'),
              'ok',
              4000
            );
          }
        })
        .catch((err) => {
          const reverted: NotificationPreferences = {
            ...prefsRef.current,
            [key]: prevValue,
          };
          prefsRef.current = reverted;
          setPrefs(reverted);
          toast.showToast(
            extractApiError(
              err,
              tr('Failed to save alert preference.', 'अलर्ट प्राथमिकता सहेजी नहीं जा सकी।')
            ),
            'err',
            4000
          );
        });
    },
    [setUser, toast, tr]
  );

  const handleMarkRead = useCallback(
    async (id: string) => {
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
          toast.showToast(
            extractApiError(err, 'Unable to mark notification as read.'),
            'err',
            4000
          );
        }
      } finally {
        inFlightReadRef.current.delete(id);
      }
    },
    [toast]
  );

  const handleMarkAllRead = useCallback(async () => {
    const hasUnread = notifications.some((n) => !n.isRead);
    if (!hasUnread || markingAll) return;

    const snapshot = notifications;
    setMarkingAll(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));

    try {
      await notificationsApi.markAllRead();
      toast.showToast(
        tr('All notifications marked as read.', 'सभी नोटिफिकेशन पढ़े हुए चिह्नित किए गए।'),
        'ok',
        4000
      );
    } catch (err) {
      setNotifications(snapshot);
      toast.showToast(
        extractApiError(err, 'Unable to mark notifications as read.'),
        'err',
        4000
      );
    } finally {
      setMarkingAll(false);
    }
  }, [notifications, markingAll, toast, tr]);

  const handleDelete = useCallback(
    async (item: NotificationData) => {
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
        toast.showToast(
          extractApiError(err, 'Could not delete notification. It has been restored.'),
          'err',
          4000
        );
      } finally {
        inFlightDeleteRef.current.delete(targetId);
      }
    },
    [toast]
  );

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

  const handleRespondFollowReq = useCallback(
    async (item: NotificationData, action: 'ACCEPT' | 'REJECT') => {
      const notifId = getNotificationId(item);
      const requesterId = getFollowRequestRequesterId(item);
      if (!requesterId || followActionBusy[notifId]) return;

      setFollowActionBusy((prev) => ({ ...prev, [notifId]: action }));
      try {
        await communityApi.respondFollowRequest(requesterId, action);
        const nextStatus: FollowReqState = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
        const nextMsg =
          nextStatus === 'ACCEPTED'
            ? tr('You accepted this follow request.', 'आपने यह फ़ॉलो अनुरोध स्वीकार किया।')
            : tr('Follow request rejected.', 'फ़ॉलो अनुरोध अस्वीकार किया गया।');
        setNotifications((prev) =>
          prev.map((n) =>
            getNotificationId(n) === notifId ||
            (isFollowRequestNotification(n) &&
              getFollowRequestRequesterId(n) === requesterId &&
              getFollowRequestStatus(n) === 'PENDING')
              ? {
                  ...n,
                  isRead: true,
                  message: nextMsg,
                  metadata: {
                    ...(n.metadata || {}),
                    requestStatus: nextStatus,
                    respondedAt: new Date().toISOString(),
                  },
                }
              : n
          )
        );
        toast.showToast(
          nextStatus === 'ACCEPTED'
            ? tr('Follow request accepted.', 'फ़ॉलो अनुरोध स्वीकार किया गया।')
            : tr('Follow request rejected.', 'फ़ॉलो अनुरोध अस्वीकार किया गया।'),
          'ok',
          2600
        );
      } catch (err) {
        const resp =
          err && typeof err === 'object' && 'response' in err
            ? (err as { response?: { status?: number; data?: { currentStatus?: string; message?: string } } }).response
            : undefined;
        if (resp?.status === 409 || resp?.status === 404) {
          const raw = String(resp.data?.currentStatus || '').toUpperCase();
          const resolved: FollowReqState =
            raw === 'ACCEPTED' || raw === 'REJECTED' || raw === 'CANCELLED' ? raw : 'CANCELLED';
          setNotifications((prev) =>
            prev.map((n) =>
              getNotificationId(n) === notifId
                ? {
                    ...n,
                    isRead: true,
                    metadata: { ...(n.metadata || {}), requestStatus: resolved },
                  }
                : n
            )
          );
          toast.showToast(
            resp.data?.message || 'This follow request has already been updated.',
            'info',
            3200
          );
        } else {
          toast.showToast(
            extractApiError(err, 'Unable to update follow request.'),
            'err',
            3500
          );
        }
      } finally {
        setFollowActionBusy((prev) => {
          const next = { ...prev };
          delete next[notifId];
          return next;
        });
      }
    },
    [followActionBusy, toast, tr]
  );

  const handleRespondNoteInvite = useCallback(
    async (item: NotificationData, action: 'approve' | 'decline') => {
      const notifId = getNotificationId(item);
      const noteId = getNoteReminderId(item);
      if (!noteId || noteActionBusy[notifId]) return;

      setNoteActionBusy((prev) => ({ ...prev, [notifId]: action }));
      try {
        await notesApi.respondToInvite(noteId, action);
        const nextStatus: NoteInviteState = action === 'approve' ? 'APPROVED' : 'DECLINED';
        const reminderLabel = formatAccurateReminderLocal(item.metadata?.reminderAt);
        const noteTitle = item.metadata?.noteTitle || '';
        const nextMsg =
          nextStatus === 'APPROVED'
            ? `${noteTitle ? `"${noteTitle}" • ` : ''}${reminderLabel ? `${reminderLabel} — ` : ''}${tr('Reminder set on your phone.', 'आपके फ़ोन पर रिमाइंडर सेट हो गया।')}`
            : `${noteTitle ? `"${noteTitle}" — ` : ''}${tr('Reminder rejected.', 'रिमाइंडर अस्वीकार किया गया।')}`;
        setNotifications((prev) =>
          prev.map((n) =>
            getNotificationId(n) === notifId ||
            (isNoteReminderInviteNotification(n) && getNoteReminderId(n) === noteId)
              ? {
                  ...n,
                  isRead: true,
                  message: nextMsg,
                  metadata: {
                    ...(n.metadata || {}),
                    requestStatus: nextStatus,
                    respondedAt: new Date().toISOString(),
                  },
                }
              : n
          )
        );
        toast.showToast(
          nextStatus === 'APPROVED'
            ? tr('Reminder set! It will ring at the scheduled time.', 'रिमाइंडर सेट हो गया! तय समय पर बजेगा।')
            : tr('Alarm reminder rejected.', 'अलार्म रिमाइंडर मना कर दिया गया।'),
          'ok',
          2800
        );
      } catch (err: any) {
        const resp = err?.response;
        if (resp?.status === 409 && resp?.data?.expired) {
          setNotifications((prev) =>
            prev.map((n) =>
              getNotificationId(n) === notifId
                ? {
                    ...n,
                    isRead: true,
                    metadata: { ...(n.metadata || {}), requestStatus: 'EXPIRED' },
                  }
                : n
            )
          );
        }
        toast.showToast(
          extractApiError(err, tr('Unable to update reminder.', 'रिमाइंडर अपडेट नहीं हो सका।')),
          'err',
          3200
        );
      } finally {
        setNoteActionBusy((prev) => {
          const next = { ...prev };
          delete next[notifId];
          return next;
        });
      }
    },
    [noteActionBusy, toast, tr]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (category === 'all') return notifications;
    return notifications.filter((n) => classifyNotificationCategory(n) === category);
  }, [notifications, category]);

  useEffect(() => {
    setVisibleCount(12);
  }, [category]);

  const visibleNotifications = useMemo(
    () => filteredNotifications.slice(0, visibleCount),
    [filteredNotifications, visibleCount]
  );

  const hasMoreNotifications = visibleCount < filteredNotifications.length;

  const handleLoadMoreNotifications = useCallback(() => {
    if (hasMoreNotifications) {
      setVisibleCount((prev) => prev + 12);
    }
  }, [hasMoreNotifications]);

  const screenOptions = useMemo(
    () => ({
      title: tr('Notifications', 'नोटिफिकेशन'),
      headerStyle: { backgroundColor: colors.headerBg },
      headerTintColor: colors.text,
      headerTitleStyle: { color: colors.text, fontWeight: '800' as const },
      headerShadowVisible: false,
      headerRight: user
        ? () => (
            <Pressable
              onPress={() => setSettingsOpen(true)}
              hitSlop={8}
              accessibilityLabel={tr('Alert preferences', 'अलर्ट प्राथमिकताएं')}
              style={[
                styles.navSettingsBtn,
                {
                  backgroundColor: settingsOpen ? colors.brandSoft : colors.surfaceMuted,
                  borderColor: settingsOpen ? colors.brandBorder : colors.border,
                },
              ]}
            >
              <Settings
                size={18}
                color={settingsOpen ? colors.brand : colors.text}
              />
            </Pressable>
          )
        : undefined,
    }),
    [colors, settingsOpen, tr, user]
  );

  if (authLoading || (user && loading && !refreshing && notifications.length === 0)) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <Stack.Screen options={screenOptions} />
        <ActivityIndicator size="small" color={colors.brand} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.guestWrap, { backgroundColor: colors.bg }]}>
        <Stack.Screen options={screenOptions} />
        <View
          style={[
            styles.guestCard,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
        >
          <View style={[styles.guestIcon, { backgroundColor: colors.brandSoft }]}>
            <Bell size={26} color={colors.brand} />
          </View>
          <Text style={[styles.guestTitle, { color: colors.text }]}>
            Sign in for match notifications
          </Text>
          <Text style={[styles.guestDesc, { color: colors.muted }]}>
            Receive live kickoff alerts, match delay notices, and updates from teams,
            players, and tournaments you follow.
          </Text>
          <Pressable
            onPress={() => router.push('/login')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <LogIn size={16} color={colors.white} />
            <Text style={[styles.primaryBtnText, { color: colors.white }]}>Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/register')}
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
              Create Account
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={screenOptions} />

      <FlatList
        data={visibleNotifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        onEndReached={handleLoadMoreNotifications}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          hasMoreNotifications ? (
            <View style={{ paddingVertical: 14, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : null
        }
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
            {/* Horizontal category filter cards with auto-scroll */}
            <ScrollView
              ref={tabScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabsRow}
              onLayout={(e) => {
                tabScrollWidthRef.current = e.nativeEvent.layout.width;
              }}
            >
              {CATEGORY_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = category === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onLayout={(e) => {
                      const { x, width } = e.nativeEvent.layout;
                      tabLayoutsRef.current[tab.id] = { x, width };
                    }}
                    onPress={() => {
                      setCategory(tab.id);
                      setMenuTarget(null);
                      scrollTabIntoView(tab.id);
                    }}
                    style={[
                      styles.tabCard,
                      {
                        backgroundColor: active ? colors.brandSoft : colors.surface,
                        borderColor: active ? colors.brandBorder : colors.border,
                      },
                    ]}
                  >
                    <Icon
                      size={18}
                      color={active ? colors.brand : colors.muted}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        { color: active ? colors.brand : colors.textBody },
                      ]}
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
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {tr('Recent Notifications', 'हाल के नोटिफिकेशन')}
              </Text>

              <View style={styles.sectionActions}>
                {unreadCount > 0 ? (
                  <Pressable
                    onPress={() => void handleMarkAllRead()}
                    disabled={markingAll}
                    style={[
                      styles.markAllBtn,
                      {
                        backgroundColor: colors.brandSoft,
                        borderColor: colors.brandBorder,
                      },
                      markingAll && { opacity: 0.6 },
                    ]}
                  >
                    <CheckCheck size={13} color={colors.brand} />
                    <Text style={[styles.markAllText, { color: colors.brand }]}>
                      {tr('Read all', 'सब पढ़ें')}
                    </Text>
                    <Text style={[styles.markAllCount, { color: colors.text }]}>
                      {unreadCount}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>
        }
        renderItem={({ item, index }) => {
          const visual = getNotificationVisual(item, colors, isDark);
          const Icon = visual.icon;
          const isFirst = index === 0;
          const isLast = index === visibleNotifications.length - 1;
          const isFollowReq = isFollowRequestNotification(item);
          const reqStatus = isFollowReq ? getFollowRequestStatus(item) : 'PENDING';
          const isNoteInvite = isNoteReminderInviteNotification(item);
          const noteStatus = isNoteInvite ? getNoteInviteStatus(item) : 'PENDING';
          const noteReminderFormatted =
            item.metadata?.reminderAt
              ? formatAccurateReminderLocal(item.metadata.reminderAt)
              : '';
          const notifId = getNotificationId(item);
          const busyAction = followActionBusy[notifId];
          const busyNoteAction = noteActionBusy[notifId];
          const reqName = item.metadata?.requesterName || '';
          const reqUsername = item.metadata?.requesterUsername || '';
          const reqVerified = item.metadata?.isVerified === 'true';

          return (
            <Pressable
              onPress={() => handleOpenNotification(item)}
              style={[
                styles.notifRow,
                {
                  backgroundColor: !item.isRead
                    ? isDark
                      ? 'rgba(255,107,0,0.10)'
                      : colors.brandSoft
                    : colors.surface,
                  borderColor: colors.border,
                  alignItems: isFollowReq || isNoteInvite ? 'flex-start' : 'center',
                },
                isFirst && styles.notifRowFirst,
                isLast && styles.notifRowLast,
                !isLast && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              {(() => {
                const actorAvatar = item.metadata?.actorAvatarUrl
                  ? resolveApiMediaUrl(item.metadata.actorAvatarUrl)
                  : '';
                if (actorAvatar) {
                  return (
                    <View style={{ position: 'relative' }}>
                      <CachedImage
                        uri={actorAvatar}
                        style={{ width: 42, height: 42, borderRadius: 21 }}
                        contentFit="cover"
                      />
                      <View
                        style={{
                          position: 'absolute',
                          right: -2,
                          bottom: -2,
                          width: 18,
                          height: 18,
                          borderRadius: 9,
                          backgroundColor: colors.brand,
                          borderWidth: 2,
                          borderColor: colors.surface,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={10} color={colors.white} />
                      </View>
                    </View>
                  );
                }
                return (
                  <View style={[styles.iconBadge, { backgroundColor: visual.bg }]}>
                    <Icon size={20} color={visual.tint} />
                  </View>
                );
              })()}

              <View style={styles.notifBody}>
                <View style={styles.titleRow}>
                  {!item.isRead ? (
                    <View style={[styles.unreadDot, { backgroundColor: colors.brand }]} />
                  ) : null}
                  <Text style={[styles.notifTitle, { color: colors.text }]} numberOfLines={2}>
                    {isFollowReq && reqName ? reqName : item.title}
                  </Text>
                  {isFollowReq && reqVerified ? (
                    <BadgeCheck size={14} color="#0EA5E9" />
                  ) : null}
                </View>
                <Text style={[styles.notifMsg, { color: colors.textBody }]} numberOfLines={2}>
                  {isFollowReq && reqStatus === 'PENDING' && reqUsername
                    ? `${tr('requested to follow you', 'ने फ़ॉलो अनुरोध भेजा')} · @${reqUsername}`
                    : isNoteInvite && item.metadata?.noteTitle
                      ? `"${item.metadata.noteTitle}"`
                      : item.message}
                </Text>
                {noteReminderFormatted ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      marginTop: 4,
                      alignSelf: 'flex-start',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      backgroundColor: isDark ? 'rgba(255,107,0,0.14)' : '#FFF0E3',
                    }}
                  >
                    <AlarmClock size={12} color={colors.brand} />
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.brand }}>
                      {noteReminderFormatted}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.timeRow}>
                  <Calendar size={11} color={colors.muted} />
                  <Text style={[styles.timeText, { color: colors.muted }]}>
                    {formatTimestamp(item.createdAt)}
                  </Text>
                </View>

                {isNoteInvite ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    {noteStatus === 'PENDING' ? (
                      <>
                        <Pressable
                          disabled={Boolean(busyNoteAction)}
                          onPress={(e) => {
                            e.stopPropagation();
                            void handleRespondNoteInvite(item, 'approve');
                          }}
                          style={{
                            minHeight: 32,
                            paddingHorizontal: 13,
                            borderRadius: 9,
                            backgroundColor: colors.brand,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            opacity: busyNoteAction ? 0.65 : 1,
                          }}
                        >
                          {busyNoteAction === 'approve' ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <AlarmClock size={13} color="#FFFFFF" />
                          )}
                          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                            {tr('Set Reminder', 'रिमाइंडर सेट करें')}
                          </Text>
                        </Pressable>
                        <Pressable
                          disabled={Boolean(busyNoteAction)}
                          onPress={(e) => {
                            e.stopPropagation();
                            void handleRespondNoteInvite(item, 'decline');
                          }}
                          style={{
                            minHeight: 32,
                            paddingHorizontal: 13,
                            borderRadius: 9,
                            borderWidth: 1,
                            borderColor: colors.borderStrong,
                            backgroundColor: colors.surfaceElevated,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            opacity: busyNoteAction ? 0.65 : 1,
                          }}
                        >
                          {busyNoteAction === 'decline' ? (
                            <ActivityIndicator size="small" color={colors.text} />
                          ) : (
                            <X size={13} color="#EF4444" />
                          )}
                          <Text style={{ color: colors.textBody, fontSize: 12, fontWeight: '700' }}>
                            {tr('Reject', 'रिजेक्ट')}
                          </Text>
                        </Pressable>
                      </>
                    ) : (
                      <View
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 8,
                          backgroundColor:
                            noteStatus === 'APPROVED'
                              ? isDark
                                ? 'rgba(16,185,129,0.18)'
                                : '#ECFDF5'
                              : colors.surfaceMuted,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: '700',
                            color:
                              noteStatus === 'APPROVED'
                                ? '#059669'
                                : noteStatus === 'DECLINED'
                                  ? '#EF4444'
                                  : colors.muted,
                          }}
                        >
                          {noteStatus === 'APPROVED'
                            ? tr('Reminder Set', 'रिमाइंडर सेट हो गया')
                            : noteStatus === 'DECLINED'
                              ? tr('Rejected', 'रिजेक्ट किया गया')
                              : noteStatus === 'EXPIRED'
                                ? tr('Expired', 'समय समाप्त')
                                : tr('Cancelled', 'रद्द किया गया')}
                        </Text>
                      </View>
                    )}
                  </View>
                ) : null}

                {isFollowReq ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    {reqStatus === 'PENDING' ? (
                      <>
                        <Pressable
                          disabled={Boolean(busyAction)}
                          onPress={(e) => {
                            e.stopPropagation();
                            void handleRespondFollowReq(item, 'ACCEPT');
                          }}
                          style={{
                            minHeight: 32,
                            paddingHorizontal: 14,
                            borderRadius: 9,
                            backgroundColor: colors.brand,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            opacity: busyAction ? 0.65 : 1,
                          }}
                        >
                          {busyAction === 'ACCEPT' ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <Check size={13} color="#FFFFFF" strokeWidth={2.6} />
                          )}
                          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                            {tr('Accept', 'स्वीकार करें')}
                          </Text>
                        </Pressable>
                        <Pressable
                          disabled={Boolean(busyAction)}
                          onPress={(e) => {
                            e.stopPropagation();
                            void handleRespondFollowReq(item, 'REJECT');
                          }}
                          style={{
                            minHeight: 32,
                            paddingHorizontal: 14,
                            borderRadius: 9,
                            borderWidth: 1,
                            borderColor: colors.borderStrong,
                            backgroundColor: colors.surfaceElevated,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            opacity: busyAction ? 0.65 : 1,
                          }}
                        >
                          {busyAction === 'REJECT' ? (
                            <ActivityIndicator size="small" color={colors.text} />
                          ) : null}
                          <Text style={{ color: colors.textBody, fontSize: 12, fontWeight: '700' }}>
                            {tr('Reject', 'अस्वीकार')}
                          </Text>
                        </Pressable>
                      </>
                    ) : (
                      <View
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 8,
                          backgroundColor:
                            reqStatus === 'ACCEPTED'
                              ? isDark
                                ? 'rgba(16,185,129,0.18)'
                                : '#ECFDF5'
                              : colors.surfaceMuted,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: '700',
                            color:
                              reqStatus === 'ACCEPTED'
                                ? isDark
                                  ? '#6EE7B7'
                                  : '#047857'
                                : colors.muted,
                          }}
                        >
                          {reqStatus === 'ACCEPTED'
                            ? tr('Accepted', 'स्वीकार किया गया')
                            : reqStatus === 'REJECTED'
                              ? tr('Rejected', 'अस्वीकार किया गया')
                              : tr('Request cancelled', 'अनुरोध रद्द किया गया')}
                        </Text>
                      </View>
                    )}
                  </View>
                ) : null}
              </View>

              <View style={styles.rowActions}>
                {item.metadata?.thumbnailUrl ? (
                  <CachedImage
                    uri={resolveApiMediaUrl(item.metadata.thumbnailUrl)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    contentFit="cover"
                  />
                ) : !isFollowReq ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      handleOpenNotification(item);
                    }}
                    hitSlop={6}
                    style={[styles.openBtn, { backgroundColor: colors.brandSoft }]}
                  >
                    <ExternalLink size={15} color={colors.brand} />
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setMenuTarget(item);
                  }}
                  hitSlop={6}
                  style={styles.moreBtn}
                >
                  <MoreHorizontal size={17} color={colors.muted} />
                </Pressable>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Bell size={22} color={colors.muted} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No notifications here
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.muted }]}>
              {category === 'all'
                ? 'Follow teams, players, or tournaments to get live alerts.'
                : 'No alerts in this category yet.'}
            </Text>
          </View>
        }
      />

      {/* Alert Preferences Modal — smooth animated accordion transitions */}
      <Modal
        visible={settingsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsOpen(false)}
      >
        <Pressable
          style={[styles.prefsBackdrop, { backgroundColor: colors.overlay }]}
          onPress={() => setSettingsOpen(false)}
        >
          <Pressable
            style={[
              styles.prefsModalSheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.prefsModalHeader, { borderBottomColor: colors.border }]}>
              <View style={styles.prefsModalTitleWrap}>
                <View style={[styles.prefsHeaderIcon, { backgroundColor: colors.brandSoft }]}>
                  <Settings size={16} color={colors.brand} />
                </View>
                <Text style={[styles.prefsTitle, { color: colors.text }]}>
                  {tr('Alert Preferences', 'अलर्ट प्राथमिकताएं')}
                </Text>
              </View>
              <Pressable
                onPress={() => setSettingsOpen(false)}
                hitSlop={8}
                style={[styles.closeIconBtn, { backgroundColor: colors.surfaceMuted }]}
              >
                <X size={16} color={colors.textBody} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.prefsScrollContent}
            >
              {ALERT_CATEGORIES.map((cat) => (
                <PrefAccordion
                  key={cat.id}
                  cat={cat}
                  isOpen={openPrefCategory === cat.id}
                  onToggle={() => togglePrefCategory(cat.id)}
                  prefs={prefs}
                  onTogglePref={handleTogglePreference}
                  colors={colors}
                  isDark={isDark}
                  isHindi={isHindi}
                  tr={tr}
                />
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Row options modal */}
      <Modal
        visible={Boolean(menuTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuTarget(null)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          onPress={() => setMenuTarget(null)}
        >
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]} numberOfLines={1}>
                {menuTarget?.title || 'Notification options'}
              </Text>
              <Pressable onPress={() => setMenuTarget(null)} hitSlop={8}>
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>

            {menuTarget && !menuTarget.isRead ? (
              <Pressable
                onPress={() => void handleMarkRead(menuTarget.id)}
                style={[styles.sheetRow, { borderBottomColor: colors.border }]}
              >
                <Check size={18} color={colors.emerald} />
                <Text style={[styles.sheetRowText, { color: colors.text }]}>
                  Mark as read
                </Text>
              </Pressable>
            ) : null}

            {menuTarget ? (
              <Pressable
                onPress={() => handleOpenNotification(menuTarget)}
                style={[styles.sheetRow, { borderBottomColor: colors.border }]}
              >
                <ExternalLink size={18} color={colors.brand} />
                <Text style={[styles.sheetRowText, { color: colors.text }]}>Open</Text>
              </Pressable>
            ) : null}

            {menuTarget ? (
              <Pressable
                onPress={() => void handleDelete(menuTarget)}
                style={[styles.sheetRow, { borderBottomWidth: 0 }]}
              >
                <Trash2 size={18} color={colors.live} />
                <Text style={[styles.sheetRowText, { color: colors.live }]}>Delete</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
  },
  navSettingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  listContent: {
    padding: 14,
    paddingBottom: 32,
  },
  guestWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  guestCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  guestIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  guestDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  headerBlock: {
    gap: 12,
    marginBottom: 10,
  },
  tabsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  tabCard: {
    minWidth: 90,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  sectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  markAllText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  markAllCount: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderLeftWidth: 1,
    borderRightWidth: 1,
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
  },
  notifTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  notifMsg: {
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
    borderWidth: 1,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  prefsBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  prefsModalSheet: {
    maxHeight: '82%',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  prefsModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  prefsModalTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prefsHeaderIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefsTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefsScrollContent: {
    padding: 12,
    gap: 8,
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
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheet: {
    borderWidth: 1,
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
  },
  sheetTitle: {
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
  },
  sheetRowText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

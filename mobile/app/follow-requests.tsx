import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, Stack } from 'expo-router';
import {
  BadgeCheck,
  Check,
  CheckCheck,
  Clock,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useToast } from '../src/context/ToastContext';
import {
  communityApi,
  type FollowRequestItem,
} from '../src/services/communityApi';
import { extractApiError } from '../src/api/client';
import { getSocketClient } from '../src/socket/client';
import { TeamAvatar } from '../src/components/home/TeamAvatar';
import { triggerLightHaptic } from '../src/utils/haptics';

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

type TabKey = 'incoming' | 'sent';

export default function FollowRequestsScreen() {
  const { user, refreshProfile } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [tab, setTab] = useState<TabKey>('incoming');
  const [incoming, setIncoming] = useState<FollowRequestItem[]>([]);
  const [incomingTotal, setIncomingTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [sent, setSent] = useState<FollowRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyIds, setBusyIds] = useState<Record<string, 'ACCEPT' | 'REJECT' | 'CANCEL' | undefined>>({});
  const [bulkBusy, setBulkBusy] = useState(false);

  const loadIncoming = useCallback(async (targetPage = 1, append = false) => {
    const res = await communityApi.listFollowRequestsPage(targetPage, 25);
    setIncoming((prev) => {
      if (!append) return res.requests;
      const seen = new Set(prev.map((r) => r.userId));
      return [...prev, ...res.requests.filter((r) => !seen.has(r.userId))];
    });
    setIncomingTotal(res.total);
    setPage(res.page);
    setHasMore(res.hasMore);
  }, []);

  const loadSent = useCallback(async () => {
    const list = await communityApi.listOutgoingFollowRequests();
    setSent(list);
  }, []);

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (!user) {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        await Promise.all([loadIncoming(1, false), loadSent()]);
      } catch (err) {
        showToast(extractApiError(err, 'Unable to load follow requests.'), 'err', 3500);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, loadIncoming, loadSent, showToast]
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  useEffect(() => {
    if (!user) return;
    const socket = getSocketClient();
    const sync = () => {
      void loadIncoming(1, false).catch(() => {});
      void loadSent().catch(() => {});
    };
    socket.on('community:follow-changed', sync);
    socket.on('notification:updated', sync);
    return () => {
      socket.off('community:follow-changed', sync);
      socket.off('notification:updated', sync);
    };
  }, [user, loadIncoming, loadSent]);

  const handleRespond = async (followerUserId: string, action: 'ACCEPT' | 'REJECT') => {
    if (busyIds[followerUserId]) return;
    triggerLightHaptic();
    setBusyIds((prev) => ({ ...prev, [followerUserId]: action }));
    try {
      await communityApi.respondFollowRequest(followerUserId, action);
      setIncoming((prev) => prev.filter((r) => r.userId !== followerUserId));
      setIncomingTotal((prev) => Math.max(0, prev - 1));
      void refreshProfile();
      showToast(
        action === 'ACCEPT'
          ? tr('Follow request accepted.', 'फ़ॉलो अनुरोध स्वीकार किया गया।')
          : tr('Follow request rejected.', 'फ़ॉलो अनुरोध अस्वीकार किया गया।'),
        'ok',
        2600
      );
    } catch (err) {
      const status =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      if (status === 409 || status === 404) {
        setIncoming((prev) => prev.filter((r) => r.userId !== followerUserId));
        setIncomingTotal((prev) => Math.max(0, prev - 1));
      }
      showToast(extractApiError(err, 'Unable to update follow request.'), 'err', 3500);
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[followerUserId];
        return next;
      });
    }
  };

  const handleCancelSent = async (targetUserId: string) => {
    if (busyIds[targetUserId]) return;
    triggerLightHaptic();
    setBusyIds((prev) => ({ ...prev, [targetUserId]: 'CANCEL' }));
    try {
      await communityApi.cancelFollowRequest(targetUserId);
      setSent((prev) => prev.filter((r) => r.userId !== targetUserId));
      showToast(tr('Follow request cancelled.', 'फ़ॉलो अनुरोध रद्द किया गया।'), 'ok', 2600);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to cancel follow request.'), 'err', 3500);
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[targetUserId];
        return next;
      });
    }
  };

  const confirmBulk = (action: 'ACCEPT_ALL' | 'REJECT_ALL') => {
    if (incomingTotal === 0 || bulkBusy) return;
    triggerLightHaptic();
    Alert.alert(
      action === 'ACCEPT_ALL'
        ? tr(`Accept all ${incomingTotal} requests?`, `सभी ${incomingTotal} अनुरोध स्वीकार करें?`)
        : tr(`Reject all ${incomingTotal} requests?`, `सभी ${incomingTotal} अनुरोध अस्वीकार करें?`),
      action === 'ACCEPT_ALL'
        ? tr(
            'All pending users will become approved followers.',
            'सभी लंबित यूज़र्स आपके फ़ॉलोअर बन जाएंगे।'
          )
        : tr(
            'Pending requests will be rejected. Requesters will not be notified.',
            'लंबित अनुरोध अस्वीकार कर दिए जाएंगे।'
          ),
      [
        { text: tr('Cancel', 'रद्द करें'), style: 'cancel' },
        {
          text:
            action === 'ACCEPT_ALL'
              ? tr('Accept All', 'सभी स्वीकार करें')
              : tr('Reject All', 'सभी अस्वीकार करें'),
          style: action === 'REJECT_ALL' ? 'destructive' : 'default',
          onPress: () => {
            void (async () => {
              setBulkBusy(true);
              try {
                const res = await communityApi.bulkRespondFollowRequests(action);
                setIncoming([]);
                setIncomingTotal(0);
                setHasMore(false);
                void refreshProfile();
                showToast(
                  action === 'ACCEPT_ALL'
                    ? `Accepted ${res.processedCount} requests.`
                    : `Rejected ${res.processedCount} requests.`,
                  'ok',
                  2800
                );
              } catch (err) {
                showToast(
                  extractApiError(err, 'Unable to process follow requests.'),
                  'err',
                  3500
                );
              } finally {
                setBulkBusy(false);
              }
            })();
          },
        },
      ]
    );
  };

  const data = tab === 'incoming' ? incoming : sent;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Stack.Screen
        options={{
          title: tr('Follow Requests', 'फ़ॉलो अनुरोध'),
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text, fontWeight: '800' },
          headerShadowVisible: false,
        }}
      />

      <View style={styles.topSection}>
        <View
          style={[
            styles.tabBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setTab('incoming');
            }}
            style={[
              styles.tabBtn,
              tab === 'incoming' && { backgroundColor: colors.brand },
            ]}
          >
            <UserPlus
              size={15}
              color={tab === 'incoming' ? '#FFFFFF' : colors.muted}
            />
            <Text
              style={[
                styles.tabBtnText,
                { color: tab === 'incoming' ? '#FFFFFF' : colors.textBody },
              ]}
            >
              {tr('Received', 'आने वाले')} ({incomingTotal})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setTab('sent');
            }}
            style={[
              styles.tabBtn,
              tab === 'sent' && { backgroundColor: colors.brand },
            ]}
          >
            <Clock
              size={15}
              color={tab === 'sent' ? '#FFFFFF' : colors.muted}
            />
            <Text
              style={[
                styles.tabBtnText,
                { color: tab === 'sent' ? '#FFFFFF' : colors.textBody },
              ]}
            >
              {tr('Sent', 'भेजे गए')} ({sent.length})
            </Text>
          </Pressable>
        </View>

        {tab === 'incoming' && incomingTotal > 1 ? (
          <View style={styles.bulkRow}>
            <Pressable
              disabled={bulkBusy}
              onPress={() => confirmBulk('ACCEPT_ALL')}
              style={[
                styles.bulkBtn,
                {
                  backgroundColor: colors.brandSoft,
                  borderColor: colors.brandBorder,
                  opacity: bulkBusy ? 0.6 : 1,
                },
              ]}
            >
              <CheckCheck size={14} color={colors.brand} />
              <Text style={[styles.bulkBtnText, { color: colors.brand }]}>
                {tr('Accept All', 'सभी स्वीकार करें')}
              </Text>
            </Pressable>
            <Pressable
              disabled={bulkBusy}
              onPress={() => confirmBulk('REJECT_ALL')}
              style={[
                styles.bulkBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  opacity: bulkBusy ? 0.6 : 1,
                },
              ]}
            >
              <X size={14} color={colors.textBody} />
              <Text style={[styles.bulkBtnText, { color: colors.textBody }]}>
                {tr('Reject All', 'सभी अस्वीकार करें')}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={colors.brand} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.userId}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadAll(true)}
              tintColor={colors.brand}
              colors={[colors.brand]}
            />
          }
          renderItem={({ item }) => {
            const busy = busyIds[item.userId];
            return (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    router.push(
                      `/users/${encodeURIComponent(item.username || item.userId)}`
                    );
                  }}
                  style={styles.userRow}
                >
                  <TeamAvatar
                    name={item.name}
                    logoUrl={item.avatarUrl}
                    size={46}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.isVerified ? (
                        <BadgeCheck size={14} color="#0EA5E9" />
                      ) : null}
                    </View>
                    <Text style={[styles.sub, { color: colors.muted }]} numberOfLines={1}>
                      {item.username ? `@${item.username}` : item.city || item.favoriteSport}
                      {item.requestedAt ? ` · ${formatRelativeTime(item.requestedAt)}` : ''}
                    </Text>
                    {tab === 'incoming' &&
                    typeof item.mutualFollowersCount === 'number' &&
                    item.mutualFollowersCount > 0 ? (
                      <Text style={[styles.mutual, { color: colors.muted }]}>
                        {item.mutualFollowersCount} mutual follower
                        {item.mutualFollowersCount === 1 ? '' : 's'}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>

                {tab === 'incoming' ? (
                  <View style={styles.actionsRow}>
                    <Pressable
                      disabled={Boolean(busy) || bulkBusy}
                      onPress={() => void handleRespond(item.userId, 'ACCEPT')}
                      style={[
                        styles.acceptBtn,
                        { backgroundColor: colors.brand, opacity: busy || bulkBusy ? 0.65 : 1 },
                      ]}
                    >
                      {busy === 'ACCEPT' ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Check size={14} color="#FFFFFF" strokeWidth={2.6} />
                      )}
                      <Text style={styles.acceptText}>
                        {tr('Accept', 'स्वीकार करें')}
                      </Text>
                    </Pressable>
                    <Pressable
                      disabled={Boolean(busy) || bulkBusy}
                      onPress={() => void handleRespond(item.userId, 'REJECT')}
                      style={[
                        styles.rejectBtn,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.borderStrong,
                          opacity: busy || bulkBusy ? 0.65 : 1,
                        },
                      ]}
                    >
                      {busy === 'REJECT' ? (
                        <ActivityIndicator size="small" color={colors.text} />
                      ) : (
                        <X size={14} color={colors.textBody} />
                      )}
                      <Text style={[styles.rejectText, { color: colors.textBody }]}>
                        {tr('Reject', 'अस्वीकार')}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    disabled={Boolean(busy)}
                    onPress={() => void handleCancelSent(item.userId)}
                    style={[
                      styles.cancelBtn,
                      {
                        backgroundColor: isDark ? 'rgba(245,158,11,0.14)' : '#FFFBEB',
                        borderColor: isDark ? 'rgba(245,158,11,0.35)' : '#FCD34D',
                        opacity: busy ? 0.65 : 1,
                      },
                    ]}
                  >
                    {busy === 'CANCEL' ? (
                      <ActivityIndicator size="small" color={isDark ? '#FCD34D' : '#92400E'} />
                    ) : null}
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#FCD34D' : '#92400E',
                      }}
                    >
                      {tr('Cancel Request', 'अनुरोध रद्द करें')}
                    </Text>
                  </Pressable>
                )}
              </View>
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
                {tab === 'incoming' ? (
                  <Users size={22} color={colors.muted} />
                ) : (
                  <Clock size={22} color={colors.muted} />
                )}
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {tab === 'incoming'
                  ? tr('No pending follow requests', 'कोई लंबित फ़ॉलो अनुरोध नहीं')
                  : tr('No pending sent requests', 'कोई भेजा गया अनुरोध नहीं')}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.muted }]}>
                {tab === 'incoming'
                  ? tr(
                      'When someone requests to follow your private account, they will appear here.',
                      'जब कोई आपके प्राइवेट अकाउंट को फ़ॉलो करने का अनुरोध भेजेगा तो वह यहाँ दिखाई देगा।'
                    )
                  : tr(
                      'Pending follow requests you send to private accounts will appear here.',
                      'प्राइवेट अकाउंट को भेजे गए आपके लंबित अनुरोध यहाँ दिखाई देंगे।'
                    )}
              </Text>
            </View>
          }
          ListFooterComponent={
            tab === 'incoming' && hasMore ? (
              <Pressable
                disabled={loadingMore}
                onPress={() => {
                  setLoadingMore(true);
                  void loadIncoming(page + 1, true).finally(() => setLoadingMore(false));
                }}
                style={[
                  styles.loadMoreBtn,
                  { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                ]}
              >
                {loadingMore ? (
                  <ActivityIndicator size="small" color={colors.brand} />
                ) : (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                    {tr('Load More', 'और लोड करें')}
                  </Text>
                )}
              </Pressable>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topSection: { padding: 14, paddingBottom: 4, gap: 10 },
  tabBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tabBtnText: { fontSize: 12.5, fontWeight: '800' },
  bulkRow: { flexDirection: 'row', gap: 8 },
  bulkBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bulkBtnText: { fontSize: 12, fontWeight: '800' },
  listContent: { padding: 14, paddingBottom: 32, gap: 10 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  name: { fontSize: 14.5, fontWeight: '800', flexShrink: 1 },
  sub: { fontSize: 12, marginTop: 1 },
  mutual: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  acceptBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  acceptText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  rejectBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  rejectText: { fontSize: 13, fontWeight: '700' },
  cancelBtn: {
    minHeight: 36,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
  emptyDesc: { fontSize: 12.5, lineHeight: 18, textAlign: 'center' },
  loadMoreBtn: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
});

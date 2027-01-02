import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import { ArrowLeft, Bell, Calendar, Check, MapPin, MessageCircle, Plus, Shield, Users, X } from 'lucide-react-native';
import { useTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useAuth } from '../src/context/AuthContext';
import { useToast } from '../src/context/ToastContext';
import { triggerLightHaptic } from '../src/utils/haptics';
import { scheduleMatchReminderNotifications } from '../src/utils/matchReminders';
import {
  groundsApi,
  type ChallengePostType,
  type GroundChallengeItem,
} from '../src/services/groundsApi';

const SPORTS = ['All', 'Cricket', 'Football', 'Kabaddi', 'Volleyball', 'Badminton'];

export default function OpenGroundsScreen() {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [typeFilter, setTypeFilter] = useState<'ALL' | ChallengePostType>('ALL');
  const [sportFilter, setSportFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('');
  const [items, setItems] = useState<GroundChallengeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [remindedIds, setRemindedIds] = useState<Record<string, boolean>>({});

  // Post modal
  const [createOpen, setCreateOpen] = useState(false);
  const [postType, setPostType] = useState<ChallengePostType>('OPPONENT_WANTED');
  const [sport, setSport] = useState('Cricket');
  const [city, setCity] = useState(user?.city || '');
  const [groundName, setGroundName] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [timeWindow, setTimeWindow] = useState('6:30 AM – 9:30 AM');
  const [teamName, setTeamName] = useState('');
  const [spotsNeeded, setSpotsNeeded] = useState('2');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadList = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      try {
        const res = await groundsApi.listChallenges({
          type: typeFilter,
          sport: sportFilter,
          city: cityFilter,
        });
        setItems(res);
      } catch {
        showToast(tr('Could not load open grounds.', 'ओपन ग्राउंड्स लोड नहीं हो सके।'), 'err');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [typeFilter, sportFilter, cityFilter, showToast, tr]
  );

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const handleCreate = async () => {
    if (!user) {
      showToast(tr('Sign in to post an opening.', 'पोस्ट करने के लिए साइन इन करें।'), 'info');
      return;
    }
    if (!city.trim() || !groundName.trim() || !matchDate.trim() || !timeWindow.trim()) {
      showToast(tr('Fill city, ground, date (YYYY-MM-DD) & time.', 'शहर, मैदान, तारीख और समय भरें।'), 'err');
      return;
    }
    setSubmitting(true);
    try {
      const created = await groundsApi.createChallenge({
        postType,
        sport,
        city: city.trim(),
        groundName: groundName.trim(),
        matchDate: matchDate.trim(),
        timeWindow: timeWindow.trim(),
        teamName: teamName.trim(),
        spotsNeeded: postType === 'OPPONENT_WANTED' ? 1 : Math.max(1, Number(spotsNeeded) || 2),
        notes: notes.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setCreateOpen(false);
      setGroundName('');
      setNotes('');
      showToast(tr('Opening published!', 'पोस्ट प्रकाशित हुई!'), 'ok');
    } catch (err: any) {
      showToast(err?.response?.data?.error || tr('Could not publish.', 'पोस्ट नहीं हुई।'), 'err');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequest = async (item: GroundChallengeItem) => {
    if (!user) {
      showToast(tr('Sign in to respond.', 'जवाब देने के लिए साइन इन करें।'), 'info');
      return;
    }
    triggerLightHaptic();
    setBusyId(item.id);
    try {
      const updated = await groundsApi.sendRequest(item.id);
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      showToast(tr('Request sent!', 'रिक्वेस्ट भेजी गई!'), 'ok');
    } catch (err: any) {
      showToast(err?.response?.data?.error || tr('Could not send request.', 'रिक्वेस्ट नहीं गई।'), 'err');
    } finally {
      setBusyId('');
    }
  };

  const handleRespond = async (
    challengeId: string,
    reqUserId: string,
    action: 'ACCEPT' | 'DECLINE'
  ) => {
    triggerLightHaptic();
    setBusyId(`${challengeId}:${reqUserId}`);
    try {
      const updated = await groundsApi.respondRequest(challengeId, reqUserId, action);
      setItems((prev) => prev.map((x) => (x.id === challengeId ? updated : x)));
    } catch (err: any) {
      showToast(err?.response?.data?.error || tr('Could not process request.', 'कार्रवाई नहीं हो सकी।'), 'err');
    } finally {
      setBusyId('');
    }
  };

  const handleMessageUser = (targetUserId: string) => {
    if (!user) {
      showToast(tr('Sign in to message.', 'संदेश भेजने के लिए साइन इन करें।'), 'info');
      router.push('/login' as never);
      return;
    }
    triggerLightHaptic();
    router.push({ pathname: '/messages', params: { userId: targetUserId } } as never);
  };

  const handleRemind = async (item: GroundChallengeItem) => {
    triggerLightHaptic();
    const res = await scheduleMatchReminderNotifications({
      id: `ground_${item.id}`,
      title: `${item.sport} at ${item.groundName}`,
      matchDate: item.matchDate,
      tournamentName: `${item.city} · ${item.timeWindow}`,
    });
    if (res.scheduled) {
      setRemindedIds((prev) => ({ ...prev, [item.id]: true }));
      showToast(
        tr('Reminder scheduled before match time.', 'मैच से पहले रिमाइंडर सेट हुआ।'),
        'ok'
      );
    } else {
      showToast(
        res.reason || tr('Could not schedule notification.', 'रिमाइंडर सेट नहीं हो सका।'),
        'info'
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {tr('Open Grounds', 'ओपन ग्राउंड्स')}
          </Text>
          <Text style={[styles.headerSub, { color: colors.muted }]}>
            {tr('Challenges · Fill-in players', 'चैलेंज · फ़िल-इन खिलाड़ी')}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            setCreateOpen(true);
          }}
          style={[styles.postBtn, { backgroundColor: colors.brand }]}
        >
          <Plus size={16} color="#FFFFFF" />
          <Text style={styles.postBtnText}>{tr('Post', 'पोस्ट')}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadList(true);
            }}
            tintColor={colors.brand}
          />
        }
      >
        {/* Type Filters */}
        <View style={[styles.segWrap, { backgroundColor: colors.surfaceMuted }]}>
          {([
            { id: 'ALL' as const, label: tr('All', 'सभी') },
            { id: 'OPPONENT_WANTED' as const, label: tr('Opponents', 'टीम चाहिए') },
            { id: 'NEED_PLAYERS' as const, label: tr('Fill-Ins', 'खिलाड़ी') },
          ]).map((t) => {
            const active = typeFilter === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => {
                  triggerLightHaptic();
                  setTypeFilter(t.id);
                }}
                style={[styles.segBtn, active && { backgroundColor: colors.surface }]}
              >
                <Text style={[styles.segText, { color: active ? colors.text : colors.muted }]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={cityFilter}
            onChangeText={setCityFilter}
            placeholder={tr('Filter city...', 'शहर लिखें...')}
            placeholderTextColor={colors.muted}
            style={[
              styles.searchInput,
              { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
            ]}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {SPORTS.map((s) => {
            const active = sportFilter === s;
            return (
              <Pressable
                key={s}
                onPress={() => setSportFilter(s)}
                style={[
                  styles.sportChip,
                  {
                    borderColor: active ? colors.brand : colors.border,
                    backgroundColor: active ? colors.brand : colors.surface,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : colors.text }}>
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="small" color={colors.brand} style={{ marginTop: 28 }} />
        ) : items.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {tr('No open postings yet', 'अभी कोई ओपन पोस्ट नहीं है')}
            </Text>
            <Text style={[styles.emptySub, { color: colors.muted }]}>
              {tr('Tap Post to find an opponent or fill-in players near you.', 'अपने पास टीम या खिलाड़ी खोजने के लिए पोस्ट करें।')}
            </Text>
          </View>
        ) : (
          items.map((item) => {
            const d = new Date(item.matchDate);
            const dateStr = Number.isNaN(d.getTime())
              ? ''
              : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
            const isFull = item.status === 'FULL' || item.spotsLeft === 0;
            return (
              <View
                key={item.id}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.kicker, { color: colors.muted }]}>
                    {item.postType === 'OPPONENT_WANTED' ? 'Opponent Wanted' : 'Need Players'} · {item.sport}
                  </Text>
                  <Text style={[styles.spotText, { color: isFull ? colors.muted : colors.emerald }]}>
                    {item.status === 'CLOSED'
                      ? tr('Closed', 'बंद')
                      : isFull
                        ? tr('Full', 'फुल')
                        : `${item.spotsLeft} open`}
                  </Text>
                </View>

                <Text style={[styles.cardTitle, { color: colors.text }]}>{item.groundName}</Text>

                <View style={{ gap: 4 }}>
                  <View style={styles.metaLine}>
                    <MapPin size={13} color={colors.brand} />
                    <Text style={[styles.metaText, { color: colors.muted }]}>{item.city}</Text>
                  </View>
                  <View style={styles.metaLine}>
                    <Calendar size={13} color={colors.muted} />
                    <Text style={[styles.metaText, { color: colors.muted }]}>
                      {dateStr} · {item.timeWindow}
                    </Text>
                  </View>
                  <View style={styles.metaLine}>
                    {item.postType === 'OPPONENT_WANTED' ? (
                      <Shield size={13} color={colors.muted} />
                    ) : (
                      <Users size={13} color={colors.muted} />
                    )}
                    <Text style={[styles.metaText, { color: colors.muted }]}>
                      {item.teamName || item.creatorName}
                    </Text>
                  </View>
                </View>

                {item.notes ? (
                  <Text style={[styles.noteText, { color: colors.text }]}>{item.notes}</Text>
                ) : null}

                {item.isOwner ? (
                  <View style={[styles.ownerWrap, { borderTopColor: colors.border }]}>
                    {item.requests && item.requests.length > 0 ? (
                      item.requests.map((req) => (
                        <View key={req.userId} style={styles.rowBetween}>
                          <Text style={[styles.reqName, { color: colors.text }]} numberOfLines={1}>
                            {req.userName}
                          </Text>
                          {req.status === 'PENDING' ? (
                            <View style={{ flexDirection: 'row', gap: 6 }}>
                              <Pressable
                                onPress={() => handleMessageUser(req.userId)}
                                style={[styles.miniBtn, { backgroundColor: colors.surfaceMuted }]}
                              >
                                <MessageCircle size={13} color={colors.text} />
                              </Pressable>
                              <Pressable
                                disabled={busyId === `${item.id}:${req.userId}`}
                                onPress={() => void handleRespond(item.id, req.userId, 'ACCEPT')}
                                style={[styles.miniBtn, { backgroundColor: colors.emerald }]}
                              >
                                <Check size={13} color={colors.white} />
                              </Pressable>
                              <Pressable
                                disabled={busyId === `${item.id}:${req.userId}`}
                                onPress={() => void handleRespond(item.id, req.userId, 'DECLINE')}
                                style={[styles.miniBtn, { backgroundColor: colors.surfaceMuted }]}
                              >
                                <X size={13} color={colors.text} />
                              </Pressable>
                            </View>
                          ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              {req.status === 'ACCEPTED' ? (
                                <Pressable
                                  onPress={() => handleMessageUser(req.userId)}
                                  style={[styles.miniBtn, { backgroundColor: colors.surfaceMuted }]}
                                >
                                  <MessageCircle size={13} color={colors.text} />
                                </Pressable>
                              ) : null}
                              <Text style={{ fontSize: 11.5, fontWeight: '700', color: req.status === 'ACCEPTED' ? colors.emerald : colors.muted }}>
                                {req.status}
                              </Text>
                            </View>
                          )}
                        </View>
                      ))
                    ) : (
                      <Text style={[styles.metaText, { color: colors.muted }]}>
                        {tr('No responses yet.', 'अभी कोई जवाब नहीं आया।')}
                      </Text>
                    )}
                    <Pressable
                      onPress={() => void handleRemind(item)}
                      style={[
                        styles.secondaryBtn,
                        {
                          borderColor: remindedIds[item.id] ? colors.emerald : colors.border,
                          backgroundColor: remindedIds[item.id]
                            ? colors.emeraldSoft
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Bell size={13} color={remindedIds[item.id] ? colors.emerald : colors.text} />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: remindedIds[item.id] ? colors.emerald : colors.text,
                        }}
                      >
                        {remindedIds[item.id]
                          ? tr('Reminder Set', 'रिमाइंडर सेट')
                          : tr('Add Reminder', 'रिमाइंडर जोड़ें')}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable
                        onPress={() => handleMessageUser(item.createdBy)}
                        style={[
                          styles.secondaryBtn,
                          { flex: 1, borderColor: colors.border, backgroundColor: colors.surfaceMuted },
                        ]}
                      >
                        <MessageCircle size={14} color={colors.text} />
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text }}>
                          {tr('Message Host', 'मेज़बान से चैट')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => void handleRemind(item)}
                        style={[
                          styles.secondaryBtn,
                          {
                            borderColor: remindedIds[item.id] ? colors.emerald : colors.border,
                            backgroundColor: remindedIds[item.id]
                              ? colors.emeraldSoft
                              : colors.surfaceMuted,
                            paddingHorizontal: 14,
                          },
                        ]}
                      >
                        <Bell size={14} color={remindedIds[item.id] ? colors.emerald : colors.text} />
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontWeight: '700',
                            color: remindedIds[item.id] ? colors.emerald : colors.text,
                          }}
                        >
                          {remindedIds[item.id]
                            ? tr('Set', 'सेट')
                            : tr('Remind', 'अलर्ट')}
                        </Text>
                      </Pressable>
                    </View>
                    <Pressable
                      disabled={busyId === item.id || Boolean(item.myRequestStatus) || item.status !== 'OPEN'}
                      onPress={() => void handleRequest(item)}
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor:
                            item.myRequestStatus === 'ACCEPTED'
                              ? colors.emeraldSoft
                              : item.myRequestStatus || item.status !== 'OPEN'
                                ? colors.surfaceMuted
                                : colors.brand,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '800',
                          color:
                            item.myRequestStatus === 'ACCEPTED'
                              ? colors.emerald
                              : item.myRequestStatus || item.status !== 'OPEN'
                                ? colors.muted
                                : colors.white,
                        }}
                      >
                        {item.myRequestStatus === 'ACCEPTED'
                          ? tr('Confirmed', 'कन्फर्म')
                          : item.myRequestStatus === 'PENDING'
                            ? tr('Request Sent', 'रिक्वेस्ट भेजी गई')
                            : item.status !== 'OPEN'
                              ? tr('Closed', 'बंद')
                              : item.postType === 'OPPONENT_WANTED'
                                ? tr('Send Challenge', 'चैलेंज भेजें')
                                : tr('Join Spot', 'सीट लें')}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Post Opening Modal */}
      <Modal visible={createOpen} transparent animationType="slide" onRequestClose={() => setCreateOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setCreateOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => {}}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                {tr('Post Opening', 'नई पोस्ट')}
              </Text>
              <Pressable onPress={() => setCreateOpen(false)} hitSlop={8}>
                <X size={19} color={colors.muted} />
              </Pressable>
            </View>
            <View style={[styles.segWrap, { backgroundColor: colors.surfaceMuted }]}>
              <Pressable
                onPress={() => setPostType('OPPONENT_WANTED')}
                style={[styles.segBtn, postType === 'OPPONENT_WANTED' && { backgroundColor: colors.brand }]}
              >
                <Text style={[styles.segText, { color: postType === 'OPPONENT_WANTED' ? '#FFFFFF' : colors.text }]}>
                  {tr('Opponent', 'टीम चाहिए')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPostType('NEED_PLAYERS')}
                style={[styles.segBtn, postType === 'NEED_PLAYERS' && { backgroundColor: colors.brand }]}
              >
                <Text style={[styles.segText, { color: postType === 'NEED_PLAYERS' ? '#FFFFFF' : colors.text }]}>
                  {tr('Fill-In Players', 'खिलाड़ी चाहिए')}
                </Text>
              </Pressable>
            </View>
            <TextInput value={sport} onChangeText={setSport} placeholder="Sport" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
            <TextInput value={city} onChangeText={setCity} placeholder="City" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
            <TextInput value={groundName} onChangeText={setGroundName} placeholder="Ground / Turf Name" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput value={matchDate} onChangeText={setMatchDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border }]} />
              <TextInput value={timeWindow} onChangeText={setTimeWindow} placeholder="Time" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border }]} />
            </View>
            <TextInput value={teamName} onChangeText={setTeamName} placeholder="Team name (optional)" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
            {postType === 'NEED_PLAYERS' ? (
              <TextInput value={spotsNeeded} onChangeText={setSpotsNeeded} keyboardType="numeric" placeholder="Players needed" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
            ) : null}
            <TextInput value={notes} onChangeText={setNotes} placeholder="Format / fee split notes" placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
            <Pressable
              disabled={submitting}
              onPress={() => void handleCreate()}
              style={[styles.actionBtn, { backgroundColor: colors.brand }]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>
                {submitting ? tr('Publishing...', 'पोस्ट हो रहा है...') : tr('Publish Opening', 'प्रकाशित करें')}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  headerSub: { fontSize: 11.5 },
  postBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  postBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 36 },
  segWrap: { flexDirection: 'row', padding: 3, borderRadius: 11, gap: 4 },
  segBtn: { flex: 1, minHeight: 38, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segText: { fontSize: 12.5, fontWeight: '700' },
  searchInput: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  sportChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: { borderWidth: 1, borderRadius: 16, padding: 20, gap: 6, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '800' },
  emptySub: { fontSize: 12.5, textAlign: 'center' },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  kicker: { fontSize: 11.5, fontWeight: '600' },
  spotText: { fontSize: 11.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12.5, fontVariant: ['tabular-nums'] },
  noteText: { fontSize: 12.5, lineHeight: 18 },
  ownerWrap: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 8 },
  reqName: { fontSize: 13, fontWeight: '700', flex: 1 },
  miniBtn: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  secondaryBtn: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  actionBtn: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, padding: 18, gap: 10 },
  sheetTitle: { fontSize: 16, fontWeight: '800' },
  input: { minHeight: 42, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 13 },
});

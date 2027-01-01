import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bell, CheckCircle2, Clock, Plus, Users, Wallet } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { triggerLightHaptic } from '../../utils/haptics';
import {
  teamOpsApi,
  type TeamFeeCycle,
  type TeamRsvpStatus,
  type TeamRsvpSummary,
} from '../../services/teamOpsApi';

interface Props {
  teamId: string;
  isMember: boolean;
  isLeader: boolean;
}

export function TeamMatchOpsSection({ teamId, isMember, isLeader }: Props) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'rsvp' | 'fees'>('rsvp');
  const [rsvp, setRsvp] = useState<TeamRsvpSummary | null>(null);
  const [fees, setFees] = useState<TeamFeeCycle[]>([]);
  const [canManage, setCanManage] = useState(isLeader);
  const [loading, setLoading] = useState(false);
  const [savingRsvp, setSavingRsvp] = useState(false);
  const [busyKey, setBusyKey] = useState('');

  const [showNewFee, setShowNewFee] = useState(false);
  const [feeTitle, setFeeTitle] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [creatingFee, setCreatingFee] = useState(false);

  const loadAll = useCallback(async () => {
    if (!teamId || !isMember) return;
    setLoading(true);
    try {
      const [rsvpRes, feeRes] = await Promise.all([
        teamOpsApi.getRsvp(teamId, 'next-match'),
        teamOpsApi.getFees(teamId),
      ]);
      setRsvp(rsvpRes);
      setFees(feeRes.cycles || []);
      setCanManage(Boolean(feeRes.canManage || isLeader));
    } catch {
      // keep silent if unauthorized
    } finally {
      setLoading(false);
    }
  }, [teamId, isMember, isLeader]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!isMember) return null;

  const handleRsvp = async (status: TeamRsvpStatus) => {
    triggerLightHaptic();
    setSavingRsvp(true);
    try {
      const res = await teamOpsApi.saveRsvp(teamId, {
        fixtureKey: 'next-match',
        fixtureTitle: 'Next Match',
        status,
      });
      setRsvp((prev) =>
        prev
          ? { ...prev, myStatus: status, counts: res.counts, responses: res.responses }
          : {
              fixtureKey: 'next-match',
              counts: res.counts,
              myStatus: status,
              myNote: '',
              responses: res.responses,
              canManage: isLeader,
            }
      );
      showToast(tr('Availability updated', 'उपलब्धता अपडेट हुई'), 'ok');
    } catch {
      showToast(tr('Could not update RSVP', 'RSVP अपडेट नहीं हुआ'), 'err');
    } finally {
      setSavingRsvp(false);
    }
  };

  const handleCreateFee = async () => {
    const amt = Number(feeAmount);
    if (!feeTitle.trim() || !Number.isFinite(amt) || amt < 1) {
      showToast(tr('Enter valid title and amount', 'सही शीर्षक और राशि भरें'), 'err');
      return;
    }
    setCreatingFee(true);
    try {
      const created = await teamOpsApi.createFeeCycle(teamId, {
        title: feeTitle.trim(),
        amountPerPlayer: Math.round(amt),
      });
      setFees((prev) => [created, ...prev]);
      setFeeTitle('');
      setFeeAmount('');
      setShowNewFee(false);
      showToast(tr('Fee cycle created', 'फीस चक्र बन गया'), 'ok');
    } catch {
      showToast(tr('Could not create fee cycle', 'फीस चक्र नहीं बना'), 'err');
    } finally {
      setCreatingFee(false);
    }
  };

  const handleTogglePaid = async (
    cycleId: string,
    memberUserId: string,
    status: 'PAID' | 'PENDING'
  ) => {
    const key = `${cycleId}:${memberUserId}`;
    triggerLightHaptic();
    setBusyKey(key);
    try {
      const updated = await teamOpsApi.updateFeeEntry(
        teamId,
        cycleId,
        memberUserId,
        status === 'PAID' ? 'PENDING' : 'PAID'
      );
      setFees((prev) => prev.map((c) => (c.id === cycleId ? updated : c)));
    } catch {
      showToast(tr('Could not update payment', 'भुगतान अपडेट नहीं हुआ'), 'err');
    } finally {
      setBusyKey('');
    }
  };

  const handleRemind = async (cycleId: string, memberUserId: string) => {
    triggerLightHaptic();
    setBusyKey(`rem:${cycleId}:${memberUserId}`);
    try {
      await teamOpsApi.sendFeeReminder(teamId, cycleId, memberUserId);
      showToast(tr('Reminder sent', 'रिमाइंडर भेजा गया'), 'ok');
    } catch {
      showToast(tr('Could not send reminder', 'रिमाइंडर नहीं गया'), 'err');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {tr('Match Day Ops', 'मैच डे ऑप्स')}
          </Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            {tr('RSVP check-in · Team fee tracker', 'RSVP · टीम फीस ट्रैकर')}
          </Text>
        </View>
        <View style={[styles.switchWrap, { backgroundColor: colors.surfaceMuted }]}>
          <Pressable
            onPress={() => setTab('rsvp')}
            style={[
              styles.switchBtn,
              tab === 'rsvp' && { backgroundColor: colors.brand },
            ]}
          >
            <Users size={13} color={tab === 'rsvp' ? '#FFFFFF' : colors.muted} />
            <Text style={[styles.switchText, { color: tab === 'rsvp' ? '#FFFFFF' : colors.text }]}>
              RSVP
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('fees')}
            style={[
              styles.switchBtn,
              tab === 'fees' && { backgroundColor: colors.brand },
            ]}
          >
            <Wallet size={13} color={tab === 'fees' ? '#FFFFFF' : colors.muted} />
            <Text style={[styles.switchText, { color: tab === 'fees' ? '#FFFFFF' : colors.text }]}>
              {tr('Fees', 'फीस')}
            </Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="small" color={colors.brand} style={{ marginVertical: 14 }} />
      ) : tab === 'rsvp' ? (
        <View style={{ gap: 10 }}>
          <View style={styles.rsvpRow}>
            {([
              { key: 'IN' as const, label: tr("I'm In", 'मैं हूँ'), count: rsvp?.counts.IN ?? 0, activeColor: '#059669' },
              { key: 'MAYBE' as const, label: tr('Maybe', 'शायद'), count: rsvp?.counts.MAYBE ?? 0, activeColor: '#D97706' },
              { key: 'OUT' as const, label: tr('Out', 'नहीं'), count: rsvp?.counts.OUT ?? 0, activeColor: '#DC2626' },
            ]).map((opt) => {
              const active = rsvp?.myStatus === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  disabled={savingRsvp}
                  onPress={() => void handleRsvp(opt.key)}
                  style={[
                    styles.rsvpBtn,
                    {
                      backgroundColor: active ? opt.activeColor : colors.surfaceMuted,
                      borderColor: active ? opt.activeColor : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.rsvpLabel, { color: active ? '#FFFFFF' : colors.text }]}>
                    {opt.label}
                  </Text>
                  <Text style={[styles.rsvpCount, { color: active ? 'rgba(255,255,255,0.88)' : colors.muted }]}>
                    {opt.count}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {rsvp && rsvp.responses.length > 0 ? (
            <View style={[styles.listBox, { borderColor: colors.border }]}>
              {rsvp.responses.slice(0, 8).map((row) => (
                <View key={row.id} style={[styles.listRow, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>
                    {row.userName}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color:
                        row.status === 'IN'
                          ? '#059669'
                          : row.status === 'OUT'
                            ? '#DC2626'
                            : '#D97706',
                    }}
                  >
                    {row.status}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.empty, { color: colors.muted }]}>
              {tr('Tap above to mark your next match availability.', 'अगले मैच की उपलब्धता के लिए ऊपर टैप करें।')}
            </Text>
          )}
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {canManage ? (
            <Pressable
              onPress={() => setShowNewFee((v) => !v)}
              style={[styles.addBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
            >
              <Plus size={14} color={colors.text} />
              <Text style={[styles.addBtnText, { color: colors.text }]}>
                {showNewFee ? tr('Cancel', 'रद्द करें') : tr('New Fee Cycle', 'नया फीस चक्र')}
              </Text>
            </Pressable>
          ) : null}

          {showNewFee && canManage ? (
            <View style={[styles.formBox, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
              <TextInput
                value={feeTitle}
                onChangeText={setFeeTitle}
                placeholder={tr('e.g. Sunday Turf Slot', 'जैसे रविवार टर्फ फीस')}
                placeholderTextColor={colors.muted}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              />
              <TextInput
                value={feeAmount}
                onChangeText={setFeeAmount}
                keyboardType="numeric"
                placeholder={tr('Amount per player (₹)', 'प्रति खिलाड़ी राशि (₹)')}
                placeholderTextColor={colors.muted}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              />
              <Pressable
                disabled={creatingFee}
                onPress={() => void handleCreateFee()}
                style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
              >
                <Text style={styles.primaryBtnText}>
                  {creatingFee ? tr('Creating...', 'बन रहा है...') : tr('Create Cycle', 'चक्र बनाएं')}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {fees.length === 0 ? (
            <Text style={[styles.empty, { color: colors.muted }]}>
              {tr('No fee trackers yet.', 'अभी कोई फीस ट्रैकर नहीं है।')}
            </Text>
          ) : (
            fees.map((cycle) => {
              const pct =
                cycle.totalExpected > 0
                  ? Math.round((cycle.totalCollected / cycle.totalExpected) * 100)
                  : 0;
              return (
                <View key={cycle.id} style={[styles.cycleBox, { borderColor: colors.border }]}>
                  <View style={styles.headerRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cycleTitle, { color: colors.text }]}>{cycle.title}</Text>
                      <Text style={[styles.cycleMeta, { color: colors.muted }]}>
                        ₹{cycle.amountPerPlayer}/player · {cycle.paidCount}/{cycle.totalCount} paid · {pct}%
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
                    <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.brand }]} />
                  </View>
                  {cycle.entries.slice(0, 10).map((entry) => {
                    const isPaid = entry.status === 'PAID';
                    const key = `${cycle.id}:${entry.userId}`;
                    return (
                      <View key={entry.userId} style={styles.entryRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                          {isPaid ? (
                            <CheckCircle2 size={14} color="#059669" />
                          ) : (
                            <Clock size={14} color="#D97706" />
                          )}
                          <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>
                            {entry.userName}
                          </Text>
                        </View>
                        {canManage ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            {!isPaid ? (
                              <Pressable
                                disabled={busyKey === `rem:${key}`}
                                onPress={() => void handleRemind(cycle.id, entry.userId)}
                                style={[styles.iconBtn, { borderColor: colors.border }]}
                                hitSlop={6}
                              >
                                <Bell size={13} color={colors.muted} />
                              </Pressable>
                            ) : null}
                            <Pressable
                              disabled={busyKey === key}
                              onPress={() => void handleTogglePaid(cycle.id, entry.userId, entry.status)}
                              style={[
                                styles.statusBtn,
                                { backgroundColor: isPaid ? 'rgba(5,150,105,0.14)' : colors.text },
                              ]}
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '800',
                                  color: isPaid ? '#059669' : colors.surface,
                                }}
                              >
                                {isPaid ? tr('Paid', 'भुगतान') : tr('Mark Paid', 'पेड')}
                              </Text>
                            </Pressable>
                          </View>
                        ) : (
                          <Text
                            style={{
                              fontSize: 11.5,
                              fontWeight: '700',
                              color: isPaid ? '#059669' : '#D97706',
                            }}
                          >
                            ₹{entry.amount} · {isPaid ? 'Paid' : 'Pending'}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginHorizontal: 14,
    marginTop: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 11.5, marginTop: 2 },
  switchWrap: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    gap: 3,
  },
  switchBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  switchText: { fontSize: 11.5, fontWeight: '700' },
  rsvpRow: { flexDirection: 'row', gap: 8 },
  rsvpBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  rsvpLabel: { fontSize: 12.5, fontWeight: '800' },
  rsvpCount: { fontSize: 11, fontWeight: '700', fontVariant: ['tabular-nums'] },
  listBox: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowName: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  empty: { fontSize: 12.5, paddingVertical: 4 },
  addBtn: {
    minHeight: 42,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addBtnText: { fontSize: 12.5, fontWeight: '700' },
  formBox: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 8 },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    fontSize: 13,
  },
  primaryBtn: {
    minHeight: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  cycleBox: { borderWidth: 1, borderRadius: 12, padding: 11, gap: 8 },
  cycleTitle: { fontSize: 13.5, fontWeight: '800' },
  cycleMeta: { fontSize: 11.5, fontVariant: ['tabular-nums'], marginTop: 1 },
  progressTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%' },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBtn: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

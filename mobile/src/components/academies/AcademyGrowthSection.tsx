import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Award, Calendar, CheckCircle2, ClipboardList, Users } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { triggerLightHaptic } from '../../utils/haptics';
import {
  academyGrowthApi,
  type AcademyReportCardItem,
  type AcademyTrialSlotItem,
} from '../../services/academyGrowthApi';

interface Props {
  academyId: string;
}

export function AcademyGrowthSection({ academyId }: Props) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'trials' | 'reports'>('trials');
  const [slots, setSlots] = useState<AcademyTrialSlotItem[]>([]);
  const [reports, setReports] = useState<AcademyReportCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  const loadSlots = useCallback(async () => {
    if (!academyId) return;
    setLoading(true);
    try {
      const res = await academyGrowthApi.getTrialSlots(academyId);
      setSlots(res.slots || []);
    } catch {
      // non-fatal
    } finally {
      setLoading(false);
    }
  }, [academyId]);

  const loadReports = useCallback(async () => {
    if (!academyId || !user) return;
    try {
      const res = await academyGrowthApi.getReportCards(academyId);
      setReports(res.reportCards || []);
    } catch {
      // non-fatal
    }
  }, [academyId, user]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  useEffect(() => {
    if (tab === 'reports' && user) {
      void loadReports();
    }
  }, [tab, user, loadReports]);

  const handleToggleBook = async (slot: AcademyTrialSlotItem) => {
    if (!user) {
      showToast(tr('Sign in to book a trial slot.', 'ट्रायल सीट बुक करने के लिए साइन इन करें।'), 'info');
      return;
    }
    triggerLightHaptic();
    setBusyId(slot.id);
    try {
      const updated = slot.isBookedByMe
        ? await academyGrowthApi.cancelTrialBooking(academyId, slot.id)
        : await academyGrowthApi.bookTrialSlot(academyId, slot.id);
      setSlots((prev) => prev.map((s) => (s.id === slot.id ? updated : s)));
      showToast(
        slot.isBookedByMe
          ? tr('Booking cancelled', 'बुकिंग रद्द हुई')
          : tr('Trial seat booked!', 'ट्रायल सीट बुक हो गई!'),
        'ok'
      );
    } catch (err: any) {
      showToast(
        err?.response?.data?.error || tr('Could not update booking', 'बुकिंग अपडेट नहीं हुई'),
        'err'
      );
    } finally {
      setBusyId('');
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
            {tr('Trials & Report Cards', 'ट्रायल्स और रिपोर्ट कार्ड')}
          </Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            {tr('Live seats · Coach ratings', 'लाइव सीटें · कोच मूल्यांकन')}
          </Text>
        </View>
        <View style={[styles.switchWrap, { backgroundColor: colors.surfaceMuted }]}>
          <Pressable
            onPress={() => setTab('trials')}
            style={[styles.switchBtn, tab === 'trials' && { backgroundColor: colors.brand }]}
          >
            <Calendar size={13} color={tab === 'trials' ? '#FFFFFF' : colors.muted} />
            <Text style={[styles.switchText, { color: tab === 'trials' ? '#FFFFFF' : colors.text }]}>
              {tr('Trials', 'ट्रायल')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('reports')}
            style={[styles.switchBtn, tab === 'reports' && { backgroundColor: colors.brand }]}
          >
            <ClipboardList size={13} color={tab === 'reports' ? '#FFFFFF' : colors.muted} />
            <Text style={[styles.switchText, { color: tab === 'reports' ? '#FFFFFF' : colors.text }]}>
              {tr('Reports', 'रिपोर्ट')}
            </Text>
          </Pressable>
        </View>
      </View>

      {tab === 'trials' ? (
        loading ? (
          <ActivityIndicator size="small" color={colors.brand} style={{ marginVertical: 14 }} />
        ) : slots.length === 0 ? (
          <Text style={[styles.empty, { color: colors.muted }]}>
            {tr('No trial slots published yet.', 'अभी कोई ट्रायल स्लॉट उपलब्ध नहीं है।')}
          </Text>
        ) : (
          <View style={{ gap: 8 }}>
            {slots.map((slot) => {
              const isFull = slot.seatsLeft === 0 && !slot.isBookedByMe;
              const d = new Date(slot.slotDate);
              const dateStr = Number.isNaN(d.getTime())
                ? ''
                : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
              return (
                <View key={slot.id} style={[styles.slotRow, { borderColor: colors.border }]}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.slotTitle, { color: colors.text }]}>
                      {slot.sport} · {slot.batchLabel}
                    </Text>
                    <Text style={[styles.slotMeta, { color: colors.muted }]}>
                      {dateStr} · {slot.timeWindow}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Users size={11} color={colors.muted} />
                      <Text style={[styles.slotMeta, { color: colors.muted }]}>
                        {slot.seatsLeft}/{slot.maxSeats} {tr('seats left', 'सीटें बाकी')} ·{' '}
                        {slot.feeAmount > 0 ? `₹${slot.feeAmount}` : tr('Free', 'मुफ़्त')}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    disabled={busyId === slot.id || isFull || slot.status === 'CLOSED'}
                    onPress={() => void handleToggleBook(slot)}
                    style={[
                      styles.bookBtn,
                      {
                        backgroundColor: slot.isBookedByMe
                          ? 'rgba(5,150,105,0.14)'
                          : isFull || slot.status === 'CLOSED'
                            ? colors.surfaceMuted
                            : colors.brand,
                      },
                    ]}
                  >
                    {slot.isBookedByMe ? (
                      <CheckCircle2 size={14} color="#059669" />
                    ) : null}
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: slot.isBookedByMe
                          ? '#059669'
                          : isFull || slot.status === 'CLOSED'
                            ? colors.muted
                            : '#FFFFFF',
                      }}
                    >
                      {slot.isBookedByMe
                        ? tr('Booked', 'बुक')
                        : isFull
                          ? tr('Full', 'फुल')
                          : tr('Book', 'बुक करें')}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )
      ) : !user ? (
        <Text style={[styles.empty, { color: colors.muted }]}>
          {tr('Sign in to view your report cards.', 'अपने रिपोर्ट कार्ड देखने के लिए साइन इन करें।')}
        </Text>
      ) : reports.length === 0 ? (
        <Text style={[styles.empty, { color: colors.muted }]}>
          {tr('No coach report cards published yet.', 'अभी कोई रिपोर्ट कार्ड नहीं है।')}
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          {reports.map((rc) => (
            <View key={rc.id} style={[styles.reportCard, { borderColor: colors.border }]}>
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.slotTitle, { color: colors.text }]}>
                    {rc.studentName} · {rc.termLabel}
                  </Text>
                  <Text style={[styles.slotMeta, { color: colors.muted }]}>
                    {rc.sport} · {tr('Coach', 'कोच')} {rc.coachName}
                  </Text>
                </View>
                <View style={[styles.overallBadge, { backgroundColor: colors.brandSoft }]}>
                  <Award size={12} color={colors.brand} />
                  <Text style={[styles.overallText, { color: colors.brand }]}>
                    {rc.scores.overall}/10
                  </Text>
                </View>
              </View>
              <View style={styles.metricRow}>
                {[
                  { label: tr('Fit', 'फिटनेस'), val: rc.scores.fitness },
                  { label: tr('Tech', 'तकनीक'), val: rc.scores.technique },
                  { label: tr('Disc', 'अनुशासन'), val: rc.scores.discipline },
                  { label: tr('IQ', 'गेम IQ'), val: rc.scores.matchSense },
                ].map((m) => (
                  <View key={m.label} style={[styles.metricBox, { backgroundColor: colors.surfaceMuted }]}>
                    <Text style={[styles.metricLabel, { color: colors.muted }]}>{m.label}</Text>
                    <Text style={[styles.metricVal, { color: colors.text }]}>{m.val}</Text>
                  </View>
                ))}
              </View>
              {rc.coachNote ? (
                <Text style={[styles.noteText, { color: colors.text }]}>{rc.coachNote}</Text>
              ) : null}
            </View>
          ))}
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
  switchWrap: { flexDirection: 'row', padding: 3, borderRadius: 10, gap: 3 },
  switchBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  switchText: { fontSize: 11.5, fontWeight: '700' },
  empty: { fontSize: 12.5, paddingVertical: 4 },
  slotRow: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  slotTitle: { fontSize: 13.5, fontWeight: '800' },
  slotMeta: { fontSize: 11.5, fontVariant: ['tabular-nums'] },
  bookBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reportCard: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  overallBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  overallText: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  metricRow: { flexDirection: 'row', gap: 6 },
  metricBox: { flex: 1, borderRadius: 8, paddingVertical: 6, alignItems: 'center' },
  metricLabel: { fontSize: 10, fontWeight: '700' },
  metricVal: { fontSize: 13, fontWeight: '900', fontVariant: ['tabular-nums'] },
  noteText: { fontSize: 12, lineHeight: 17 },
});

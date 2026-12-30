import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Calendar, LogIn, X } from 'lucide-react-native';
import {
  academiesApi,
  type AcademyData,
  type AcademyEnquiryThread,
} from '../../services/academiesApi';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../api/client';
import { COLORS } from '../../theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../theme/themedPalette';
import { useSingleActiveForm } from '../../utils/formManager';

const TIME_SLOTS = [
  'Morning (6:00 AM – 9:00 AM)',
  'Afternoon (3:00 PM – 5:00 PM)',
  'Evening (5:00 PM – 8:00 PM)',
];

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;

function getTomorrowIso(): string {
  const d = new Date(Date.now() + 86_400_000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface BookTrialModalProps {
  visible: boolean;
  academy: AcademyData | null;
  defaultSport?: string;
  onClose: () => void;
  onBooked: (thread: AcademyEnquiryThread) => void;
}

export function BookTrialModal({
  visible,
  academy,
  defaultSport,
  onClose,
  onBooked,
}: BookTrialModalProps) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { user } = useAuth();
  useSingleActiveForm('book-trial', visible, onClose);

  const sportOptions = useMemo(() => {
    const names = (academy?.sports || [])
      .map((s) => s.sportName?.trim())
      .filter((s): s is string => Boolean(s));
    return Array.from(new Set(names));
  }, [academy]);

  const [sportName, setSportName] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTomorrowIso);
  const [preferredSlot, setPreferredSlot] = useState(TIME_SLOTS[0]);
  const [experienceLevel, setExperienceLevel] = useState<string>('Beginner');
  const [ageGroup, setAgeGroup] = useState('');
  const [mobile, setMobile] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !academy) return;
    setSportName(defaultSport || sportOptions[0] || '');
    setPreferredDate(getTomorrowIso());
    setPreferredSlot(TIME_SLOTS[0]);
    setExperienceLevel('Beginner');
    setAgeGroup('');
    setMobile(user?.phone || '');
    setNote('');
    setError(null);
  }, [visible, academy, defaultSport, sportOptions, user?.phone]);

  if (!academy) return null;

  const handleSubmit = async () => {
    if (!user) {
      onClose();
      router.push('/login');
      return;
    }
    const cleanSport = sportName.trim() || 'General Training';
    const cleanDate = preferredDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      setError('Enter a valid preferred date in YYYY-MM-DD format.');
      return;
    }

    const matchedProgram = (academy.sports || []).find(
      (s) => s.sportName?.toLowerCase() === cleanSport.toLowerCase()
    );

    const summaryMsg =
      note.trim() ||
      `Hi, I would like to book a ${cleanSport} trial session (${experienceLevel}) on ${cleanDate} during ${preferredSlot}.`;

    setSubmitting(true);
    setError(null);
    try {
      const res = await academiesApi.startEnquiry(academy.id, {
        message: summaryMsg,
        sportInterest: cleanSport,
        ageGroup: ageGroup.trim() || undefined,
        mobile: mobile.trim() || undefined,
        enquiryKind: 'TRIAL_BOOKING',
        trialBooking: {
          sportProgramId: matchedProgram?.id || undefined,
          sportName: cleanSport,
          preferredDate: cleanDate,
          preferredSlot,
          experienceLevel,
        },
      });
      onBooked(res.thread);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Could not send trial request. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.title}>Book a Trial Session</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {academy.name} · {academy.city}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {!user ? (
            <View style={styles.guestBox}>
              <Text style={styles.guestTitle}>Sign in required</Text>
              <Text style={styles.guestText}>
                Sign in with your MaidanLive account to send a trial request and track
                confirmation updates from the academy.
              </Text>
              <Pressable
                onPress={() => {
                  onClose();
                  router.push('/login');
                }}
                style={styles.primaryBtn}
              >
                <LogIn size={16} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>Sign In to Book Trial</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
            >
              {academy.feeDetails?.trialClassAvailable ? (
                <View style={styles.trialBadgeBox}>
                  <Calendar size={14} color={COLORS.emerald} />
                  <Text style={styles.trialBadgeText}>
                    {academy.feeDetails.freeTrialAvailable
                      ? 'Free trial session available'
                      : academy.feeDetails.trialFee
                      ? `Trial fee: ₹${academy.feeDetails.trialFee.toLocaleString('en-IN')}`
                      : 'Trial session available — confirm fee with academy'}
                  </Text>
                </View>
              ) : null}

              {error ? (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{error}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Sport</Text>
              {sportOptions.length > 0 ? (
                <View style={styles.chipWrap}>
                  {sportOptions.map((sp) => {
                    const active = sportName === sp;
                    return (
                      <Pressable
                        key={sp}
                        onPress={() => setSportName(sp)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {sp}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <TextInput
                  value={sportName}
                  onChangeText={setSportName}
                  placeholder="e.g. Cricket, Football"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              )}

              <Text style={styles.label}>Preferred Date (YYYY-MM-DD)</Text>
              <TextInput
                value={preferredDate}
                onChangeText={setPreferredDate}
                placeholder="2026-12-30"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                style={styles.input}
              />

              <Text style={styles.label}>Preferred Slot</Text>
              <View style={styles.slotStack}>
                {TIME_SLOTS.map((slot) => {
                  const active = preferredSlot === slot;
                  return (
                    <Pressable
                      key={slot}
                      onPress={() => setPreferredSlot(slot)}
                      style={[styles.slotRow, active && styles.slotRowActive]}
                    >
                      <Text
                        style={[styles.slotText, active && styles.slotTextActive]}
                      >
                        {slot}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Experience Level</Text>
              <View style={styles.chipWrap}>
                {EXPERIENCE_LEVELS.map((lvl) => {
                  const active = experienceLevel === lvl;
                  return (
                    <Pressable
                      key={lvl}
                      onPress={() => setExperienceLevel(lvl)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {lvl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.label}>Age Group (optional)</Text>
                  <TextInput
                    value={ageGroup}
                    onChangeText={setAgeGroup}
                    placeholder="e.g. U-16"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.label}>Mobile (optional)</Text>
                  <TextInput
                    value={mobile}
                    onChangeText={setMobile}
                    placeholder="Phone number"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.label}>Message (optional)</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Share your playing background or questions..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={[styles.input, { minHeight: 74, paddingTop: 10 }]}
              />

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={submitting}
                style={[styles.primaryBtn, submitting && { opacity: 0.65 }]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <>
                    <Calendar size={16} color={COLORS.white} />
                    <Text style={styles.primaryBtnText}>Send Trial Request</Text>
                  </>
                )}
              </Pressable>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.78)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.borderStrong,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestBox: {
    padding: 20,
    gap: 12,
  },
  guestTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  guestText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  body: {
    padding: 18,
    paddingBottom: 28,
    gap: 10,
  },
  trialBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  trialBadgeText: {
    color: COLORS.emerald,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  errBox: {
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 10,
    padding: 10,
  },
  errText: {
    color: COLORS.live,
    fontSize: 12,
    fontWeight: '600',
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  input: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: COLORS.brand,
  },
  slotStack: {
    gap: 7,
  },
  slotRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  slotRowActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  slotText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  slotTextActive: {
    color: COLORS.brand,
    fontWeight: '800',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    marginTop: 6,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
});

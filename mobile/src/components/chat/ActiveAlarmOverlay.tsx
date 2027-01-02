import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import { AlarmClock, BellOff, Clock3, Users } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { getSocketClient } from '../../socket/client';
import {
  isNoteReminderExpired,
  type NoteReminderItem,
  notesApi,
} from '../../services/notesApi';
import { presentNoteInviteLocalNotification } from '../../services/pushService';
import {
  clearSnooze,
  isNoteActiveAlarmForUser,
  loadFiredAlarmMap,
  loadSnoozeMap,
  markAlarmFired,
  playToneClip,
  snoozeAlarmFiveMin,
  stopToneClip,
  syncNoteAlarmNotifications,
} from '../../utils/noteAlarmService';

const DUE_LOOKBACK_MS = 10 * 60 * 1000;
const ALARM_RING_SECONDS = 60;

export function ActiveAlarmOverlay() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();

  const [notes, setNotes] = useState<NoteReminderItem[]>([]);
  const [ringingNote, setRingingNote] = useState<NoteReminderItem | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(ALARM_RING_SECONDS);
  const notesRef = useRef<NoteReminderItem[]>([]);
  notesRef.current = notes;
  const ringingRef = useRef<NoteReminderItem | null>(null);
  ringingRef.current = ringingNote;
  const userIdRef = useRef<string>('');
  userIdRef.current = user?.id || '';
  const notifiedInvitesRef = useRef<Set<string>>(new Set());
  const initialLoadDoneRef = useRef(false);
  const autoSnoozeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopRingTimers = useCallback(() => {
    if (autoSnoozeTimerRef.current) {
      clearTimeout(autoSnoozeTimerRef.current);
      autoSnoozeTimerRef.current = null;
    }
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  const stopAllVibration = useCallback(() => {
    if (Platform.OS !== 'web') {
      try {
        Vibration.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const triggerAlarm = useCallback(
    async (note: NoteReminderItem) => {
      if (ringingRef.current?.id === note.id) return;
      stopRingTimers();
      setRingingNote(note);
      ringingRef.current = note;
      setSecondsLeft(ALARM_RING_SECONDS);

      if (Platform.OS !== 'web') {
        try {
          Vibration.vibrate([0, 500, 300, 500], true);
        } catch {
          // ignore
        }
      }

      // Live 1-second countdown
      const startedAt = Date.now();
      countdownRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setSecondsLeft(Math.max(0, ALARM_RING_SECONDS - elapsed));
      }, 1000);

      // If user does NOT dismiss within 60 seconds, automatically re-ring after 5 minutes
      autoSnoozeTimerRef.current = setTimeout(() => {
        const active = ringingRef.current;
        const uid = userIdRef.current;
        stopRingTimers();
        stopAllVibration();
        setRingingNote(null);
        ringingRef.current = null;
        void stopToneClip();
        if (active && uid && active.id === note.id) {
          void snoozeAlarmFiveMin(uid, active);
        }
      }, ALARM_RING_SECONDS * 1000);

      // Loop tone clip continuously for 1 full minute (60s)
      await playToneClip({
        toneType: note.toneType,
        defaultToneId: note.defaultToneId,
        customToneUrl: note.customToneUrl,
        startSec: 0,
        durationSec: Math.min(10, Math.max(1, note.customToneDurationSec || 10)),
        maxPlaySeconds: ALARM_RING_SECONDS,
        loop: true,
      });
    },
    [stopAllVibration, stopRingTimers]
  );

  const checkDueAlarms = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid || ringingRef.current) return;
    const list = notesRef.current;
    if (list.length === 0) return;

    const now = Date.now();
    const [firedMap, snoozeMap] = await Promise.all([
      loadFiredAlarmMap(uid),
      loadSnoozeMap(uid),
    ]);

    for (const note of list) {
      if (!isNoteActiveAlarmForUser(note, uid)) continue;

      const snoozeAt = snoozeMap[note.id];
      if (snoozeAt && now >= snoozeAt && now - snoozeAt <= DUE_LOOKBACK_MS) {
        await clearSnooze(uid, note.id);
        await triggerAlarm(note);
        return;
      }

      if (!note.reminderAt) continue;
      const fireMs = new Date(note.reminderAt).getTime();
      if (Number.isNaN(fireMs)) continue;
      if (firedMap[note.id] === note.reminderAt) continue;
      if (now >= fireMs && now - fireMs <= DUE_LOOKBACK_MS) {
        await markAlarmFired(uid, note.id, note.reminderAt);
        await triggerAlarm(note);
        return;
      }
    }
  }, [triggerAlarm]);

  const fetchAndSync = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) {
      setNotes([]);
      return;
    }
    try {
      const data = await notesApi.listNotes();
      const combined = [...data.mine, ...data.sharedIncoming];

      // Show interactive OS notification (with Set Reminder / Reject buttons)
      // when a brand-new incoming pending invite arrives while app is connected
      if (initialLoadDoneRef.current) {
        for (const inc of data.sharedIncoming) {
          const key = `${inc.id}:${inc.reminderAt || ''}`;
          if (
            inc.shareStatus === 'pending' &&
            !isNoteReminderExpired(inc.reminderAt) &&
            !notifiedInvitesRef.current.has(key)
          ) {
            notifiedInvitesRef.current.add(key);
            void presentNoteInviteLocalNotification(inc);
          }
        }
      } else {
        for (const inc of data.sharedIncoming) {
          if (inc.shareStatus === 'pending') {
            notifiedInvitesRef.current.add(`${inc.id}:${inc.reminderAt || ''}`);
          }
        }
        initialLoadDoneRef.current = true;
      }

      setNotes(combined);
      notesRef.current = combined;
      await syncNoteAlarmNotifications(combined, uid);
      await checkDueAlarms();
    } catch {
      // Non-fatal background sync
    }
  }, [checkDueAlarms]);

  useEffect(() => {
    if (!user?.id) {
      stopRingTimers();
      stopAllVibration();
      setNotes([]);
      setRingingNote(null);
      void stopToneClip();
      return;
    }
    void fetchAndSync();

    const socket = getSocketClient();
    const handleUpdate = () => void fetchAndSync();
    socket.on('note:reminder-updated', handleUpdate);

    const poll = setInterval(() => void checkDueAlarms(), 5_000);
    const appSub = AppState.addEventListener('change', (st: AppStateStatus) => {
      if (st === 'active') void fetchAndSync();
    });

    return () => {
      socket.off('note:reminder-updated', handleUpdate);
      clearInterval(poll);
      appSub.remove();
      stopRingTimers();
    };
  }, [user?.id, fetchAndSync, checkDueAlarms, stopRingTimers, stopAllVibration]);

  const handleDismiss = useCallback(async () => {
    const active = ringingRef.current;
    const uid = userIdRef.current;
    stopRingTimers();
    stopAllVibration();
    setRingingNote(null);
    ringingRef.current = null;
    await stopToneClip();
    if (active && uid) {
      await clearSnooze(uid, active.id);
    }
  }, [stopRingTimers, stopAllVibration]);

  const handleSnooze = useCallback(async () => {
    const active = ringingRef.current;
    const uid = userIdRef.current;
    stopRingTimers();
    stopAllVibration();
    setRingingNote(null);
    ringingRef.current = null;
    await stopToneClip();
    if (active && uid) {
      await snoozeAlarmFiveMin(uid, active);
    }
  }, [stopRingTimers, stopAllVibration]);

  if (!ringingNote) return null;

  const isTeamAlarm = Boolean(ringingNote.sharedWithConversationId);
  const isShared = Boolean(
    isTeamAlarm || (ringingNote.sharedWithUserId && ringingNote.shareStatus === 'approved')
  );
  const partnerName = isTeamAlarm
    ? ringingNote.sharedGroupName || tr('Team Group', 'टीम ग्रुप')
    : ringingNote.ownerId === user?.id
      ? ringingNote.sharedWithUser?.name
      : ringingNote.owner?.name;

  const formattedTime = ringingNote.reminderAt
    ? new Date(ringingNote.reminderAt).toLocaleString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      })
    : '';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => void handleDismiss()}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: isDark ? '#14171F' : '#FFFFFF',
              borderColor: ringingNote.color || colors.brand,
            },
          ]}
        >
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: `${ringingNote.color || '#EA580C'}22` },
            ]}
          >
            <AlarmClock size={34} color={ringingNote.color || '#EA580C'} strokeWidth={2.2} />
          </View>

          <Text style={[styles.kicker, { color: ringingNote.color || '#EA580C' }]}>
            {tr('REMINDER ALARM', 'रिमाइंडर अलार्म')}
          </Text>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {ringingNote.title}
          </Text>

          {ringingNote.content ? (
            <Text style={[styles.body, { color: colors.muted }]} numberOfLines={4}>
              {ringingNote.content}
            </Text>
          ) : null}

          <View style={styles.metaRow}>
            {formattedTime ? (
              <View style={[styles.metaPill, { backgroundColor: colors.surface }]}>
                <Clock3 size={13} color={colors.muted} />
                <Text style={[styles.metaText, { color: colors.muted }]}>{formattedTime}</Text>
              </View>
            ) : null}
            {isShared && partnerName ? (
              <View style={[styles.metaPill, { backgroundColor: `${colors.brand}1A` }]}>
                <Users size={13} color={colors.brand} />
                <Text style={[styles.metaText, { color: colors.brand }]}>
                  {tr(`With ${partnerName}`, `${partnerName} के साथ`)}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={[styles.metaText, { color: colors.muted, marginTop: 2, textAlign: 'center' }]}>
            {tr(
              `Ringing • ${secondsLeft}s left (auto-rings in 5 min if missed)`,
              `बज रहा है • ${secondsLeft}s बाकी (बंद न करने पर 5 मिनट बाद फिर बजेगा)`
            )}
          </Text>

          <View style={styles.actions}>
            <Pressable
              onPress={() => void handleSnooze()}
              style={[
                styles.secondaryBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Clock3 size={16} color={colors.text} />
              <Text style={[styles.secondaryText, { color: colors.text }]}>
                {tr('Snooze 5 min', '5 मिनट स्नूज़')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleDismiss()}
              style={[
                styles.primaryBtn,
                { backgroundColor: ringingNote.color || '#EA580C' },
              ]}
            >
              <BellOff size={16} color="#FFFFFF" />
              <Text style={styles.primaryText}>{tr('Dismiss', 'बंद करें')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 22,
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  body: {
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
  },
  secondaryText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});

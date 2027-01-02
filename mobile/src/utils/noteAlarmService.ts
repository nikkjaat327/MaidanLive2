import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { Audio } from 'expo-av';
import { ensureAndroidNotificationChannels } from '../services/pushService';
import {
  type DefaultReminderToneId,
  MAX_CUSTOM_TONE_SECONDS,
  type NoteReminderItem,
  resolveNoteAudioUrl,
} from '../services/notesApi';

const SCHEDULED_IDS_KEY_PREFIX = 'ml_note_alarm_notifs_v1:';
const FIRED_MAP_KEY_PREFIX = 'ml_note_alarm_fired_v1:';
const SNOOZE_MAP_KEY_PREFIX = 'ml_note_alarm_snooze_v1:';

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += B64_CHARS[(triple >> 18) & 63];
    out += B64_CHARS[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? B64_CHARS[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[triple & 63] : '=';
  }
  return out;
}

function writeAscii(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function buildDefaultToneWavBytes(toneId: DefaultReminderToneId): Uint8Array {
  const sampleRate = 22050;
  let durationSec = 3.0;
  if (toneId === 'stadium_chime') durationSec = 3.2;
  else if (toneId === 'soft_bell') durationSec = 3.2;
  else if (toneId === 'sports_horn') durationSec = 2.8;

  const numSamples = Math.floor(sampleRate * durationSec);
  const dataBytes = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    if (toneId === 'classic_whistle') {
      const pulse =
        (t >= 0 && t < 0.55) || (t >= 0.85 && t < 1.4) || (t >= 1.7 && t < 2.65);
      if (pulse) {
        const localT = t < 0.85 ? t : t < 1.7 ? t - 0.85 : t - 1.7;
        const env = Math.min(1, localT / 0.025) * Math.exp(-localT * 0.45);
        const freq = 2680 + Math.sin(2 * Math.PI * 28 * t) * 95;
        sample = Math.sin(2 * Math.PI * freq * t) * 0.55 * env;
      }
    } else if (toneId === 'stadium_chime') {
      const notes = [
        { start: 0.0, freq: 523.25 },
        { start: 0.25, freq: 659.25 },
        { start: 0.5, freq: 783.99 },
        { start: 0.78, freq: 1046.5 },
        { start: 1.55, freq: 523.25 },
        { start: 1.8, freq: 659.25 },
        { start: 2.05, freq: 783.99 },
        { start: 2.33, freq: 1046.5 },
      ];
      for (const n of notes) {
        const dt = t - n.start;
        if (dt >= 0 && dt < 0.9) {
          const env = Math.min(1, dt / 0.015) * Math.exp(-dt * 4.2);
          sample +=
            (Math.sin(2 * Math.PI * n.freq * dt) +
              0.35 * Math.sin(2 * Math.PI * n.freq * 2 * dt)) *
            0.24 *
            env;
        }
      }
    } else if (toneId === 'soft_bell') {
      const strikes = [0.0, 0.35, 1.45, 1.8];
      for (const s of strikes) {
        const dt = t - s;
        if (dt >= 0 && dt < 1.1) {
          const env = Math.min(1, dt / 0.01) * Math.exp(-dt * 4.5);
          sample +=
            (Math.sin(2 * Math.PI * 880 * dt) * 0.55 +
              Math.sin(2 * Math.PI * 1760 * dt) * 0.28 +
              Math.sin(2 * Math.PI * 2637 * dt) * 0.14) *
            0.35 *
            env;
        }
      }
    } else if (toneId === 'sports_horn') {
      const active =
        (t >= 0 && t < 0.65) || (t >= 0.9 && t < 1.45) || (t >= 1.7 && t < 2.55);
      if (active) {
        const localT = t < 0.9 ? t : t < 1.7 ? t - 0.9 : t - 1.7;
        const env = Math.min(1, localT / 0.02);
        const f1 = 440;
        const f2 = 554.37;
        const raw =
          Math.sin(2 * Math.PI * f1 * t) * 0.4 +
          Math.sin(2 * Math.PI * f1 * 2 * t) * 0.18 +
          Math.sin(2 * Math.PI * f2 * t) * 0.35 +
          Math.sin(2 * Math.PI * f2 * 2 * t) * 0.14;
        sample = Math.tanh(raw * 1.4) * 0.52 * env;
      }
    }

    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return new Uint8Array(buf);
}

const cachedToneUris = new Map<DefaultReminderToneId, string>();

export async function getOfflineDefaultToneUri(
  toneId: DefaultReminderToneId
): Promise<string> {
  const existing = cachedToneUris.get(toneId);
  if (existing) return existing;

  const bytes = buildDefaultToneWavBytes(toneId);
  if (Platform.OS === 'web') {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    cachedToneUris.set(toneId, url);
    return url;
  }

  try {
    const dir = FileSystem.cacheDirectory;
    if (dir) {
      const target = `${dir}ml-tone-${toneId}-v1.wav`;
      const info = await FileSystem.getInfoAsync(target);
      if (!info.exists) {
        await FileSystem.writeAsStringAsync(target, bytesToBase64(bytes), {
          encoding: FileSystem.EncodingType.Base64,
        });
      }
      cachedToneUris.set(toneId, target);
      return target;
    }
  } catch {
    // Fallback to server tone URL
  }

  return resolveNoteAudioUrl(`/api/notes/tones/${toneId}`);
}

let activeSound: Audio.Sound | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let activePlayId = 0;

export async function stopToneClip(): Promise<void> {
  activePlayId += 1;
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  const snd = activeSound;
  activeSound = null;
  if (snd) {
    try {
      await snd.stopAsync();
    } catch {
      // ignore
    }
    try {
      await snd.unloadAsync();
    } catch {
      // ignore
    }
  }
}

export async function playToneClip(params: {
  toneType: 'default' | 'custom';
  defaultToneId?: DefaultReminderToneId;
  customToneUrl?: string;
  startSec?: number;
  durationSec?: number;
  maxPlaySeconds?: number;
  loop?: boolean;
  onFinished?: () => void;
}): Promise<boolean> {
  await stopToneClip();
  const playId = ++activePlayId;

  const capSec =
    typeof params.maxPlaySeconds === 'number' && params.maxPlaySeconds > 0
      ? Math.min(120, Math.max(1, params.maxPlaySeconds))
      : Math.min(
          MAX_CUSTOM_TONE_SECONDS,
          Math.max(1, Number(params.durationSec || MAX_CUSTOM_TONE_SECONDS))
        );
  const maxMs = capSec * 1000;

  let uri = '';
  if (params.toneType === 'custom' && params.customToneUrl) {
    uri = resolveNoteAudioUrl(params.customToneUrl);
  } else {
    uri = await getOfflineDefaultToneUri(params.defaultToneId || 'classic_whistle');
  }

  if (!uri || playId !== activePlayId) return false;

  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      staysActiveInBackground: false,
    }).catch(() => {});

    const startMs = Math.max(0, Math.round(Number(params.startSec || 0) * 1000));
    const { sound } = await Audio.Sound.createAsync(
      { uri },
      {
        shouldPlay: true,
        isLooping: Boolean(params.loop),
        positionMillis: startMs,
        volume: 1.0,
      }
    );

    if (playId !== activePlayId) {
      await sound.unloadAsync().catch(() => {});
      return false;
    }

    activeSound = sound;
    sound.setOnPlaybackStatusUpdate((status) => {
      if (playId !== activePlayId) return;
      if (!status.isLoaded) return;
      if (status.didJustFinish && !params.loop) {
        void stopToneClip();
        params.onFinished?.();
      }
    });

    // Cap playback duration (10s for previews/clips, 60s for active ringing alarms)
    stopTimer = setTimeout(() => {
      if (playId !== activePlayId) return;
      void stopToneClip();
      params.onFinished?.();
    }, maxMs + 150);

    return true;
  } catch {
    if (playId === activePlayId) {
      params.onFinished?.();
    }
    return false;
  }
}

export function isNoteActiveAlarmForUser(
  note: NoteReminderItem,
  currentUserId: string
): boolean {
  if (!note.reminderAt || note.isDone) return false;
  if (note.ownerId === currentUserId) return true;
  // Shared friend alarm ONLY rings AFTER the invited friend explicitly approves it
  if (note.sharedWithUserId === currentUserId && note.shareStatus === 'approved') {
    return true;
  }
  // Team/group alarm ONLY rings for a member AFTER that member approves it
  if (Array.isArray(note.recipients) && note.recipients.length > 0) {
    const mineEntry = note.recipients.find((r) => r.userId === currentUserId);
    if (mineEntry && mineEntry.status === 'approved') {
      return true;
    }
  }
  return false;
}

export async function syncNoteAlarmNotifications(
  allNotes: NoteReminderItem[],
  currentUserId: string
): Promise<void> {
  if (Platform.OS === 'web' || !currentUserId) return;
  const storageKey = `${SCHEDULED_IDS_KEY_PREFIX}${currentUserId}`;
  try {
    await ensureAndroidNotificationChannels();

    // Cancel previously scheduled note notifications for this user
    const rawPrev = await AsyncStorage.getItem(storageKey);
    if (rawPrev) {
      const prevIds = JSON.parse(rawPrev) as string[];
      if (Array.isArray(prevIds)) {
        await Promise.all(
          prevIds.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {}))
        );
      }
    }

    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') {
      await AsyncStorage.removeItem(storageKey);
      return;
    }

    const nowMs = Date.now();
    const nextIds: string[] = [];

    for (const note of allNotes) {
      if (!isNoteActiveAlarmForUser(note, currentUserId)) continue;
      const fireDate = new Date(note.reminderAt!);
      if (Number.isNaN(fireDate.getTime()) || fireDate.getTime() <= nowMs + 2000) continue;

      const isTeam = Boolean(note.sharedWithConversationId);
      const isShared = Boolean(
        isTeam || (note.sharedWithUserId && note.shareStatus === 'approved')
      );
      const partnerName = isTeam
        ? note.sharedGroupName || 'Team Group'
        : note.ownerId === currentUserId
          ? note.sharedWithUser?.name
          : note.owner?.name;
      const bodyParts: string[] = [];
      if (note.content) bodyParts.push(note.content.slice(0, 120));
      if (isShared && partnerName) {
        bodyParts.push(
          isTeam ? `Team alarm • ${partnerName}` : `Shared alarm with ${partnerName}`
        );
      }
      if (bodyParts.length === 0) bodyParts.push('Reminder alarm is ringing now.');

      try {
        const notifId = await Notifications.scheduleNotificationAsync({
          content: {
            title: `Alarm: ${note.title}`,
            body: bodyParts.join(' • '),
            sound: true,
            priority: Notifications.AndroidNotificationPriority.HIGH,
            data: {
              url: '/messages?openNotes=1',
              noteId: note.id,
              kind: 'note_alarm',
            },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: fireDate,
            ...(Platform.OS === 'android' ? { channelId: 'notes_reminders' } : {}),
          },
        });
        nextIds.push(notifId);
      } catch {
        // Skip invalid trigger safely
      }
    }

    await AsyncStorage.setItem(storageKey, JSON.stringify(nextIds));
  } catch {
    // Non-fatal
  }
}

export async function loadFiredAlarmMap(userId: string): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(`${FIRED_MAP_KEY_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function markAlarmFired(
  userId: string,
  noteId: string,
  reminderIso: string
): Promise<void> {
  try {
    const map = await loadFiredAlarmMap(userId);
    map[noteId] = reminderIso;
    // Keep map compact
    const entries = Object.entries(map);
    const trimmed = entries.length > 200 ? Object.fromEntries(entries.slice(-150)) : map;
    await AsyncStorage.setItem(`${FIRED_MAP_KEY_PREFIX}${userId}`, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
}

export async function loadSnoozeMap(userId: string): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(`${SNOOZE_MAP_KEY_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function snoozeAlarmFiveMin(
  userId: string,
  note: NoteReminderItem
): Promise<void> {
  const snoozeAt = Date.now() + 5 * 60 * 1000;
  try {
    const map = await loadSnoozeMap(userId);
    map[note.id] = snoozeAt;
    await AsyncStorage.setItem(`${SNOOZE_MAP_KEY_PREFIX}${userId}`, JSON.stringify(map));

    if (Platform.OS !== 'web') {
      await ensureAndroidNotificationChannels();
      const perm = await Notifications.getPermissionsAsync();
      if (perm.status === 'granted') {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Snoozed Alarm: ${note.title}`,
            body: note.content ? note.content.slice(0, 120) : 'Reminder alarm',
            sound: true,
            priority: Notifications.AndroidNotificationPriority.HIGH,
            data: { url: '/messages?openNotes=1', noteId: note.id, kind: 'note_alarm' },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(snoozeAt),
            ...(Platform.OS === 'android' ? { channelId: 'notes_reminders' } : {}),
          },
        }).catch(() => {});
      }
    }
  } catch {
    // ignore
  }
}

export async function clearSnooze(userId: string, noteId: string): Promise<void> {
  try {
    const map = await loadSnoozeMap(userId);
    if (map[noteId]) {
      delete map[noteId];
      await AsyncStorage.setItem(`${SNOOZE_MAP_KEY_PREFIX}${userId}`, JSON.stringify(map));
    }
  } catch {
    // ignore
  }
}

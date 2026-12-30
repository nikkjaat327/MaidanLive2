import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';
import { ensureAndroidNotificationChannels } from '../services/pushService';

const REMINDERS_KEY = 'maidanlive_match_reminders_v1';
const REMINDER_META_KEY = 'maidanlive_match_reminder_notifs_v1';
const MAX_SAVED = 60;

type ReminderNotifMap = Record<string, string[]>;

async function readStorage(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorage(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Ignore storage write errors on unsupported platforms
  }
}

async function loadNotifMap(): Promise<ReminderNotifMap> {
  try {
    const raw = await readStorage(REMINDER_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ReminderNotifMap) : {};
  } catch {
    return {};
  }
}

async function saveNotifMap(map: ReminderNotifMap): Promise<void> {
  await writeStorage(REMINDER_META_KEY, JSON.stringify(map));
}

export async function loadSavedMatchReminders(): Promise<string[]> {
  try {
    const raw = await readStorage(REMINDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export async function saveMatchReminders(ids: string[]): Promise<void> {
  const deduped = Array.from(new Set(ids)).slice(0, MAX_SAVED);
  await writeStorage(REMINDERS_KEY, JSON.stringify(deduped));
}

export interface MatchReminderScheduleInput {
  id: string;
  title: string;
  matchDate?: string | null;
  tournamentName?: string;
}

export async function cancelMatchReminderNotifications(
  streamId: string
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const map = await loadNotifMap();
    const ids = map[streamId] || [];
    await Promise.all(
      ids.map((nid) =>
        Notifications.cancelScheduledNotificationAsync(nid).catch(() => {})
      )
    );
    delete map[streamId];
    await saveNotifMap(map);
  } catch {
    // Non-fatal
  }
}

/**
 * Schedules real local device notifications 15 minutes before kickoff
 * and right at kickoff time using the `upcoming_match_reminders` channel.
 */
export async function scheduleMatchReminderNotifications(
  input: MatchReminderScheduleInput
): Promise<{ scheduled: boolean; count: number; reason?: string }> {
  if (Platform.OS === 'web') {
    return { scheduled: false, count: 0, reason: 'Saved on this browser.' };
  }
  if (!input.matchDate) {
    return { scheduled: false, count: 0, reason: 'Kickoff time TBD — saved to reminders.' };
  }
  const matchTime = new Date(input.matchDate).getTime();
  if (!Number.isFinite(matchTime)) {
    return { scheduled: false, count: 0, reason: 'Kickoff time unavailable — saved.' };
  }
  const now = Date.now();
  if (matchTime <= now + 5000) {
    return { scheduled: false, count: 0, reason: 'Match is starting now or already started.' };
  }

  try {
    await ensureAndroidNotificationChannels();
    const perm = await Notifications.getPermissionsAsync();
    let status = perm.status;
    if (status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== 'granted') {
      return {
        scheduled: false,
        count: 0,
        reason: 'Enable notifications in phone settings for kickoff alerts.',
      };
    }

    // Clear any stale reminders for this match before re-scheduling
    await cancelMatchReminderNotifications(input.id);

    const createdIds: string[] = [];
    const subtitle = input.tournamentName ? ` · ${input.tournamentName}` : '';
    const fifteenBefore = matchTime - 15 * 60 * 1000;

    if (fifteenBefore > now + 5000) {
      const id15 = await Notifications.scheduleNotificationAsync({
        content: {
          title: `Match starts in 15 min`,
          body: `${input.title}${subtitle}`,
          data: { url: `/match/${input.id}`, streamId: input.id },
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(fifteenBefore),
          channelId: 'upcoming_match_reminders',
        },
      });
      if (id15) createdIds.push(id15);
    }

    const idStart = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Live soon: ${input.title}`,
        body: `Tap to watch live coverage${subtitle}.`,
        data: { url: `/match/${input.id}`, streamId: input.id },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(matchTime),
        channelId: 'upcoming_match_reminders',
      },
    });
    if (idStart) createdIds.push(idStart);

    const map = await loadNotifMap();
    map[input.id] = createdIds;
    await saveNotifMap(map);

    return { scheduled: createdIds.length > 0, count: createdIds.length };
  } catch {
    return { scheduled: false, count: 0, reason: 'Saved reminder locally.' };
  }
}

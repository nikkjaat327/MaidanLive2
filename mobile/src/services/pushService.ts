import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { customerApi, getStoredToken } from '../api/client';
import { type NoteReminderItem, notesApi } from './notesApi';

export const NOTE_REMINDER_CATEGORY_ID = 'note_reminder_invite';
export const NOTE_ACTION_SET_REMINDER = 'SET_REMINDER';
export const NOTE_ACTION_REJECT = 'REJECT_REMINDER';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let channelsReady = false;

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android' || channelsReady) return;
  channelsReady = true;
  try {
    await Promise.all([
      Notifications.setNotificationChannelAsync('chat_messages', {
        name: 'Chat & Messages',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 100, 200],
        lightColor: '#FF6B00',
      }),
      Notifications.setNotificationChannelAsync('live_match_alerts', {
        name: 'Live Match Alerts',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#EF4444',
      }),
      Notifications.setNotificationChannelAsync('upcoming_match_reminders', {
        name: 'Upcoming Match Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200],
        lightColor: '#FF6B00',
      }),
      Notifications.setNotificationChannelAsync('tournament_updates', {
        name: 'Tournament & Team Updates',
        importance: Notifications.AndroidImportance.DEFAULT,
      }),
      Notifications.setNotificationChannelAsync('notes_reminders', {
        name: 'Notes & Shared Alarms',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 400, 200, 400, 200, 400],
        lightColor: '#FF6B00',
        enableVibrate: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      }),
      Notifications.setNotificationChannelAsync('general_notifications', {
        name: 'General Notifications',
        importance: Notifications.AndroidImportance.DEFAULT,
      }),
      Notifications.setNotificationCategoryAsync(NOTE_REMINDER_CATEGORY_ID, [
        {
          identifier: NOTE_ACTION_SET_REMINDER,
          buttonTitle: 'Set Reminder',
          options: { opensAppToForeground: false },
        },
        {
          identifier: NOTE_ACTION_REJECT,
          buttonTitle: 'Reject',
          options: { isDestructive: true, opensAppToForeground: false },
        },
      ]).catch(() => {}),
    ]);
  } catch {
    // Non-fatal on restricted OEM ROMs or Expo Go
  }
}

export async function presentNoteInviteLocalNotification(
  note: NoteReminderItem
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await ensureAndroidNotificationChannels();
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') return;

    const whenText = note.reminderAt
      ? new Date(note.reminderAt).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      : '';
    const sender = note.owner?.name || 'A friend';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${sender} sent an alarm reminder`,
        body: `"${note.title}"${whenText ? ` • ${whenText}` : ''}`,
        sound: true,
        categoryIdentifier: NOTE_REMINDER_CATEGORY_ID,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        data: {
          kind: 'note_reminder_invite',
          noteId: note.id,
          reminderAt: note.reminderAt || '',
          url: '/messages?openNotes=1&notesTab=notifications&notesSub=received',
        },
      },
      trigger: null,
    });
  } catch {
    // Non-fatal
  }
}

export async function registerExpoPushToken(): Promise<{
  ok: boolean;
  token?: string;
  reason?: string;
}> {
  if (Platform.OS === 'web') {
    return { ok: false, reason: 'Push notifications are only available on mobile devices.' };
  }
  try {
    await ensureAndroidNotificationChannels();

    const perm = await Notifications.getPermissionsAsync();
    let finalStatus = perm.status;
    if (finalStatus !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      finalStatus = req.status;
    }
    if (finalStatus !== 'granted') {
      return {
        ok: false,
        reason: 'Notification permission denied. Please enable notifications in phone settings.',
      };
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ||
      (Constants as { easConfig?: { projectId?: string } }).easConfig?.projectId;

    let tokenValue = '';
    try {
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      if (deviceToken?.data) tokenValue = String(deviceToken.data).trim();
    } catch {
      // Fallback to Expo Push Token if FCM device token isn't configured in dev build
    }

    if (!tokenValue) {
      try {
        const expoToken = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined
        );
        if (expoToken?.data) tokenValue = String(expoToken.data).trim();
      } catch {
        return {
          ok: false,
          reason: 'Push alerts require a Firebase/EAS configured APK build.',
        };
      }
    }

    const authToken = await getStoredToken();
    if (authToken && tokenValue) {
      await customerApi
        .post('/v1/notifications/device-token', {
          platform: 'android',
          fcmToken: tokenValue,
          userAgent: 'MaidanLive-Expo',
          syncOnly: true,
        })
        .catch(() => {});
    }

    return { ok: true, token: tokenValue };
  } catch (err: any) {
    return {
      ok: false,
      reason: err?.message || 'Unable to enable push notifications on this device.',
    };
  }
}

export async function unregisterExpoPushToken(token?: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const authToken = await getStoredToken();
    if (!authToken) return;
    await customerApi.delete('/v1/notifications/device-token', {
      data: token
        ? { fcmToken: token, platform: 'android', keepPreference: true }
        : { platform: 'android', keepPreference: true },
    });
  } catch {
    // Non-blocking on logout
  }
}

export function attachNotificationNavigationListeners(
  onNavigate: (url: string) => void,
  onNoteAction?: (action: 'approve' | 'decline', noteId: string, ok: boolean, message?: string) => void
): () => void {
  if (Platform.OS === 'web') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const actionId = response?.actionIdentifier;
    const data = (response?.notification?.request?.content?.data || {}) as Record<string, unknown>;
    const noteId = String(data.noteId || data.entityId || '').trim();

    if (
      noteId &&
      (actionId === NOTE_ACTION_SET_REMINDER || actionId === NOTE_ACTION_REJECT)
    ) {
      const apiAction: 'approve' | 'decline' =
        actionId === NOTE_ACTION_SET_REMINDER ? 'approve' : 'decline';
      void notesApi
        .respondToInvite(noteId, apiAction)
        .then(() => {
          onNoteAction?.(apiAction, noteId, true);
        })
        .catch((err: any) => {
          const msg =
            err?.response?.data?.message ||
            (apiAction === 'approve'
              ? 'Could not set reminder.'
              : 'Could not reject reminder.');
          onNoteAction?.(apiAction, noteId, false, msg);
        });
      return;
    }

    const kind = String(data.kind || data.type || '').toUpperCase();
    if (kind === 'NOTE_REMINDER_INVITE' || kind === 'NOTE_ALARM') {
      onNavigate('/messages?openNotes=1&notesTab=notifications&notesSub=received');
      return;
    }
    if (kind === 'NOTE_REMINDER_APPROVED' || kind === 'NOTE_REMINDER_DECLINED') {
      onNavigate('/messages?openNotes=1&notesTab=notifications&notesSub=sending');
      return;
    }

    const rawUrl = String(data.url || data.link || '').trim();
    if (rawUrl && rawUrl.startsWith('/') && !rawUrl.startsWith('//')) {
      onNavigate(rawUrl);
    } else {
      onNavigate('/notifications');
    }
  });
  return () => {
    sub.remove();
  };
}

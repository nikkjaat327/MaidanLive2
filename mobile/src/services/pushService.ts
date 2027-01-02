import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { customerApi, getStoredToken } from '../api/client';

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
    ]);
  } catch {
    // Non-fatal on restricted OEM ROMs or Expo Go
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
  onNavigate: (url: string) => void
): () => void {
  if (Platform.OS === 'web') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = (response?.notification?.request?.content?.data || {}) as Record<string, unknown>;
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

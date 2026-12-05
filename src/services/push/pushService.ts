import { Capacitor } from '@capacitor/core';
import { customerApi } from '../api/httpClient.ts';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  return (
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToWebPush(): Promise<{
  ok: boolean;
  platform: 'web' | 'android';
  reason?: string;
}> {
  if (Capacitor.isNativePlatform()) {
    // Attempt native push registration if @capacitor/push-notifications is present on device
    try {
      const { registerPlugin } = await import('@capacitor/core');
      const PushNotifications = registerPlugin<any>('PushNotifications');
      const perm = await PushNotifications.requestPermissions();
      if (perm?.receive !== 'granted') {
        return { ok: false, platform: 'android', reason: 'Permission denied' };
      }
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          reject(new Error('Push registration timeout'));
        }, 8000);
        PushNotifications.addListener('registration', async (token: { value?: string }) => {
          window.clearTimeout(timeout);
          try {
            if (token?.value) {
              await customerApi.post('/push/subscribe', {
                platform: 'android',
                fcmToken: token.value,
                userAgent: navigator.userAgent,
              });
            }
            resolve();
          } catch (err) {
            reject(err);
          }
        });
        PushNotifications.addListener('registrationError', (err: any) => {
          window.clearTimeout(timeout);
          reject(new Error(err?.error || 'Registration failed'));
        });
        PushNotifications.register();
      });
      return { ok: true, platform: 'android' };
    } catch {
      return { ok: false, platform: 'android', reason: 'Native push plugin not available on this build' };
    }
  }

  if (!isWebPushSupported()) {
    return { ok: false, platform: 'web', reason: 'Push notifications are not supported in this browser.' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      platform: 'web',
      reason: 'Browser notification permission was not granted.',
    };
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const { data } = await customerApi.get<{ publicKey: string }>('/push/vapid-public-key');
    if (!data?.publicKey) {
      throw new Error('Server push key unavailable.');
    }
    const appServerKey = urlBase64ToUint8Array(data.publicKey);
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKey.buffer as ArrayBuffer,
    });
  }

  const subJson = subscription.toJSON();
  await customerApi.post('/push/subscribe', {
    platform: 'web',
    endpoint: subJson.endpoint,
    keys: subJson.keys,
    userAgent: navigator.userAgent,
  });

  return { ok: true, platform: 'web' };
}

export async function unsubscribeFromWebPush(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await customerApi.delete('/push/unsubscribe', { data: { platform: 'android' } });
    return;
  }
  const existing = await getCurrentPushSubscription();
  const endpoint = existing?.endpoint;
  if (existing) {
    try {
      await existing.unsubscribe();
    } catch {
      // Ignore browser unsubscribe errors and still remove server record
    }
  }
  await customerApi.delete('/push/unsubscribe', {
    data: endpoint ? { endpoint } : {},
  });
}

export async function sendTestPush(): Promise<{ sent: number }> {
  const { data } = await customerApi.post<{ ok: boolean; sent: number }>('/push/test');
  return { sent: data?.sent || 0 };
}

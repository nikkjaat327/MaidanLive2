import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import {
  ADMIN_TOKEN_KEY,
  CUSTOMER_TOKEN_KEY,
  adminApi,
  customerApi,
} from '../api/httpClient.ts';
import { MaidanNative } from '../native/maidanNativePlugin.ts';
import { requestPermission } from '../native/permissionService.ts';
import { resolveNotificationTarget } from '../../utils/notificationNav.ts';
import type { NotificationData } from '../../types/index.ts';

const NATIVE_FCM_TOKEN_STORAGE_KEY = 'maidanlive_native_fcm_token';

let channelsEnsured = false;
let nativeTokenCache: string | null =
  typeof window !== 'undefined'
    ? window.localStorage.getItem(NATIVE_FCM_TOKEN_STORAGE_KEY)
    : null;
let listenersInitialized = false;
let activeNavHandler: ((path: string) => void) | null = null;
let activeHandles: PluginListenerHandle[] = [];
let nativePushConfiguredPromise: Promise<boolean> | null = null;

/**
 * Checks whether the native Android APK has Firebase configured (`google_app_id`
 * from `android/app/google-services.json`). Calling `@capacitor/push-notifications`
 * `register()` without it throws `IllegalStateException: Default FirebaseApp is
 * not initialized` inside Capacitor's background Bridge thread and terminates the app.
 */
export async function isNativePushConfigured(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  if (!Capacitor.isPluginAvailable('PushNotifications')) return false;
  if (Capacitor.getPlatform() !== 'android') return true;

  if (!nativePushConfiguredPromise) {
    nativePushConfiguredPromise = (async () => {
      try {
        const res = await MaidanNative.isPushConfigured();
        return Boolean(res?.configured);
      } catch {
        try {
          const snap = await MaidanNative.getAllPermissionStatuses();
          return Boolean(snap?.pushConfigured);
        } catch {
          return false;
        }
      }
    })();
  }
  return nativePushConfiguredPromise;
}

function getPushApi(portal?: 'customer' | 'admin') {
  if (portal === 'admin') return adminApi;
  if (portal === 'customer') return customerApi;
  if (typeof window !== 'undefined') {
    const path = window.location.pathname || '';
    const hasAdmin = Boolean(window.localStorage.getItem(ADMIN_TOKEN_KEY));
    const hasCustomer = Boolean(window.localStorage.getItem(CUSTOMER_TOKEN_KEY));
    if ((path.startsWith('/admin') || path.startsWith('/broadcast')) && hasAdmin) {
      return adminApi;
    }
    if (hasCustomer) return customerApi;
    if (hasAdmin) return adminApi;
  }
  return customerApi;
}

function saveNativeFcmToken(token: string) {
  nativeTokenCache = token;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(NATIVE_FCM_TOKEN_STORAGE_KEY, token);
    } catch {
      // Ignore storage quota restrictions
    }
  }
}

export function getCachedNativeFcmToken(): string | null {
  return nativeTokenCache;
}

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
  if (!Capacitor.isPluginAvailable('PushNotifications')) return;
  if (channelsEnsured) return;
  channelsEnsured = true;

  const channels = [
    {
      id: 'live_match_alerts',
      name: 'Live Match Alerts',
      description: 'Live score updates, wickets, and match start alerts',
      importance: 4 as const,
      vibration: true,
    },
    {
      id: 'upcoming_match_reminders',
      name: 'Upcoming Match Reminders',
      description: 'Reminders before scheduled matches and tournaments start',
      importance: 4 as const,
      vibration: true,
    },
    {
      id: 'tournament_updates',
      name: 'Tournament & Approval Updates',
      description: 'Fixture updates, team approvals, and verification notices',
      importance: 3 as const,
      vibration: true,
    },
    {
      id: 'chat_messages',
      name: 'Chat & Messages',
      description: 'Direct messages, group chats, and academy enquiries',
      importance: 4 as const,
      vibration: true,
    },
    {
      id: 'general_notifications',
      name: 'General Notifications',
      description: 'Announcements and account updates from MaidanLive',
      importance: 3 as const,
      vibration: true,
    },
  ];

  try {
    await Promise.all(
      channels.map((ch) => PushNotifications.createChannel(ch).catch(() => {}))
    );
  } catch {
    // Non-fatal if notification channels cannot be initialized on OEM ROMs
  }
}

async function sendNativeTokenToBackend(
  token: string,
  portal?: 'customer' | 'admin',
  syncOnly = false
): Promise<void> {
  if (!token) return;
  const targets: Array<'customer' | 'admin'> = portal ? [portal] : [];
  if (!portal && typeof window !== 'undefined') {
    if (window.localStorage.getItem(CUSTOMER_TOKEN_KEY)) targets.push('customer');
    if (window.localStorage.getItem(ADMIN_TOKEN_KEY)) targets.push('admin');
  }
  for (const targetPortal of targets) {
    const api = targetPortal === 'admin' ? adminApi : customerApi;
    await api
      .post('/v1/notifications/device-token', {
        platform: 'android',
        fcmToken: token,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Android',
        syncOnly,
      })
      .catch(() => {});
  }
}

export function initializeNativePushListeners(
  onNavigate?: (path: string) => void
): () => void {
  if (onNavigate) {
    activeNavHandler = onNavigate;
  }

  if (!Capacitor.isNativePlatform() || typeof window === 'undefined') {
    return () => {
      if (activeNavHandler === onNavigate) activeNavHandler = null;
    };
  }

  if (listenersInitialized) {
    return () => {
      if (activeNavHandler === onNavigate) activeNavHandler = null;
    };
  }
  listenersInitialized = true;
  let disposed = false;

  void ensureAndroidNotificationChannels();

  void (async () => {
    const pushConfigured = await isNativePushConfigured();
    if (!pushConfigured || disposed) return;

    const handles = await Promise.all([
      PushNotifications.addListener('registration', (token) => {
        const value = String(token?.value || '').trim();
        if (!value) return;
        saveNativeFcmToken(value);
        void sendNativeTokenToBackend(value, undefined, true);
      }),
      PushNotifications.addListener('registrationError', (err) => {
        if (import.meta.env.DEV) {
          console.warn('[NativePush] Registration error:', err);
        }
      }),
      PushNotifications.addListener('pushNotificationReceived', (notification) => {
        const data = (notification?.data || {}) as Record<string, string>;
        window.dispatchEvent(
          new CustomEvent('maidanlive:notification', {
            detail: {
              portal: String(data.url || '').startsWith('/admin') ? 'admin' : 'customer',
              notification: {
                id: notification.id || `fcm-${Date.now()}`,
                title: notification.title || data.title || 'MaidanLive',
                message: notification.body || data.body || '',
                link: data.url || '/notifications',
                type: (data.type as any) || 'MATCH_LIVE',
                entityType: data.entityType || 'Notification',
                entityId: data.entityId || '',
                createdAt: new Date().toISOString(),
                isRead: false,
              } satisfies NotificationData,
            },
          })
        );
      }),
      PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        const data = (action?.notification?.data || {}) as Record<string, string>;
        const rawUrl = String(data.url || '').trim();
        const portal: 'admin' | 'customer' = rawUrl.startsWith('/admin') ? 'admin' : 'customer';
        const target = rawUrl.startsWith('/')
          ? rawUrl
          : resolveNotificationTarget(
              {
                id: action.notification?.id || '',
                type: (data.type as any) || 'MATCH_LIVE',
                title: action.notification?.title || '',
                message: action.notification?.body || '',
                entityType: data.entityType || 'Notification',
                entityId: data.entityId || '',
                link: rawUrl,
                metadata: data,
                isRead: false,
                createdAt: new Date().toISOString(),
              },
              portal
            );
        if (activeNavHandler) {
          activeNavHandler(target || '/notifications');
        } else {
          window.location.assign(target || '/notifications');
        }
      }),
    ]);

    if (disposed) {
      handles.forEach((h) => h.remove().catch(() => {}));
      return;
    }
    activeHandles = handles;
  })().catch(() => {});

  return () => {
    disposed = true;
    if (activeNavHandler === onNavigate) activeNavHandler = null;
    listenersInitialized = false;
    activeHandles.forEach((h) => h.remove().catch(() => {}));
    activeHandles = [];
  };
}

export async function syncNativePushRegistration(
  portal?: 'customer' | 'admin',
  options?: { requestIfNeeded?: boolean; syncOnly?: boolean }
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    await ensureAndroidNotificationChannels();

    const pushConfigured = await isNativePushConfigured();
    if (!pushConfigured) {
      return false;
    }

    let perm = await PushNotifications.checkPermissions();
    if (perm.receive !== 'granted' && options?.requestIfNeeded) {
      await requestPermission('notifications');
      perm = await PushNotifications.checkPermissions();
      if (perm.receive !== 'granted') {
        perm = await PushNotifications.requestPermissions();
      }
    }
    if (perm.receive !== 'granted') {
      return false;
    }

    if (nativeTokenCache) {
      await sendNativeTokenToBackend(nativeTokenCache, portal, Boolean(options?.syncOnly));
    }

    await PushNotifications.register();
    return true;
  } catch {
    return false;
  }
}

export async function unsubscribeNativePushToken(
  portal?: 'customer' | 'admin'
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const api = getPushApi(portal);
    await api.delete('/v1/notifications/device-token', {
      data: nativeTokenCache
        ? { fcmToken: nativeTokenCache, platform: 'android', keepPreference: true }
        : { platform: 'android', keepPreference: true },
    });
  } catch {
    // Non-blocking on logout
  }
}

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

export async function subscribeToWebPush(
  portal?: 'customer' | 'admin'
): Promise<{
  ok: boolean;
  platform: 'web' | 'android';
  reason?: string;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannels();
      const { status } = await requestPermission('notifications');
      let receiveStatus = status;
      if (receiveStatus !== 'granted' && Capacitor.isPluginAvailable('PushNotifications')) {
        const capPerm = await PushNotifications.requestPermissions();
        receiveStatus = capPerm.receive === 'granted' ? 'granted' : 'denied';
      }
      if (receiveStatus !== 'granted') {
        return {
          ok: false,
          platform: 'android',
          reason: 'Notification permission denied. Enable Notifications in App Settings.',
        };
      }

      const pushConfigured = await isNativePushConfigured();
      if (!pushConfigured) {
        return {
          ok: false,
          platform: 'android',
          reason:
            'Push notifications require Firebase configuration (android/app/google-services.json) in the APK build.',
        };
      }

      const api = getPushApi(portal);
      if (nativeTokenCache) {
        await api.post('/v1/notifications/device-token', {
          platform: 'android',
          fcmToken: nativeTokenCache,
          userAgent: navigator.userAgent,
        });
        await PushNotifications.register().catch(() => {});
        return { ok: true, platform: 'android' };
      }

      await new Promise<void>((resolve, reject) => {
        let settled = false;
        let regHandle: PluginListenerHandle | null = null;
        let errHandle: PluginListenerHandle | null = null;
        const cleanup = () => {
          settled = true;
          regHandle?.remove().catch(() => {});
          errHandle?.remove().catch(() => {});
        };
        const timeout = window.setTimeout(() => {
          cleanup();
          reject(
            new Error(
              'Firebase FCM token not received. Verify android/app/google-services.json is configured in your APK build.'
            )
          );
        }, 8000);

        Promise.all([
          PushNotifications.addListener('registration', async (token) => {
            window.clearTimeout(timeout);
            cleanup();
            try {
              const value = String(token?.value || '').trim();
              if (value) {
                saveNativeFcmToken(value);
                await api.post('/v1/notifications/device-token', {
                  platform: 'android',
                  fcmToken: value,
                  userAgent: navigator.userAgent,
                });
              }
              resolve();
            } catch (err) {
              reject(err);
            }
          }),
          PushNotifications.addListener('registrationError', (err) => {
            window.clearTimeout(timeout);
            cleanup();
            reject(new Error(err?.error || 'FCM registration failed'));
          }),
        ])
          .then(([rH, eH]) => {
            if (settled) {
              rH.remove().catch(() => {});
              eH.remove().catch(() => {});
              return;
            }
            regHandle = rH;
            errHandle = eH;
            return PushNotifications.register();
          })
          .catch((err) => {
            window.clearTimeout(timeout);
            cleanup();
            reject(err);
          });
      });
      return { ok: true, platform: 'android' };
    } catch (err: any) {
      return {
        ok: false,
        platform: 'android',
        reason: err?.message || 'Unable to register Android push notifications on this build.',
      };
    }
  }

  if (!isWebPushSupported()) {
    return {
      ok: false,
      platform: 'web',
      reason: 'Push notifications are not supported in this browser.',
    };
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

  const api = getPushApi(portal);
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const { data } = await api.get<{ publicKey: string }>('/push/vapid-public-key');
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
  await api.post('/push/subscribe', {
    platform: 'web',
    endpoint: subJson.endpoint,
    keys: subJson.keys,
    userAgent: navigator.userAgent,
  });

  return { ok: true, platform: 'web' };
}

export async function unsubscribeFromWebPush(portal?: 'customer' | 'admin'): Promise<void> {
  const api = getPushApi(portal);
  if (Capacitor.isNativePlatform()) {
    await api.delete('/push/unsubscribe', {
      data: nativeTokenCache
        ? { platform: 'android', fcmToken: nativeTokenCache }
        : { platform: 'android' },
    });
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
  await api.delete('/push/unsubscribe', {
    data: endpoint ? { endpoint } : {},
  });
}

export async function sendTestPush(portal?: 'customer' | 'admin'): Promise<{ sent: number }> {
  const api = getPushApi(portal);
  const { data } = await api.post<{ ok: boolean; sent: number }>('/push/test');
  return { sent: data?.sent || 0 };
}

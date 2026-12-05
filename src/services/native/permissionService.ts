import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Camera } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import {
  MaidanNative,
  type NativePermissionKey,
  type NativePermissionStateValue,
} from './maidanNativePlugin.ts';

export type PermissionKey = NativePermissionKey;
export type PermissionStatus = NativePermissionStateValue | 'unsupported';

export interface AppPermissionSnapshot {
  isNativeAndroid: boolean;
  sdkInt?: number;
  locationServicesEnabled: boolean;
  statuses: Record<PermissionKey, PermissionStatus>;
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

function normalizeCapState(raw: unknown): PermissionStatus {
  if (raw === 'granted' || raw === 'denied' || raw === 'prompt' || raw === 'prompt-with-rationale') {
    return raw;
  }
  if (raw === 'limited') return 'granted';
  return 'prompt';
}

async function queryBrowserPermission(name: PermissionName): Promise<PermissionStatus> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'prompt';
  }
  try {
    const status = await navigator.permissions.query({ name });
    if (status.state === 'granted') return 'granted';
    if (status.state === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export async function checkAllPermissions(): Promise<AppPermissionSnapshot> {
  if (isNativeAndroid()) {
    try {
      const native = await MaidanNative.getAllPermissionStatuses();
      return {
        isNativeAndroid: true,
        sdkInt: native.sdkInt,
        locationServicesEnabled: Boolean(native.locationServicesEnabled),
        statuses: {
          notifications: normalizeCapState(native.notifications),
          camera: normalizeCapState(native.camera),
          microphone: normalizeCapState(native.microphone),
          photos: normalizeCapState(native.photos),
          location: normalizeCapState(native.location),
        },
      };
    } catch {
      // Fallback to individual Capacitor plugins if custom plugin binary is not yet synced
      const [pushPerm, camPerm, geoPerm] = await Promise.all([
        Capacitor.isPluginAvailable('PushNotifications')
          ? PushNotifications.checkPermissions().catch(() => ({ receive: 'prompt' }))
          : Promise.resolve({ receive: 'prompt' }),
        Camera.checkPermissions().catch(() => ({ camera: 'prompt', photos: 'prompt' })),
        Geolocation.checkPermissions().catch(() => ({ location: 'prompt', coarseLocation: 'prompt' })),
      ]);

      return {
        isNativeAndroid: true,
        locationServicesEnabled: true,
        statuses: {
          notifications: normalizeCapState(pushPerm?.receive),
          camera: normalizeCapState(camPerm?.camera),
          microphone: 'prompt',
          photos: normalizeCapState(camPerm?.photos),
          location:
            geoPerm?.location === 'granted' || geoPerm?.coarseLocation === 'granted'
              ? 'granted'
              : normalizeCapState(geoPerm?.location),
        },
      };
    }
  }

  // Web browser inspection
  const notifStatus: PermissionStatus =
    typeof window === 'undefined' || !('Notification' in window)
      ? 'unsupported'
      : window.Notification.permission === 'granted'
        ? 'granted'
        : window.Notification.permission === 'denied'
          ? 'denied'
          : 'prompt';

  const [camStatus, micStatus, locStatus] = await Promise.all([
    typeof navigator !== 'undefined' && navigator.mediaDevices
      ? queryBrowserPermission('camera' as PermissionName)
      : Promise.resolve<PermissionStatus>('unsupported'),
    typeof navigator !== 'undefined' && navigator.mediaDevices
      ? queryBrowserPermission('microphone' as PermissionName)
      : Promise.resolve<PermissionStatus>('unsupported'),
    typeof navigator !== 'undefined' && 'geolocation' in navigator
      ? queryBrowserPermission('geolocation' as PermissionName)
      : Promise.resolve<PermissionStatus>('unsupported'),
  ]);

  return {
    isNativeAndroid: false,
    locationServicesEnabled: true,
    statuses: {
      notifications: notifStatus,
      camera: camStatus,
      microphone: micStatus,
      photos: 'granted',
      location: locStatus,
    },
  };
}

export async function requestPermission(
  key: PermissionKey
): Promise<{ status: PermissionStatus; snapshot: AppPermissionSnapshot }> {
  if (isNativeAndroid()) {
    try {
      const native = await MaidanNative.requestPermission({ permission: key });
      const snapshot: AppPermissionSnapshot = {
        isNativeAndroid: true,
        sdkInt: native.sdkInt,
        locationServicesEnabled: Boolean(native.locationServicesEnabled),
        statuses: {
          notifications: normalizeCapState(native.notifications),
          camera: normalizeCapState(native.camera),
          microphone: normalizeCapState(native.microphone),
          photos: normalizeCapState(native.photos),
          location: normalizeCapState(native.location),
        },
      };
      return {
        status: snapshot.statuses[key],
        snapshot,
      };
    } catch {
      // Plugin fallback via official Capacitor plugins
      if (key === 'notifications' && Capacitor.isPluginAvailable('PushNotifications')) {
        await PushNotifications.requestPermissions().catch(() => null);
      } else if (key === 'camera' || key === 'photos') {
        await Camera.requestPermissions({ permissions: [key] }).catch(() => null);
      } else if (key === 'location') {
        await Geolocation.requestPermissions({
          permissions: ['location', 'coarseLocation'],
        }).catch(() => null);
      } else if (key === 'microphone' && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((t) => t.stop());
        } catch {
          // Handled via snapshot
        }
      }
      const snapshot = await checkAllPermissions();
      return { status: snapshot.statuses[key], snapshot };
    }
  }

  // Web Browser request flows
  try {
    if (key === 'notifications' && typeof window !== 'undefined' && 'Notification' in window) {
      await window.Notification.requestPermission();
    } else if (key === 'camera' && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
    } else if (key === 'microphone' && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } else if (key === 'location' && typeof navigator !== 'undefined' && navigator.geolocation) {
      await new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          () => resolve(),
          () => resolve(),
          { timeout: 8000 }
        );
      });
    }
  } catch {
    // Result reflected cleanly in refreshed snapshot
  }

  const snapshot = await checkAllPermissions();
  return { status: snapshot.statuses[key], snapshot };
}

export async function openAppSettings(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await MaidanNative.openAppSettings();
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function openLocationSettings(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await MaidanNative.openLocationSettings();
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export function subscribePermissionRefresh(onRefresh: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      onRefresh();
    }
  };
  const onFocus = () => onRefresh();

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', onFocus);

  let disposed = false;
  let appStateHandle: { remove: () => Promise<void> } | null = null;
  let resumeHandle: { remove: () => Promise<void> } | null = null;

  if (Capacitor.isNativePlatform()) {
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) onRefresh();
    })
      .then((h) => {
        if (disposed) {
          h.remove().catch(() => {});
          return;
        }
        appStateHandle = h;
      })
      .catch(() => {});

    CapacitorApp.addListener('resume', () => {
      onRefresh();
    })
      .then((h) => {
        if (disposed) {
          h.remove().catch(() => {});
          return;
        }
        resumeHandle = h;
      })
      .catch(() => {});
  }

  return () => {
    disposed = true;
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('focus', onFocus);
    appStateHandle?.remove().catch(() => {});
    resumeHandle?.remove().catch(() => {});
  };
}

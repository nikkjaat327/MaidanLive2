import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { requestPermission } from './permissionService.ts';

export class LocationAccessError extends Error {
  code: 'PERMISSION_DENIED' | 'GPS_DISABLED' | 'TIMEOUT' | 'UNAVAILABLE';
  constructor(
    message: string,
    code: 'PERMISSION_DENIED' | 'GPS_DISABLED' | 'TIMEOUT' | 'UNAVAILABLE'
  ) {
    super(message);
    this.name = 'LocationAccessError';
    this.code = code;
  }
}

export async function requestDeviceLocationCoords(options?: {
  timeoutMs?: number;
}): Promise<{ latitude: number; longitude: number }> {
  const timeoutMs = options?.timeoutMs ?? 12000;

  if (Capacitor.isNativePlatform()) {
    let perms = await Geolocation.checkPermissions().catch(() => null);
    let granted =
      perms?.location === 'granted' || perms?.coarseLocation === 'granted';

    if (!granted) {
      const req = await requestPermission('location').catch(() => null);
      granted = req?.status === 'granted';
      if (!granted) {
        const capReq = await Geolocation.requestPermissions({
          permissions: ['location', 'coarseLocation'],
        }).catch(() => null);
        granted =
          capReq?.location === 'granted' || capReq?.coarseLocation === 'granted';
      }
    }

    if (!granted) {
      throw new LocationAccessError(
        'Location permission denied. Enable Location in App Settings to use Near Me.',
        'PERMISSION_DENIED'
      );
    }

    try {
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 60_000,
      });
      return {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
      };
    } catch (highErr: any) {
      const msg = String(highErr?.message || '').toLowerCase();
      if (msg.includes('not enabled') || msg.includes('location services') || msg.includes('disabled')) {
        throw new LocationAccessError(
          'Device GPS is turned off. Please turn on Location Services and try again.',
          'GPS_DISABLED'
        );
      }
      if (msg.includes('denied') || msg.includes('permission')) {
        throw new LocationAccessError(
          'Location permission denied. Enable Location in App Settings to use Near Me.',
          'PERMISSION_DENIED'
        );
      }
      // Retry quickly with network/coarse accuracy inside buildings
      try {
        const coarse = await Geolocation.getCurrentPosition({
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 180_000,
        });
        return {
          latitude: Number(coarse.coords.latitude.toFixed(6)),
          longitude: Number(coarse.coords.longitude.toFixed(6)),
        };
      } catch (fallbackErr: any) {
        const fbMsg = String(fallbackErr?.message || '').toLowerCase();
        if (fbMsg.includes('not enabled') || fbMsg.includes('disabled')) {
          throw new LocationAccessError(
            'Device GPS is turned off. Please turn on Location Services and try again.',
            'GPS_DISABLED'
          );
        }
        throw new LocationAccessError(
          fallbackErr?.message || 'Unable to read GPS location right now. Check GPS signal and retry.',
          fbMsg.includes('timeout') ? 'TIMEOUT' : 'UNAVAILABLE'
        );
      }
    }
  }

  // Standard Web Browser Geolocation
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      reject(
        new LocationAccessError(
          'Browser location is unavailable on this device.',
          'UNAVAILABLE'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new LocationAccessError(
              'Location permission denied in browser settings.',
              'PERMISSION_DENIED'
            )
          );
        } else if (err.code === err.TIMEOUT) {
          reject(
            new LocationAccessError(
              'Location request timed out. Please try again.',
              'TIMEOUT'
            )
          );
        } else {
          reject(
            new LocationAccessError(
              err.message || 'Unable to detect your location.',
              'UNAVAILABLE'
            )
          );
        }
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 }
    );
  });
}

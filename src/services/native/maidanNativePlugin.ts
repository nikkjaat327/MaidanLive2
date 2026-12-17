import { registerPlugin } from '@capacitor/core';

export type NativePermissionKey =
  | 'notifications'
  | 'camera'
  | 'microphone'
  | 'photos'
  | 'location';

export type NativePermissionStateValue =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'prompt-with-rationale';

export interface MaidanNativePermissionSnapshot {
  notifications: NativePermissionStateValue;
  camera: NativePermissionStateValue;
  microphone: NativePermissionStateValue;
  photos: NativePermissionStateValue;
  location: NativePermissionStateValue;
  locationServicesEnabled: boolean;
  pushConfigured?: boolean;
  sdkInt: number;
  requested?: string;
  status?: NativePermissionStateValue;
}

export interface SaveDownloadResult {
  saved: boolean;
  uri: string;
  fileName: string;
}

export interface LocalNotificationPayload {
  id: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
  channelId?: string;
  senderAvatar?: string;
}

export interface MaidanNativePluginInterface {
  isPushConfigured(): Promise<{ configured: boolean }>;
  getAllPermissionStatuses(): Promise<MaidanNativePermissionSnapshot>;
  requestPermission(options: {
    permission: NativePermissionKey;
  }): Promise<MaidanNativePermissionSnapshot>;
  openAppSettings(): Promise<{ opened: boolean }>;
  openLocationSettings(): Promise<{ opened: boolean }>;
  saveFileToDownloads(options: {
    base64Data: string;
    fileName: string;
    mimeType?: string;
  }): Promise<SaveDownloadResult>;
  configureBackgroundNotifications(options: {
    apiOrigin: string;
    authToken: string;
    userId?: string;
  }): Promise<{ configured: boolean }>;
  clearBackgroundNotifications(): Promise<{ cleared: boolean }>;
  showLocalNotification(options: LocalNotificationPayload): Promise<{ shown: boolean }>;
  getPendingNotificationUrl(): Promise<{ url: string }>;
  clearPendingNotificationUrl(): Promise<{ cleared: boolean }>;
  setScreenOrientation(options: {
    orientation: 'landscape' | 'portrait' | 'unspecified';
    immersive?: boolean;
  }): Promise<{ applied: boolean; orientation: string }>;
  getScreenBrightness(): Promise<{ brightness: number; isSystemDefault?: boolean }>;
  setScreenBrightness(options: {
    brightness: number;
  }): Promise<{ applied: boolean; brightness: number }>;
  resetScreenBrightness(): Promise<{ reset: boolean }>;
}

export const MaidanNative = registerPlugin<MaidanNativePluginInterface>('MaidanNative');

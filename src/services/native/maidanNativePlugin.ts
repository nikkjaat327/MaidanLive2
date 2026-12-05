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
}

export const MaidanNative = registerPlugin<MaidanNativePluginInterface>('MaidanNative');

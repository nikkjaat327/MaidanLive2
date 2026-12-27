import { Capacitor, registerPlugin } from '@capacitor/core';

export type GalleryMediaMode = 'image' | 'video' | 'both';
export type GallerySortBy = 'newest' | 'oldest' | 'largest' | 'name';
export type GalleryPermissionStatus = 'full' | 'limited' | 'denied' | 'prompt' | 'prompt-with-rationale';

export interface GalleryAlbum {
  id: string;
  name: string;
  count: number;
  coverId: string;
  coverMediaType: 'image' | 'video';
  coverMimeType: string;
  bucketType: 'virtual' | 'device' | 'imported';
  coverDataUrl?: string;
}

export interface GalleryMediaItem {
  id: string;
  uri: string;
  name: string;
  mimeType: string;
  mediaType: 'image' | 'video';
  width: number;
  height: number;
  durationMs: number;
  sizeBytes: number;
  dateAddedMs: number;
  albumId: string;
  albumName: string;
  source: 'native' | 'web';
  thumbnailDataUrl?: string;
  webFile?: File;
}

interface NativePermissionResponse {
  status: GalleryPermissionStatus;
  canBrowse: boolean;
  sdkInt: number;
}

interface NativeAlbumsResponse {
  albums: GalleryAlbum[];
  permissionStatus: GalleryPermissionStatus;
}

interface NativeMediaItemsResponse {
  items: Omit<GalleryMediaItem, 'source' | 'thumbnailDataUrl' | 'webFile'>[];
  total: number;
  hasMore: boolean;
}

interface NativeResolvedFile {
  filePath: string;
  uri: string;
  name: string;
  mimeType: string;
  mediaType: 'image' | 'video';
  sizeBytes: number;
}

interface MaidanMediaLibraryPluginInterface {
  getPermissionStatus(options: { mediaType: GalleryMediaMode }): Promise<NativePermissionResponse>;
  requestPermission(options: { mediaType: GalleryMediaMode }): Promise<NativePermissionResponse>;
  getAlbums(options: { mediaType: GalleryMediaMode }): Promise<NativeAlbumsResponse>;
  getMediaItems(options: {
    albumId: string;
    mediaType: GalleryMediaMode;
    sortBy: GallerySortBy;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<NativeMediaItemsResponse>;
  getThumbnail(options: {
    id: string;
    mediaType: 'image' | 'video';
    size?: number;
  }): Promise<{ dataUrl: string }>;
  resolveMediaFile(options: {
    id: string;
    mediaType: 'image' | 'video';
  }): Promise<NativeResolvedFile>;
  openSystemPhotoPicker(options: {
    mediaType: GalleryMediaMode;
    multiple: boolean;
    maxSelection: number;
  }): Promise<{ files: NativeResolvedFile[]; cancelled: boolean }>;
}

const MaidanMediaLibrary = registerPlugin<MaidanMediaLibraryPluginInterface>('MaidanMediaLibrary');

export function isNativeAndroidGalleryAvailable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isNativeIOSPlatform(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
}

// Bounded in-memory LRU thumbnail cache to keep scrolling smooth on large libraries
const THUMB_CACHE_LIMIT = 240;
const thumbCache = new Map<string, string>();
const inflightThumbs = new Map<string, Promise<string>>();

function getThumbCacheKey(id: string, mediaType: 'image' | 'video', size: number): string {
  return `${mediaType}:${id}:${size}`;
}

export function getCachedGalleryThumb(
  id: string,
  mediaType: 'image' | 'video',
  size = 240
): string | undefined {
  const key = getThumbCacheKey(id, mediaType, size);
  const val = thumbCache.get(key);
  if (val !== undefined) {
    // Refresh LRU order
    thumbCache.delete(key);
    thumbCache.set(key, val);
  }
  return val;
}

export async function checkGalleryPermission(
  mediaType: GalleryMediaMode = 'both'
): Promise<NativePermissionResponse> {
  if (!isNativeAndroidGalleryAvailable()) {
    return { status: 'prompt', canBrowse: false, sdkInt: 0 };
  }
  try {
    return await MaidanMediaLibrary.getPermissionStatus({ mediaType });
  } catch {
    return { status: 'prompt', canBrowse: false, sdkInt: 0 };
  }
}

export async function requestGalleryPermission(
  mediaType: GalleryMediaMode = 'both'
): Promise<NativePermissionResponse> {
  if (!isNativeAndroidGalleryAvailable()) {
    return { status: 'prompt', canBrowse: false, sdkInt: 0 };
  }
  try {
    return await MaidanMediaLibrary.requestPermission({ mediaType });
  } catch {
    return { status: 'denied', canBrowse: false, sdkInt: 0 };
  }
}

export async function fetchGalleryAlbums(
  mediaType: GalleryMediaMode = 'both'
): Promise<{ albums: GalleryAlbum[]; permissionStatus: GalleryPermissionStatus }> {
  if (!isNativeAndroidGalleryAvailable()) {
    return { albums: [], permissionStatus: 'prompt' };
  }
  return await MaidanMediaLibrary.getAlbums({ mediaType });
}

export async function fetchGalleryItems(params: {
  albumId: string;
  mediaType: GalleryMediaMode;
  sortBy: GallerySortBy;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ items: GalleryMediaItem[]; total: number; hasMore: boolean }> {
  if (!isNativeAndroidGalleryAvailable()) {
    return { items: [], total: 0, hasMore: false };
  }
  const res = await MaidanMediaLibrary.getMediaItems({
    albumId: params.albumId || '__all__',
    mediaType: params.mediaType,
    sortBy: params.sortBy,
    search: params.search || '',
    limit: params.limit ?? 60,
    offset: params.offset ?? 0,
  });
  return {
    items: (res.items || []).map((it) => ({
      ...it,
      source: 'native',
      thumbnailDataUrl: getCachedGalleryThumb(it.id, it.mediaType, 240),
    })),
    total: res.total || 0,
    hasMore: Boolean(res.hasMore),
  };
}

export async function fetchGalleryThumbnail(
  id: string,
  mediaType: 'image' | 'video',
  size = 240
): Promise<string> {
  if (!isNativeAndroidGalleryAvailable() || !id) return '';
  const key = getThumbCacheKey(id, mediaType, size);
  const cached = getCachedGalleryThumb(id, mediaType, size);
  if (cached !== undefined) return cached;

  const existing = inflightThumbs.get(key);
  if (existing) return existing;

  const promise = MaidanMediaLibrary.getThumbnail({ id, mediaType, size })
    .then((res) => {
      const dataUrl = res?.dataUrl || '';
      if (thumbCache.size >= THUMB_CACHE_LIMIT) {
        const oldestKey = thumbCache.keys().next().value;
        if (oldestKey) thumbCache.delete(oldestKey);
      }
      thumbCache.set(key, dataUrl);
      return dataUrl;
    })
    .catch(() => '')
    .finally(() => {
      inflightThumbs.delete(key);
    });

  inflightThumbs.set(key, promise);
  return promise;
}

async function nativeResolvedFileToFile(resolved: NativeResolvedFile): Promise<File> {
  const webUrl = Capacitor.convertFileSrc(resolved.filePath);
  const response = await fetch(webUrl);
  if (!response.ok) {
    throw new Error(`Unable to read selected file (${resolved.name}).`);
  }
  const blob = await response.blob();
  const mime =
    resolved.mimeType ||
    blob.type ||
    (resolved.mediaType === 'video' ? 'video/mp4' : 'image/jpeg');
  return new File([blob], resolved.name || `media_${Date.now()}`, {
    type: mime,
    lastModified: Date.now(),
  });
}

export async function resolveGalleryItemToFile(item: GalleryMediaItem): Promise<File> {
  if (item.source === 'web' && item.webFile) {
    return item.webFile;
  }
  if (!isNativeAndroidGalleryAvailable()) {
    throw new Error('Native gallery bridge is unavailable on this device.');
  }
  const resolved = await MaidanMediaLibrary.resolveMediaFile({
    id: item.id,
    mediaType: item.mediaType,
  });
  return nativeResolvedFileToFile(resolved);
}

export async function launchSystemPhotoPicker(options: {
  mediaType: GalleryMediaMode;
  multiple: boolean;
  maxSelection: number;
}): Promise<{ files: File[]; cancelled: boolean }> {
  if (!isNativeAndroidGalleryAvailable()) {
    return { files: [], cancelled: true };
  }
  const res = await MaidanMediaLibrary.openSystemPhotoPicker(options);
  if (res.cancelled || !res.files?.length) {
    return { files: [], cancelled: true };
  }
  const out: File[] = [];
  for (const resolved of res.files) {
    try {
      out.push(await nativeResolvedFileToFile(resolved));
    } catch {
      // Skip unreadable file safely
    }
  }
  return { files: out, cancelled: out.length === 0 };
}

export function formatMediaDurationMs(durationMs: number): string {
  if (!durationMs || !Number.isFinite(durationMs) || durationMs <= 0) return '';
  const totalSec = Math.max(0, Math.round(durationMs / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatBytesCompact(bytes: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}

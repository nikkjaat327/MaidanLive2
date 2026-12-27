import { getVideoDurationSeconds } from './mediaProcessing.ts';

export interface RecentGalleryItem {
  id: string;
  mediaType: 'image' | 'video';
  blob: Blob;
  fileName: string;
  fileType: string;
  thumbnailDataUrl: string;
  durationSeconds: number | null;
  addedAt: number;
  albumName?: string;
  sizeBytes?: number;
}

const DB_NAME = 'maidanlive_recent_gallery_db';
const STORE_NAME = 'media';
const DB_VERSION = 1;
const MAX_ITEMS = 96;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open gallery DB'));
  });
}

async function createImageThumb(file: Blob): Promise<string> {
  try {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('img load fail'));
        el.src = url;
      });
      const size = 240;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
      return canvas.toDataURL('image/jpeg', 0.78);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return '';
  }
}

async function createVideoThumb(file: Blob): Promise<string> {
  try {
    const url = URL.createObjectURL(file);
    try {
      const vid = document.createElement('video');
      vid.src = url;
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      await new Promise<void>((resolve) => {
        vid.onloadeddata = () => resolve();
        vid.onerror = () => resolve();
        window.setTimeout(resolve, 900);
      });
      if (vid.videoWidth <= 0 || vid.videoHeight <= 0) return '';
      const size = 240;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      const scale = Math.max(size / vid.videoWidth, size / vid.videoHeight);
      const dw = vid.videoWidth * scale;
      const dh = vid.videoHeight * scale;
      ctx.drawImage(vid, (size - dw) / 2, (size - dh) / 2, dw, dh);
      return canvas.toDataURL('image/jpeg', 0.75);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return '';
  }
}

export async function listRecentGalleryMedia(): Promise<RecentGalleryItem[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = (Array.isArray(req.result) ? req.result : []) as RecentGalleryItem[];
        items.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error || new Error('Failed to read gallery'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function addFilesToRecentGallery(
  files: File[],
  options?: { albumName?: string }
): Promise<RecentGalleryItem[]> {
  if (!files.length) return listRecentGalleryMedia();
  const existing = await listRecentGalleryMedia();
  const newItems: RecentGalleryItem[] = [];

  for (let i = 0; i < Math.min(files.length, 36); i += 1) {
    const f = files[i];
    const isVideo = f.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|3gp|mkv|avi)$/i.test(f.name);
    const isImage = f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif)$/i.test(f.name);
    if (!isVideo && !isImage) continue;

    // Avoid storing exact duplicate file name + size at the very top
    if (existing.some((e) => e.fileName === f.name && e.blob.size === f.size)) {
      continue;
    }

    const thumbnailDataUrl = isVideo ? await createVideoThumb(f) : await createImageThumb(f);
    const durationSeconds = isVideo ? await getVideoDurationSeconds(f).catch(() => null) : null;
    newItems.push({
      id: `gal_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      mediaType: isVideo ? 'video' : 'image',
      blob: f,
      fileName: f.name || `media-${Date.now()}.${isVideo ? 'mp4' : 'jpg'}`,
      fileType: f.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
      thumbnailDataUrl,
      durationSeconds,
      addedAt: Date.now() - i,
      albumName: options?.albumName?.trim() || undefined,
      sizeBytes: f.size || 0,
    });
  }

  if (newItems.length > 0) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const item of newItems) {
          store.put(item);
        }
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error || new Error('Failed to store gallery items'));
        };
      });

      // Keep newest MAX_ITEMS only
      const all = await listRecentGalleryMedia();
      if (all.length > MAX_ITEMS) {
        const dbTrim = await openDb();
        await new Promise<void>((resolve) => {
          const tx = dbTrim.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          for (const extra of all.slice(MAX_ITEMS)) {
            store.delete(extra.id);
          }
          tx.oncomplete = () => {
            dbTrim.close();
            resolve();
          };
          tx.onerror = () => {
            dbTrim.close();
            resolve();
          };
        });
      }
    } catch {
      // ignore storage errors
    }
  }

  return listRecentGalleryMedia();
}

export async function deleteRecentGalleryMedia(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore
  }
}

export function recentGalleryItemToFile(item: RecentGalleryItem): File {
  return new File([item.blob], item.fileName || `media-${item.id}`, {
    type: item.fileType || item.blob.type || (item.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
  });
}

export function formatGalleryDuration(seconds: number | null): string {
  if (!seconds || !Number.isFinite(seconds)) return '';
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

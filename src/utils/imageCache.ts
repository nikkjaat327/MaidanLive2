import { resolveApiMediaUrl } from '../services/api/httpClient.ts';
import { optimizeThumbnailImageUrl } from './imageOptimize.ts';

export type ImageCacheStatus = 'idle' | 'loading' | 'loaded' | 'failed';

interface ImageCacheEntry {
  url: string;
  status: ImageCacheStatus;
  updatedAt: number;
  retryCount: number;
  width?: number;
  height?: number;
}

const MAX_STATUS_ENTRIES = 320;
const MAX_DECODED_REFS = 120;
const MAX_CONCURRENT_PREFETCH = 2;

const statusCache = new Map<string, ImageCacheEntry>();
const decodedImageCache = new Map<string, HTMLImageElement>();
const inFlightPrefetches = new Map<string, Promise<boolean>>();

type PrefetchTask = {
  url: string;
  priority: number;
  resolve: (ok: boolean) => void;
};

const prefetchQueue: PrefetchTask[] = [];
let activePrefetchCount = 0;

function pruneMapOldest<K, V>(map: Map<K, V>, maxEntries: number) {
  while (map.size > maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

export function shouldPrefetchImages(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as any).connection;
  if (!conn) return true;
  if (conn.saveData) return false;
  if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') return false;
  return true;
}

export function getCachedImageEntry(url?: string | null): ImageCacheEntry | null {
  const key = String(url || '').trim();
  if (!key) return null;
  return statusCache.get(key) || null;
}

export function isImageKnownFailed(url?: string | null, ttlMs = 300_000): boolean {
  const entry = getCachedImageEntry(url);
  if (!entry || entry.status !== 'failed') return false;
  return Date.now() - entry.updatedAt < ttlMs;
}

export function markImageLoaded(url: string, dims?: { width?: number; height?: number }): void {
  const key = String(url || '').trim();
  if (!key) return;
  statusCache.delete(key);
  statusCache.set(key, {
    url: key,
    status: 'loaded',
    updatedAt: Date.now(),
    retryCount: 0,
    width: dims?.width,
    height: dims?.height,
  });
  pruneMapOldest(statusCache, MAX_STATUS_ENTRIES);
}

export function markImageFailed(url: string): void {
  const key = String(url || '').trim();
  if (!key) return;
  const prev = statusCache.get(key);
  statusCache.delete(key);
  statusCache.set(key, {
    url: key,
    status: 'failed',
    updatedAt: Date.now(),
    retryCount: (prev?.retryCount || 0) + 1,
  });
  pruneMapOldest(statusCache, MAX_STATUS_ENTRIES);
}

export function invalidateCachedImageUrl(url?: string | null): void {
  const raw = String(url || '').trim();
  if (!raw) return;
  const normalized = resolveApiMediaUrl(raw);
  const candidates = new Set<string>([raw, normalized]);
  for (const key of statusCache.keys()) {
    if (candidates.has(key) || (normalized && key.startsWith(normalized))) {
      statusCache.delete(key);
    }
  }
  for (const key of decodedImageCache.keys()) {
    if (candidates.has(key) || (normalized && key.startsWith(normalized))) {
      decodedImageCache.delete(key);
    }
  }
}

export function withImageRetryParam(url: string, attempt: number): string {
  if (!url || attempt <= 0) return url;
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}_r=${attempt}`;
}

function drainPrefetchQueue() {
  if (typeof window === 'undefined') return;
  while (activePrefetchCount < MAX_CONCURRENT_PREFETCH && prefetchQueue.length > 0) {
    prefetchQueue.sort((a, b) => a.priority - b.priority);
    const task = prefetchQueue.shift();
    if (!task) break;
    activePrefetchCount += 1;

    const startLoad = () =>
      new Promise<boolean>((res) => {
        const existing = statusCache.get(task.url);
        if (existing?.status === 'loaded' && decodedImageCache.has(task.url)) {
          res(true);
          return;
        }

        const img = new Image();
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        const timer = window.setTimeout(() => {
          res(false);
        }, 12000);

        img.onload = () => {
          window.clearTimeout(timer);
          markImageLoaded(task.url, { width: img.naturalWidth, height: img.naturalHeight });
          decodedImageCache.delete(task.url);
          decodedImageCache.set(task.url, img);
          pruneMapOldest(decodedImageCache, MAX_DECODED_REFS);
          res(true);
        };
        img.onerror = () => {
          window.clearTimeout(timer);
          markImageFailed(task.url);
          res(false);
        };
        img.src = task.url;
      });

    startLoad()
      .then((ok) => task.resolve(ok))
      .finally(() => {
        inFlightPrefetches.delete(task.url);
        activePrefetchCount = Math.max(0, activePrefetchCount - 1);
        drainPrefetchQueue();
      });
  }
}

export function prefetchImage(rawUrl?: string | null, targetWidth = 960, priority = 1): Promise<boolean> {
  if (typeof window === 'undefined' || !shouldPrefetchImages()) {
    return Promise.resolve(false);
  }
  const resolved = resolveApiMediaUrl(rawUrl);
  if (!resolved) return Promise.resolve(false);
  const optimized = optimizeThumbnailImageUrl(resolved, targetWidth);
  if (!optimized || optimized.startsWith('blob:') || optimized.startsWith('data:')) {
    return Promise.resolve(false);
  }

  const cached = statusCache.get(optimized);
  if (cached?.status === 'loaded' && decodedImageCache.has(optimized)) {
    return Promise.resolve(true);
  }
  if (cached?.status === 'failed' && Date.now() - cached.updatedAt < 300_000) {
    return Promise.resolve(false);
  }

  const inflight = inFlightPrefetches.get(optimized);
  if (inflight) return inflight;

  const p = new Promise<boolean>((resolve) => {
    prefetchQueue.push({ url: optimized, priority, resolve });
    drainPrefetchQueue();
  });
  inFlightPrefetches.set(optimized, p);
  return p;
}

/**
 * Controlled Instagram-style prefetching for multi-image carousels:
 * prioritizes activeIndex + 1 immediately (low-res thumb -> full slide width),
 * followed by activeIndex - 1 at lower priority.
 */
export function prefetchGalleryAdjacentSlides(
  slides: Array<{ url?: string; thumbnailUrl?: string; type?: string }>,
  activeIndex: number,
  options?: { thumbWidth?: number; fullWidth?: number }
): void {
  if (!Array.isArray(slides) || slides.length <= 1 || !shouldPrefetchImages()) return;

  const thumbWidth = options?.thumbWidth ?? 360;
  const fullWidth = options?.fullWidth ?? 960;

  const nextIdx = activeIndex + 1;
  const prevIdx = activeIndex - 1;

  const queueSlide = (idx: number, basePriority: number) => {
    if (idx < 0 || idx >= slides.length) return;
    const item = slides[idx];
    if (!item) return;
    const targetUrl = item.type === 'video' ? item.thumbnailUrl : item.url;
    if (!targetUrl) return;
    void prefetchImage(targetUrl, thumbWidth, basePriority).then((ok) => {
      if (ok) {
        void prefetchImage(targetUrl, fullWidth, basePriority + 1);
      }
    });
  };

  queueSlide(nextIdx, 1);
  queueSlide(prevIdx, 3);
}

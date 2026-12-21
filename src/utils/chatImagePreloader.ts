import { resolveApiMediaUrl } from '../services/api/httpClient.ts';
import { getCachedImageEntry, isImageKnownFailed, markImageFailed, markImageLoaded } from './imageCache.ts';
import { optimizeThumbnailImageUrl } from './imageOptimize.ts';

const inFlightUrls = new Set<string>();
const queue: string[] = [];
let activeCount = 0;
const MAX_CONCURRENCY = 4;

function pumpQueue() {
  while (activeCount < MAX_CONCURRENCY && queue.length > 0) {
    const url = queue.shift()!;
    if (getCachedImageEntry(url)?.status === 'loaded' || isImageKnownFailed(url)) {
      inFlightUrls.delete(url);
      continue;
    }
    activeCount += 1;
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      markImageLoaded(url, { width: img.naturalWidth, height: img.naturalHeight });
      inFlightUrls.delete(url);
      activeCount = Math.max(0, activeCount - 1);
      pumpQueue();
    };
    img.onerror = () => {
      markImageFailed(url);
      inFlightUrls.delete(url);
      activeCount = Math.max(0, activeCount - 1);
      pumpQueue();
    };
    img.src = url;
  }
}

export function preloadOptimizedImage(rawUrl?: string | null, maxWidth = 640): void {
  if (typeof window === 'undefined' || !rawUrl) return;
  const resolved = resolveApiMediaUrl(rawUrl, { allowTransientBlob: false });
  if (!resolved || resolved.startsWith('blob:') || resolved.startsWith('data:')) return;
  const optimized = optimizeThumbnailImageUrl(resolved, maxWidth);
  if (!optimized) return;
  if (
    inFlightUrls.has(optimized) ||
    getCachedImageEntry(optimized)?.status === 'loaded' ||
    isImageKnownFailed(optimized)
  ) {
    return;
  }
  inFlightUrls.add(optimized);
  queue.push(optimized);
  pumpQueue();
}

export function preloadChatMessagesImages(
  messages: Array<{
    messageType?: string;
    mediaUrl?: string | null;
    thumbnailUrl?: string | null;
    sharedPayload?: Record<string, any> | null;
  }>
): void {
  if (!Array.isArray(messages) || messages.length === 0) return;
  // Prioritize most recent messages first so visible photos at the bottom of the chat appear instantaneously
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (!m) continue;
    if (m.messageType === 'image' && m.mediaUrl) {
      preloadOptimizedImage(m.mediaUrl, 640);
    } else if (m.thumbnailUrl) {
      preloadOptimizedImage(m.thumbnailUrl, 640);
    }
    const sp = m.sharedPayload;
    if (sp && typeof sp === 'object') {
      const candidate =
        sp.thumbnailUrl || sp.mediaUrl || sp.imageUrl || sp.posterUrl || sp.avatarUrl;
      if (typeof candidate === 'string' && candidate) {
        preloadOptimizedImage(candidate, 480);
      }
    }
  }
}

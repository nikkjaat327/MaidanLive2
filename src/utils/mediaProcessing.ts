import { resolveApiMediaUrl } from '../services/api/httpClient.ts';
import { normalizeMediaProtocol } from './imageOptimize.ts';

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

function loadHtmlImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to decode image'));
    };
    img.src = objectUrl;
  });
}

/**
 * Re-encodes mobile gallery photos (HEIC/HEIF/WebP/high-res JPEGs with EXIF orientation)
 * into clean standard JPEG files when decodable by the browser, keeping max side <= maxDimension.
 * If browser cannot decode raw HEIC directly, returns the original file so server Cloudinary
 * pipeline handles transcoding cleanly.
 */
export async function normalizeImageFileForUpload(
  file: File,
  maxDimension = 1600,
  quality = 0.86
): Promise<File> {
  if (!file || file.size <= 0) return file;

  let width = 0;
  let height = 0;
  let drawSource: CanvasImageSource | null = null;
  let bitmap: ImageBitmap | null = null;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
    } else {
      const img = await loadHtmlImageFromFile(file);
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
      drawSource = img;
    }
  } catch {
    try {
      const img = await loadHtmlImageFromFile(file);
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
      drawSource = img;
    } catch {
      return file;
    }
  }

  if (!drawSource || width <= 0 || height <= 0) {
    if (bitmap) bitmap.close();
    return file;
  }

  // Always normalize if HEIC/HEIF/AVIF or oversized or > 2MB
  const lowerMime = (file.type || '').toLowerCase();
  const lowerName = (file.name || '').toLowerCase();
  const needsReencode =
    lowerMime.includes('heic') ||
    lowerMime.includes('heif') ||
    lowerMime.includes('avif') ||
    lowerName.endsWith('.heic') ||
    lowerName.endsWith('.heif') ||
    lowerName.endsWith('.avif') ||
    Math.max(width, height) > maxDimension ||
    file.size > 1.8 * 1024 * 1024;

  if (!needsReencode && (lowerMime === 'image/jpeg' || lowerMime === 'image/png' || lowerMime === 'image/webp')) {
    if (bitmap) bitmap.close();
    return file;
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (bitmap) bitmap.close();
    return file;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(drawSource, 0, 0, targetW, targetH);
  if (bitmap) bitmap.close();

  const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (!blob) return file;

  const baseName = (file.name || 'photo')
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 48) || 'photo';

  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}

export function getVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    let settled = false;
    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onerror = null;
      try {
        video.removeAttribute('src');
        video.load();
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    };
    const finish = (dur: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(dur);
    };
    const timer = window.setTimeout(() => finish(0), 5000);
    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      finish(dur);
    };
    video.onerror = () => finish(0);
    video.src = url;
  });
}

function isCanvasFrameVisiblyNonEmpty(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): boolean {
  try {
    const sampleW = Math.min(24, width);
    const sampleH = Math.min(24, height);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 8 && (data[i] > 10 || data[i + 1] > 10 || data[i + 2] > 10)) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

export function extractVideoPosterBlob(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (!file || typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    let done = false;
    let seekFallbackTimer = 0;
    let triedZeroSeek = false;
    let captureInFlight = false;

    const cleanup = () => {
      window.clearTimeout(seekFallbackTimer);
      video.onloadedmetadata = null;
      video.onloadeddata = null;
      video.oncanplay = null;
      video.onseeked = null;
      video.onerror = null;
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    };
    const finish = (blob: Blob | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(blob);
    };

    const drawCurrentFrame = (allowDarkFallback = false) => {
      if (done || captureInFlight) return false;
      try {
        if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
          const canvas = document.createElement('canvas');
          const scale = Math.min(1, 720 / video.videoWidth);
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            if (!allowDarkFallback && !isCanvasFrameVisiblyNonEmpty(ctx, canvas.width, canvas.height)) {
              return false;
            }
            captureInFlight = true;
            canvas.toBlob(
              (blob) => {
                if (blob && blob.size > 0) {
                  finish(blob);
                } else {
                  captureInFlight = false;
                  if (allowDarkFallback) finish(null);
                }
              },
              'image/jpeg',
              0.82
            );
            return true;
          }
        }
      } catch {
        captureInFlight = false;
      }
      return false;
    };

    const timer = window.setTimeout(() => {
      if (!drawCurrentFrame(true)) {
        finish(null);
      }
    }, 6500);

    const scheduleSeekFallback = () => {
      if (seekFallbackTimer || done) return;
      seekFallbackTimer = window.setTimeout(() => {
        if (done) return;
        if (!drawCurrentFrame(false)) {
          if (!triedZeroSeek) {
            triedZeroSeek = true;
            try {
              video.currentTime = 0;
              void video.play().catch(() => {});
            } catch {
              if (!drawCurrentFrame(true)) finish(null);
            }
            seekFallbackTimer = window.setTimeout(() => {
              if (!done && !drawCurrentFrame(true)) {
                finish(null);
              }
            }, 1500);
          } else if (!drawCurrentFrame(true)) {
            finish(null);
          }
        }
      }, 1100);
    };

    video.onloadedmetadata = () => {
      const target = Number.isFinite(video.duration) && video.duration > 0.7 ? 0.45 : 0;
      try {
        video.currentTime = target;
      } catch {
        // Wait for loadeddata/canplay
      }
      // Mobile WebViews often won't decode a video frame until play() is attempted
      void video.play().catch(() => {});
      scheduleSeekFallback();
    };

    video.onloadeddata = () => {
      scheduleSeekFallback();
    };

    video.oncanplay = () => {
      if (!drawCurrentFrame(false)) {
        scheduleSeekFallback();
      }
    };

    video.onseeked = () => {
      if (!drawCurrentFrame(false)) {
        scheduleSeekFallback();
      }
    };

    video.onerror = () => finish(null);
    video.src = url;
  });
}

function isCloudinaryVideoTransformSegment(seg: string): boolean {
  if (!seg || /^v\d+$/.test(seg)) return false;
  return (
    seg.includes(',') ||
    /^(f_|q_|w_|h_|c_|so_|e_|dpr_|ar_|g_|vc_|ac_|br_|fps_)/.test(seg)
  );
}

function rewriteCloudinaryVideoToPoster(rawUrl: string): string {
  const normalized = normalizeMediaProtocol(rawUrl);
  if (!normalized || !normalized.includes('res.cloudinary.com') || !normalized.includes('/video/upload/')) {
    return normalized;
  }
  try {
    const parsed = new URL(normalized);
    const marker = '/video/upload/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return normalized;

    const prefix = parsed.pathname.slice(0, idx + marker.length);
    const suffix = parsed.pathname.slice(idx + marker.length).replace(/^\/+/, '');
    const segments = suffix.split('/').filter(Boolean);
    if (segments.length === 0) return normalized;

    let offsetToken = 'so_0.5';
    let restStart = 0;
    while (restStart < segments.length - 1 && isCloudinaryVideoTransformSegment(segments[restStart])) {
      const tokens = segments[restStart].split(',').filter(Boolean);
      const existingSo = tokens.find((t) => /^so_\d+(?:\.\d+)?$/.test(t));
      if (existingSo) offsetToken = existingSo;
      restStart += 1;
    }

    let remaining = segments.slice(restStart).join('/');
    if (/\.(mp4|webm|mov|m4v|3gp|3g2|mkv|avi|ts|mts|m2ts|flv|jpg|jpeg|png|webp)$/i.test(remaining)) {
      remaining = remaining.replace(/\.[a-z0-9]+$/i, '.jpg');
    } else {
      remaining = `${remaining}.jpg`;
    }

    parsed.pathname = `${prefix}${offsetToken},f_jpg,q_auto:good,w_720,c_limit/${remaining}`;
    parsed.search = '';
    return parsed.toString();
  } catch {
    return normalized;
  }
}

export function deriveVideoPosterUrl(videoUrl?: string | null, explicitPoster?: string | null): string {
  const cleanExplicit = normalizeMediaProtocol(String(explicitPoster || '').trim());
  if (cleanExplicit) {
    if (cleanExplicit.includes('res.cloudinary.com') && cleanExplicit.includes('/video/upload/')) {
      return rewriteCloudinaryVideoToPoster(cleanExplicit);
    }
    return cleanExplicit;
  }
  const cleanVideo = normalizeMediaProtocol(String(videoUrl || '').trim());
  if (!cleanVideo) return '';
  const localMatch = cleanVideo.match(
    /^(https?:\/\/[^/]+)?\/api\/community\/media\/files\/([a-zA-Z0-9._-]+\.(?:mp4|webm|mov|m4v|3gp|3g2|mkv|avi|ts|mts|m2ts|flv))(?:\?.*)?$/i
  );
  if (localMatch && localMatch[2]) {
    const originPrefix = localMatch[1] || '';
    return `${originPrefix}/api/community/media/thumbnail/${localMatch[2]}`;
  }
  if (cleanVideo.includes('res.cloudinary.com') && cleanVideo.includes('/video/upload/')) {
    return rewriteCloudinaryVideoToPoster(cleanVideo);
  }
  return '';
}

export function resolveVideoPosterUrl(
  videoUrl?: string | null,
  explicitPoster?: string | null,
  options?: { allowTransientBlob?: boolean }
): string {
  const derived = deriveVideoPosterUrl(videoUrl, explicitPoster);
  if (!derived) return '';
  return resolveApiMediaUrl(derived, {
    allowTransientBlob: options?.allowTransientBlob ?? true,
  });
}

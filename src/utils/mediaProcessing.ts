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
    video.playsInline = true;

    let done = false;
    let seekFallbackTimer = 0;
    const cleanup = () => {
      window.clearTimeout(seekFallbackTimer);
      video.onloadedmetadata = null;
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      try {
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

    const drawCurrentFrame = () => {
      try {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          const canvas = document.createElement('canvas');
          const scale = Math.min(1, 640 / video.videoWidth);
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => finish(blob), 'image/jpeg', 0.8);
            return true;
          }
        }
      } catch {
        // ignore
      }
      return false;
    };

    const timer = window.setTimeout(() => finish(null), 5000);
    video.onloadedmetadata = () => {
      const target = Number.isFinite(video.duration) && video.duration > 0.6 ? 0.5 : 0;
      try {
        video.currentTime = target;
      } catch {
        if (!drawCurrentFrame()) finish(null);
      }
    };
    video.onloadeddata = () => {
      if (!seekFallbackTimer) {
        seekFallbackTimer = window.setTimeout(() => {
          if (!done && !drawCurrentFrame()) {
            finish(null);
          }
        }, 1400);
      }
    };
    video.onseeked = () => {
      if (!drawCurrentFrame()) finish(null);
    };
    video.onerror = () => finish(null);
    video.src = url;
  });
}

export function deriveVideoPosterUrl(videoUrl?: string | null, explicitPoster?: string | null): string {
  const cleanExplicit = String(explicitPoster || '').trim();
  if (cleanExplicit) return cleanExplicit;
  const cleanVideo = String(videoUrl || '').trim();
  if (!cleanVideo) return '';
  const localMatch = cleanVideo.match(
    /\/api\/community\/media\/files\/([a-zA-Z0-9._-]+\.(?:mp4|webm|mov|m4v|3gp|3g2|mkv|avi|ts|mts|m2ts|flv))(?:\?.*)?$/i
  );
  if (localMatch && localMatch[1]) {
    return `/api/community/media/thumbnail/${localMatch[1]}`;
  }
  if (cleanVideo.includes('res.cloudinary.com/') && cleanVideo.includes('/video/upload/')) {
    const withTransform = cleanVideo.replace('/video/upload/', '/video/upload/so_0.5,w_640,c_limit/');
    return withTransform.replace(/\.(mp4|webm|mov|m4v|3gp|3g2|mkv|avi|ts|mts|m2ts|flv)(\?.*)?$/i, '.jpg');
  }
  return '';
}

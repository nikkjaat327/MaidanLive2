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
    const cleanup = () => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    };
    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      cleanup();
      resolve(dur);
    };
    video.onerror = () => {
      cleanup();
      resolve(0);
    };
    video.src = url;
  });
}

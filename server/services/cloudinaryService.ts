import { v2 as cloudinary } from 'cloudinary';

function parseCloudinaryUrl(rawUrl: string): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'cloudinary:') return null;
    const cloudName = parsed.hostname.trim();
    const apiKey = decodeURIComponent(parsed.username || '').trim();
    const apiSecret = decodeURIComponent(parsed.password || '').trim();
    if (!cloudName || !apiKey || !apiSecret) return null;
    return { cloudName, apiKey, apiSecret };
  } catch {
    return null;
  }
}

function getCloudinaryCredentials(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  uploadPrefix?: string;
} | null {
  const uploadPrefix = process.env.CLOUDINARY_UPLOAD_PREFIX?.trim() || undefined;
  const directCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
  const directApiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
  const directApiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';

  if (directCloudName && directApiKey && directApiSecret) {
    return {
      cloudName: directCloudName,
      apiKey: directApiKey,
      apiSecret: directApiSecret,
      uploadPrefix,
    };
  }

  const rawUrl = process.env.CLOUDINARY_URL?.trim() || '';
  if (rawUrl) {
    const parsed = parseCloudinaryUrl(rawUrl);
    if (parsed) {
      return { ...parsed, uploadPrefix };
    }
  }

  return null;
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryCredentials() !== null;
}

export interface CloudinaryUploadResult {
  url: string;
  optimizedUrl: string;
  thumbnailUrl?: string;
  publicId: string;
  bytes: number;
  format: string;
  resourceType: string;
  duration?: number;
  width?: number;
  height?: number;
}

export function normalizeCloudinaryHttps(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^http:\/\/res\.cloudinary\.com\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

export function buildOptimizedCloudinaryUrl(
  rawUrl: string,
  options?: { width?: number; quality?: string; crop?: string; dpr?: string; blur?: number }
): string {
  const httpsUrl = normalizeCloudinaryHttps(rawUrl);
  if (!httpsUrl || !httpsUrl.includes('res.cloudinary.com') || !httpsUrl.includes('/upload/')) {
    return httpsUrl;
  }

  try {
    const parsed = new URL(httpsUrl);
    const marker = '/upload/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return httpsUrl;

    const prefix = parsed.pathname.slice(0, idx + marker.length);
    const suffix = parsed.pathname.slice(idx + marker.length).replace(/^\/+/, '');
    const segments = suffix.split('/').filter(Boolean);
    if (segments.length === 0) return httpsUrl;

    const existingParts: string[] = [];
    let restStart = 0;
    const isTransformSeg = (seg: string) =>
      !/^v\d+$/.test(seg) &&
      (seg.includes(',') || /^(f_|q_|w_|h_|c_|so_|e_|dpr_|ar_|g_)/.test(seg));

    if (segments.length > 1 && isTransformSeg(segments[0])) {
      existingParts.push(...segments[0].split(',').filter(Boolean));
      restStart = 1;
    }

    const tokenMap = new Map<string, string>();
    for (const part of existingParts) {
      const prefixKey = part.split('_')[0];
      tokenMap.set(prefixKey, part);
    }

    if (!tokenMap.has('f')) tokenMap.set('f', 'f_auto');
    if (options?.quality) {
      tokenMap.set('q', `q_${options.quality}`);
    } else if (!tokenMap.has('q')) {
      tokenMap.set('q', 'q_auto');
    }

    if (typeof options?.width === 'number' && options.width > 0) {
      const clampedWidth = Math.max(32, Math.min(2400, Math.round(options.width)));
      tokenMap.set('w', `w_${clampedWidth}`);
      if (!tokenMap.has('c')) tokenMap.set('c', `c_${options.crop || 'limit'}`);
      if (options.dpr) tokenMap.set('dpr', `dpr_${options.dpr}`);
    }

    if (typeof options?.blur === 'number' && options.blur > 0) {
      tokenMap.set('e', `e_blur:${Math.round(options.blur)}`);
    }

    const transformSegment = Array.from(tokenMap.values()).join(',');
    const remaining = segments.slice(restStart).join('/');
    parsed.pathname = `${prefix}${transformSegment}/${remaining}`;
    return parsed.toString();
  } catch {
    if (httpsUrl.includes('/upload/f_auto,q_auto/')) return httpsUrl;
    return httpsUrl.replace('/upload/', '/upload/f_auto,q_auto/');
  }
}

export function buildCloudinaryVideoThumbnail(rawUrl: string): string {
  const httpsUrl = normalizeCloudinaryHttps(rawUrl);
  if (!httpsUrl || !httpsUrl.includes('res.cloudinary.com') || !httpsUrl.includes('/upload/')) {
    return '';
  }
  const withTransform = httpsUrl.replace('/upload/', '/upload/so_0.5,f_jpg,q_auto/');
  return withTransform.replace(/\.(mp4|mov|webm|m4v)(\?.*)?$/i, '.jpg$2');
}

export async function uploadBufferToCloudinary(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folder: string;
}): Promise<CloudinaryUploadResult> {
  const creds = getCloudinaryCredentials();
  if (!creds) {
    throw new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL).'
    );
  }

  cloudinary.config({
    cloud_name: creds.cloudName,
    api_key: creds.apiKey,
    api_secret: creds.apiSecret,
    secure: true,
    ...(creds.uploadPrefix ? { upload_prefix: creds.uploadPrefix } : {}),
  });

  const lowerMime = params.mimeType.toLowerCase();
  const isImage = lowerMime.startsWith('image/');
  const isVideo = lowerMime.startsWith('video/');
  const resourceType: 'image' | 'video' | 'auto' = isImage ? 'image' : isVideo ? 'video' : 'auto';
  const baseName = params.fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 60) || 'upload';

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: params.folder,
        resource_type: resourceType,
        public_id: `${baseName}_${Date.now()}`,
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (err, result) => {
        if (err || !result) {
          reject(err || new Error('Cloudinary upload failed without a result.'));
          return;
        }
        const secureUrl = result.secure_url || result.url;
        const optimizedUrl = buildOptimizedCloudinaryUrl(secureUrl);
        resolve({
          url: secureUrl,
          optimizedUrl,
          thumbnailUrl:
            result.resource_type === 'video' ? buildCloudinaryVideoThumbnail(secureUrl) : undefined,
          publicId: result.public_id,
          bytes: Number(result.bytes) || params.buffer.length,
          format: result.format || '',
          resourceType: result.resource_type || resourceType,
          duration: typeof result.duration === 'number' ? result.duration : undefined,
          width: typeof result.width === 'number' ? result.width : undefined,
          height: typeof result.height === 'number' ? result.height : undefined,
        });
      }
    );

    stream.end(params.buffer);
  });
}

export async function deleteFromCloudinary(
  publicId: string,
  resourceType: 'image' | 'raw' | 'video' = 'image'
): Promise<boolean> {
  const cleanId = String(publicId || '').trim();
  if (!cleanId) return false;
  const creds = getCloudinaryCredentials();
  if (!creds) return false;

  try {
    cloudinary.config({
      cloud_name: creds.cloudName,
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
      secure: true,
      ...(creds.uploadPrefix ? { upload_prefix: creds.uploadPrefix } : {}),
    });

    const result = await cloudinary.uploader.destroy(cleanId, {
      resource_type: resourceType,
      invalidate: true,
    });
    return result?.result === 'ok' || result?.result === 'not found';
  } catch (err) {
    console.warn('[Cloudinary] Cleanup failed (non-fatal):', err);
    return false;
  }
}

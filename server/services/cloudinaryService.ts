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
  return replaceCloudinaryVideoTransform(
    httpsUrl,
    'so_0.5,f_jpg,q_auto:good,w_720,c_limit',
    'jpg'
  );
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

export interface ReelsUploadConfig {
  maxSizeMb: number;
  maxSizeBytes: number;
  minDurationSeconds: number;
  maxDurationSeconds: number;
  cloudinaryUsageLimitPercent: number;
  cloudinaryConfigured: boolean;
  allowLocalFallback: boolean;
}

export function getReelsUploadConfig(): ReelsUploadConfig {
  const maxSizeMb = Math.min(
    100,
    Math.max(5, Number(process.env.REELS_MAX_SIZE_MB) || 40)
  );
  const minDurationSeconds = Math.max(
    1,
    Number(process.env.REELS_MIN_DURATION_SECONDS) || 1
  );
  const maxDurationSeconds = Math.min(
    180,
    Math.max(minDurationSeconds, Number(process.env.REELS_MAX_DURATION_SECONDS) || 60)
  );
  const cloudinaryUsageLimitPercent = Math.min(
    99,
    Math.max(50, Number(process.env.REELS_CLOUDINARY_USAGE_LIMIT_PERCENT) || 95)
  );
  const allowLocalFallbackRaw = String(process.env.REELS_ALLOW_LOCAL_FALLBACK ?? 'true')
    .trim()
    .toLowerCase();
  const allowLocalFallback = allowLocalFallbackRaw !== 'false' && allowLocalFallbackRaw !== '0';

  return {
    maxSizeMb,
    maxSizeBytes: maxSizeMb * 1024 * 1024,
    minDurationSeconds,
    maxDurationSeconds,
    cloudinaryUsageLimitPercent,
    cloudinaryConfigured: isCloudinaryConfigured(),
    allowLocalFallback,
  };
}

export interface CloudinaryUsageStatus {
  configured: boolean;
  available: boolean;
  plan: string;
  limitReached: boolean;
  thresholdPercent: number;
  maxUsedPercent: number;
  storagePercent: number | null;
  bandwidthPercent: number | null;
  transformationsPercent: number | null;
  creditsPercent: number | null;
  storageUsedBytes: number | null;
  bandwidthUsedBytes: number | null;
  checkedAt: string | null;
  error?: string;
}

let cachedUsageStatus: { at: number; value: CloudinaryUsageStatus } | null = null;
let usageTestOverride: CloudinaryUsageStatus | null = null;

export function setCloudinaryUsageTestOverride(status: CloudinaryUsageStatus | null): void {
  usageTestOverride = status;
  if (!status) cachedUsageStatus = null;
}

function extractPercentMetric(metric: any): number | null {
  if (!metric || typeof metric !== 'object') return null;
  if (typeof metric.used_percent === 'number' && Number.isFinite(metric.used_percent)) {
    return Number(metric.used_percent.toFixed(2));
  }
  if (
    typeof metric.usage === 'number' &&
    typeof metric.limit === 'number' &&
    metric.limit > 0
  ) {
    return Number(((metric.usage / metric.limit) * 100).toFixed(2));
  }
  return null;
}

export async function getCloudinaryUsageStatus(
  forceRefresh = false
): Promise<CloudinaryUsageStatus> {
  if (usageTestOverride) return usageTestOverride;

  const cfg = getReelsUploadConfig();
  const creds = getCloudinaryCredentials();
  if (!creds) {
    return {
      configured: false,
      available: false,
      plan: 'unconfigured',
      limitReached: false,
      thresholdPercent: cfg.cloudinaryUsageLimitPercent,
      maxUsedPercent: 0,
      storagePercent: null,
      bandwidthPercent: null,
      transformationsPercent: null,
      creditsPercent: null,
      storageUsedBytes: null,
      bandwidthUsedBytes: null,
      checkedAt: null,
    };
  }

  const now = Date.now();
  if (!forceRefresh && cachedUsageStatus && now - cachedUsageStatus.at < 5 * 60 * 1000) {
    return cachedUsageStatus.value;
  }

  try {
    cloudinary.config({
      cloud_name: creds.cloudName,
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
      secure: true,
      ...(creds.uploadPrefix ? { upload_prefix: creds.uploadPrefix } : {}),
    });

    const usage: any = await cloudinary.api.usage();
    const storagePercent = extractPercentMetric(usage?.storage);
    const bandwidthPercent = extractPercentMetric(usage?.bandwidth);
    const transformationsPercent = extractPercentMetric(usage?.transformations);
    const creditsPercent = extractPercentMetric(usage?.credits);

    const nums = [
      storagePercent,
      bandwidthPercent,
      transformationsPercent,
      creditsPercent,
    ].filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const maxUsedPercent = nums.length > 0 ? Math.max(...nums) : 0;

    const status: CloudinaryUsageStatus = {
      configured: true,
      available: true,
      plan: String(usage?.plan || 'Free'),
      limitReached: maxUsedPercent >= cfg.cloudinaryUsageLimitPercent,
      thresholdPercent: cfg.cloudinaryUsageLimitPercent,
      maxUsedPercent,
      storagePercent,
      bandwidthPercent,
      transformationsPercent,
      creditsPercent,
      storageUsedBytes: typeof usage?.storage?.usage === 'number' ? usage.storage.usage : null,
      bandwidthUsedBytes: typeof usage?.bandwidth?.usage === 'number' ? usage.bandwidth.usage : null,
      checkedAt: new Date(now).toISOString(),
    };
    cachedUsageStatus = { at: now, value: status };
    return status;
  } catch (err: any) {
    const errMsg = String(err?.message || 'Unable to inspect Cloudinary account usage');
    return {
      configured: true,
      available: false,
      plan: 'unknown',
      limitReached: false,
      thresholdPercent: cfg.cloudinaryUsageLimitPercent,
      maxUsedPercent: 0,
      storagePercent: null,
      bandwidthPercent: null,
      transformationsPercent: null,
      creditsPercent: null,
      storageUsedBytes: null,
      bandwidthUsedBytes: null,
      checkedAt: new Date(now).toISOString(),
      error: errMsg,
    };
  }
}

export interface SignedReelUploadParams {
  mode: 'cloudinary_direct';
  uploadUrl: string;
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  resourceType: 'video';
}

export function createSignedReelUploadParams(params: {
  userId: string;
  fileName?: string;
}): SignedReelUploadParams {
  const creds = getCloudinaryCredentials();
  if (!creds) {
    throw new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  cloudinary.config({
    cloud_name: creds.cloudName,
    api_key: creds.apiKey,
    api_secret: creds.apiSecret,
    secure: true,
    ...(creds.uploadPrefix ? { upload_prefix: creds.uploadPrefix } : {}),
  });

  const safeUserSuffix =
    String(params.userId || 'usr')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(-10) || 'usr';
  const randSuffix = Math.random().toString(36).slice(2, 8);
  const folder = 'maidanlive/reels';
  const publicId = `reel_${safeUserSuffix}_${Date.now()}_${randSuffix}`;
  const timestamp = Math.floor(Date.now() / 1000);

  // Sign only upload destination params — never generate eager derivatives that consume extra credits
  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
  };
  const signature = cloudinary.utils.api_sign_request(paramsToSign, creds.apiSecret);

  const uploadOrigin = creds.uploadPrefix
    ? creds.uploadPrefix.replace(/\/+$/, '')
    : 'https://api.cloudinary.com';

  return {
    mode: 'cloudinary_direct',
    uploadUrl: `${uploadOrigin}/v1_1/${encodeURIComponent(creds.cloudName)}/video/upload`,
    cloudName: creds.cloudName,
    apiKey: creds.apiKey,
    timestamp,
    signature,
    folder,
    publicId,
    resourceType: 'video',
  };
}

export function isTrustedCloudinaryVideoUrl(rawUrl: string): boolean {
  const httpsUrl = normalizeCloudinaryHttps(rawUrl);
  if (!httpsUrl) return false;
  try {
    const parsed = new URL(httpsUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') return false;
    const creds = getCloudinaryCredentials();
    if (creds) {
      const expectedPrefix = `/${creds.cloudName}/video/upload/`;
      if (!parsed.pathname.startsWith(expectedPrefix)) {
        return false;
      }
    } else if (!parsed.pathname.includes('/video/upload/')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function replaceCloudinaryVideoTransform(
  rawUrl: string,
  transformToken: string,
  targetExtension: 'mp4' | 'jpg'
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

    let restStart = 0;
    const isTransformSeg = (seg: string) =>
      !/^v\d+$/.test(seg) &&
      (seg.includes(',') ||
        /^(f_|q_|w_|h_|c_|so_|e_|dpr_|ar_|g_|vc_|ac_|br_|fps_)/.test(seg));
    while (restStart < segments.length - 1 && isTransformSeg(segments[restStart])) {
      restStart += 1;
    }

    let remaining = segments.slice(restStart).join('/');
    if (/\.(mp4|mov|webm|m4v|3gp|3g2|mkv|avi|ts|mts|m2ts|flv|jpg|jpeg|png|webp)$/i.test(remaining)) {
      remaining = remaining.replace(/\.[a-z0-9]+$/i, `.${targetExtension}`);
    } else {
      remaining = `${remaining}.${targetExtension}`;
    }

    parsed.pathname = `${prefix}${transformToken}/${remaining}`;
    parsed.search = '';
    return parsed.toString();
  } catch {
    return httpsUrl;
  }
}

export function buildCloudinaryReelPlaybackUrl(
  rawUrl: string,
  quality: 'standard' | 'data_saver' = 'standard'
): string {
  const httpsUrl = normalizeCloudinaryHttps(rawUrl);
  if (!httpsUrl) return '';
  if (!httpsUrl.includes('res.cloudinary.com')) return httpsUrl;
  const transform =
    quality === 'data_saver'
      ? 'f_mp4,q_auto:eco,vc_auto,w_480,c_limit'
      : 'f_mp4,q_auto:good,vc_auto,w_720,c_limit';
  return replaceCloudinaryVideoTransform(httpsUrl, transform, 'mp4');
}

export function buildCloudinaryReelThumbnailUrl(
  rawUrl: string,
  coverTimestampSeconds?: number | null
): string {
  const httpsUrl = normalizeCloudinaryHttps(rawUrl);
  if (!httpsUrl || !httpsUrl.includes('res.cloudinary.com') || !httpsUrl.includes('/upload/')) {
    return '';
  }
  const offset =
    typeof coverTimestampSeconds === 'number' &&
    Number.isFinite(coverTimestampSeconds) &&
    coverTimestampSeconds >= 0 &&
    coverTimestampSeconds <= 180
      ? Number(coverTimestampSeconds.toFixed(2))
      : 0.5;
  return replaceCloudinaryVideoTransform(
    httpsUrl,
    `so_${offset},f_jpg,q_auto:good,w_720,c_limit`,
    'jpg'
  );
}

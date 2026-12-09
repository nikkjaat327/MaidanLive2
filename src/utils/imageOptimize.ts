import { getLowDataModePreference } from './viewerPreferences.ts';

export interface CloudinaryTransformOptions {
  width?: number;
  quality?: 'auto' | 'auto:eco' | 'auto:good' | 'auto:low' | 'auto:best';
  crop?: 'limit' | 'fill' | 'fit' | 'thumb';
  dpr?: 'auto' | '1.0' | '2.0';
  blur?: number;
}

function getEffectiveNetworkQuality(): 'auto' | 'auto:eco' | 'auto:low' {
  if (getLowDataModePreference()) return 'auto:eco';
  if (typeof navigator === 'undefined') return 'auto';
  const conn = (navigator as any).connection;
  if (!conn) return 'auto';
  if (conn.saveData) return 'auto:low';
  if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') return 'auto:low';
  if (conn.effectiveType === '3g') return 'auto:eco';
  return 'auto';
}

export function normalizeMediaProtocol(url?: string | null): string {
  const raw = typeof url === 'string' ? url.trim() : '';
  if (!raw) return '';
  if (/^http:\/\/res\.cloudinary\.com\//i.test(raw)) {
    return raw.replace(/^http:\/\//i, 'https://');
  }
  return raw;
}

export function isSafeImageUrl(
  url?: string | null,
  options?: { allowTransientBlob?: boolean }
): boolean {
  const raw = typeof url === 'string' ? url.trim() : '';
  if (!raw) return false;
  const lower = raw.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return false;
  }
  if (lower.startsWith('blob:')) {
    return Boolean(options?.allowTransientBlob);
  }
  return true;
}

function isTransformSegment(seg: string): boolean {
  if (!seg || /^v\d+$/.test(seg)) return false;
  return (
    seg.includes(',') ||
    /^(f_|q_|w_|h_|c_|so_|e_|dpr_|ar_|g_|fl_)/.test(seg)
  );
}

/**
 * Generates an optimized Cloudinary URL with merged width/format/quality/dpr transforms,
 * even when base URLs already contain `f_auto,q_auto` from backend upload storage.
 * Non-Cloudinary URLs, local `/assets/`, `/api/...`, and data/blob URIs pass through cleanly.
 */
export function buildCloudinaryVariantUrl(
  url?: string | null,
  options?: CloudinaryTransformOptions
): string {
  const normalized = normalizeMediaProtocol(url);
  if (!normalized) return '';

  if (
    normalized.startsWith('/') ||
    normalized.startsWith('data:') ||
    normalized.startsWith('blob:')
  ) {
    return normalized;
  }

  const marker = '/image/upload/';
  const idx = normalized.indexOf(marker);
  if (idx === -1 || !normalized.includes('res.cloudinary.com')) {
    return normalized;
  }

  try {
    const prefix = normalized.slice(0, idx + marker.length);
    const afterMarker = normalized.slice(idx + marker.length).replace(/^\/+/, '');
    const queryIdx = afterMarker.indexOf('?');
    const pathOnly = queryIdx >= 0 ? afterMarker.slice(0, queryIdx) : afterMarker;
    const querySuffix = queryIdx >= 0 ? afterMarker.slice(queryIdx) : '';

    const segments = pathOnly.split('/').filter(Boolean);
    if (segments.length === 0) return normalized;

    const tokenMap = new Map<string, string>();
    let restStart = 0;

    // Collect existing transform segment(s) before v<digits> or publicId
    while (restStart < segments.length - 1 && isTransformSegment(segments[restStart])) {
      for (const token of segments[restStart].split(',').filter(Boolean)) {
        const key = token.split('_')[0];
        tokenMap.set(key, token);
      }
      restStart += 1;
    }

    if (!tokenMap.has('f')) tokenMap.set('f', 'f_auto');

    const desiredQuality = options?.quality || getEffectiveNetworkQuality();
    if (options?.quality || !tokenMap.has('q') || tokenMap.get('q') === 'q_auto') {
      tokenMap.set('q', `q_${desiredQuality}`);
    }

    if (typeof options?.width === 'number' && options.width > 0) {
      const clampedWidth = Math.max(48, Math.min(1800, Math.round(options.width)));
      tokenMap.set('w', `w_${clampedWidth}`);
      tokenMap.set('c', `c_${options.crop || 'limit'}`);
      tokenMap.set('dpr', `dpr_${options.dpr || 'auto'}`);
    }

    if (typeof options?.blur === 'number' && options.blur > 0) {
      tokenMap.set('e', `e_blur:${Math.round(options.blur)}`);
    }

    const transformSegment = Array.from(tokenMap.values()).join(',');
    const remaining = segments.slice(restStart).join('/');
    return `${prefix}${transformSegment}/${remaining}${querySuffix}`;
  } catch {
    return normalized;
  }
}

export function buildCloudinaryBlurPlaceholderUrl(url?: string | null): string {
  const normalized = normalizeMediaProtocol(url);
  if (!normalized || !normalized.includes('res.cloudinary.com') || !normalized.includes('/image/upload/')) {
    return '';
  }
  return buildCloudinaryVariantUrl(normalized, {
    width: 32,
    quality: 'auto:low',
    crop: 'limit',
    blur: 800,
    dpr: '1.0',
  });
}

export function buildImageSrcSet(
  url?: string | null,
  widths: number[] = [320, 640, 960, 1280],
  options?: Pick<CloudinaryTransformOptions, 'quality'>
): string | undefined {
  const normalized = normalizeMediaProtocol(url);
  if (!normalized || !normalized.includes('res.cloudinary.com') || !normalized.includes('/image/upload/')) {
    return undefined;
  }
  const uniqueSorted = Array.from(new Set(widths.filter((w) => w >= 48 && w <= 1800))).sort(
    (a, b) => a - b
  );
  if (uniqueSorted.length < 2) return undefined;
  return uniqueSorted
    .map(
      (w) =>
        `${buildCloudinaryVariantUrl(normalized, { width: w, quality: options?.quality })} ${w}w`
    )
    .join(', ');
}

/**
 * Optimizes thumbnail / avatar / gallery image URLs while preserving local/API routes
 * and safely merging Cloudinary width/quality transforms even when `f_auto,q_auto` exists.
 */
export function optimizeThumbnailImageUrl(
  url?: string | null,
  maxWidth = 360,
  options?: Pick<CloudinaryTransformOptions, 'quality'>
): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = normalizeMediaProtocol(url);
  if (!trimmed) return '';

  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  return buildCloudinaryVariantUrl(trimmed, { width: maxWidth, quality: options?.quality });
}

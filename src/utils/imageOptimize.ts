/**
 * Optimizes thumbnail / avatar image URLs without altering local assets, data/blob URIs,
 * or non-Cloudinary URLs. Video URLs must never pass through this helper.
 */
export function optimizeThumbnailImageUrl(url?: string | null, maxWidth = 360): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const marker = '/image/upload/';
  const idx = trimmed.indexOf(marker);
  if (idx === -1 || !trimmed.includes('res.cloudinary.com')) {
    return trimmed;
  }

  const afterMarker = trimmed.slice(idx + marker.length);
  const firstSegment = afterMarker.split('/')[0] || '';

  // Leave URL untouched if Cloudinary image transforms are already present
  if (
    firstSegment.includes('f_auto') ||
    firstSegment.includes('q_auto') ||
    /(^|,)w_\d+/.test(firstSegment)
  ) {
    return trimmed;
  }

  const clampedWidth = Math.max(64, Math.min(1600, Math.round(maxWidth)));
  const prefix = trimmed.slice(0, idx + marker.length);
  return `${prefix}f_auto,q_auto,w_${clampedWidth},c_limit/${afterMarker}`;
}

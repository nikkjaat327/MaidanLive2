import { SecurityPolicy } from '../models/SecurityPolicy.ts';

export const DEFAULT_SPLASH_IMAGE_URL = '/splash-players.webp';
export const DEFAULT_SPLASH_FALLBACK_IMAGE_URL = '/splash-players-opt.jpg';
export const DEFAULT_SPLASH_DURATION_MS = 4000;
export const MIN_SPLASH_DURATION_MS = 500;
export const MAX_SPLASH_DURATION_MS = 15000;

export interface ResolvedSplashConfig {
  /** Custom image URL set by admin ('' means use built-in default artwork) */
  imageUrl: string;
  /** Effective URL for display (custom URL if set, otherwise default) */
  effectiveImageUrl: string;
  /** Duration in milliseconds (default 4000ms) */
  durationMs: number;
  defaultImageUrl: string;
  defaultDurationMs: number;
  updatedByName?: string;
  updatedAt?: string;
}

const CACHE_TTL_MS = 10_000;
let cachedSplash: { at: number; value: ResolvedSplashConfig } | null = null;

export function invalidateSplashConfigCache(): void {
  cachedSplash = null;
}

export function sanitizeSplashImageUrl(value: unknown): { valid: boolean; url: string } {
  if (value === undefined || value === null) return { valid: true, url: '' };
  if (typeof value !== 'string') return { valid: false, url: '' };
  const trimmed = value.trim();
  if (!trimmed) return { valid: true, url: '' };
  if (trimmed.length > 1000) return { valid: false, url: '' };

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('blob:') ||
    lower.startsWith('data:') ||
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return { valid: false, url: '' };
  }

  // Allow safe root-relative paths like /splash-players.webp, /assets/..., /api/media/public/...
  if (trimmed.startsWith('/')) {
    if (/^\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*$/.test(trimmed)) {
      return { valid: true, url: trimmed };
    }
    return { valid: false, url: '' };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { valid: true, url: parsed.toString() };
    }
    return { valid: false, url: '' };
  } catch {
    return { valid: false, url: '' };
  }
}

export function sanitizeSplashDurationMs(value: unknown): { valid: boolean; durationMs: number } {
  if (value === undefined || value === null || value === '') {
    return { valid: true, durationMs: DEFAULT_SPLASH_DURATION_MS };
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return { valid: false, durationMs: DEFAULT_SPLASH_DURATION_MS };
  }
  const rounded = Math.round(num);
  return {
    valid: true,
    durationMs: Math.min(MAX_SPLASH_DURATION_MS, Math.max(MIN_SPLASH_DURATION_MS, rounded)),
  };
}

export async function getSplashConfig(options?: { bypassCache?: boolean }): Promise<ResolvedSplashConfig> {
  const now = Date.now();
  if (!options?.bypassCache && cachedSplash && now - cachedSplash.at < CACHE_TTL_MS) {
    return cachedSplash.value;
  }
  try {
    const policy: any = await SecurityPolicy.findOne({ key: 'default' }).lean();
    const checkedUrl = sanitizeSplashImageUrl(policy?.splashImageUrl || '');
    const imageUrl = checkedUrl.valid ? checkedUrl.url : '';
    const checkedDur = sanitizeSplashDurationMs(policy?.splashDurationMs);
    const durationMs = checkedDur.valid ? checkedDur.durationMs : DEFAULT_SPLASH_DURATION_MS;
    const value: ResolvedSplashConfig = {
      imageUrl,
      effectiveImageUrl: imageUrl || DEFAULT_SPLASH_IMAGE_URL,
      durationMs,
      defaultImageUrl: DEFAULT_SPLASH_IMAGE_URL,
      defaultDurationMs: DEFAULT_SPLASH_DURATION_MS,
      updatedByName: policy?.updatedByName || '',
      updatedAt: policy?.updatedAt ? new Date(policy.updatedAt).toISOString() : undefined,
    };
    cachedSplash = { at: now, value };
    return value;
  } catch {
    return {
      imageUrl: '',
      effectiveImageUrl: DEFAULT_SPLASH_IMAGE_URL,
      durationMs: DEFAULT_SPLASH_DURATION_MS,
      defaultImageUrl: DEFAULT_SPLASH_IMAGE_URL,
      defaultDurationMs: DEFAULT_SPLASH_DURATION_MS,
    };
  }
}

export const AUTH_HERO_WEBP_URL = '/auth-athletes.webp';
export const AUTH_HERO_JPG_URL = '/auth-athletes.jpg';

let retainedAuthHeroImage: HTMLImageElement | null = null;
let preloadStarted = false;
let webpSupportPromise: Promise<boolean> | null = null;

function checkWebpSupport(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (!webpSupportPromise) {
    webpSupportPromise = new Promise<boolean>((resolve) => {
      const test = new Image();
      test.onload = () => resolve(test.width > 0 && test.height > 0);
      test.onerror = () => resolve(false);
      test.src =
        'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
    });
  }
  return webpSupportPromise;
}

/**
 * Downloads, decodes, and retains the Login / Create Account hero banner image in memory
 * so opening /login or /register renders the artwork on frame 1 with zero flicker or wait.
 */
export function preloadAuthHeroImage(): void {
  if (typeof window === 'undefined' || preloadStarted) return;
  preloadStarted = true;

  void checkWebpSupport().then((supportsWebp) => {
    const src = supportsWebp ? AUTH_HERO_WEBP_URL : AUTH_HERO_JPG_URL;
    const img = new Image();
    img.decoding = 'async';
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
    } catch {
      // ignore unsupported fetchPriority property
    }
    img.src = src;
    retainedAuthHeroImage = img;

    if (typeof img.decode === 'function') {
      img.decode().catch(() => {
        // Fallback silently if decode rejects (browser will decode on paint)
      });
    }
  });
}

export const LIVE_HERO_WEBP_URL = '/live-broadcasts-hero.webp';
export const LIVE_HERO_JPG_URL = '/live-broadcasts-hero.jpg';

let retainedLiveHeroImage: HTMLImageElement | null = null;
let liveHeroPreloadStarted = false;

export function preloadLiveHeroImage(): void {
  if (typeof window === 'undefined' || liveHeroPreloadStarted) return;
  liveHeroPreloadStarted = true;

  void checkWebpSupport().then((supportsWebp) => {
    const src = supportsWebp ? LIVE_HERO_WEBP_URL : LIVE_HERO_JPG_URL;
    const img = new Image();
    img.decoding = 'async';
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
    } catch {
      // ignore unsupported fetchPriority property
    }
    img.src = src;
    retainedLiveHeroImage = img;

    if (typeof img.decode === 'function') {
      img.decode().catch(() => {
        // Fallback silently if decode rejects
      });
    }
  });
}

export function isAuthHeroPreloaded(): boolean {
  return Boolean(retainedAuthHeroImage && retainedAuthHeroImage.complete && retainedAuthHeroImage.naturalWidth > 0);
}

export function isLiveHeroPreloaded(): boolean {
  return Boolean(retainedLiveHeroImage && retainedLiveHeroImage.complete && retainedLiveHeroImage.naturalWidth > 0);
}

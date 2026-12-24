import liveBroadcastsHeroBranded from '../assets/images/live_broadcasts_hero_branded_1798034995121.jpg';
import authAthletesFullPortrait from '../assets/images/auth_athletes_full_1798084013251.jpg';
import authAthletesFullWide from '../assets/images/auth_athletes_full_wide_1798084013244.jpg';

export const AUTH_HERO_PORTRAIT_URL = authAthletesFullPortrait;
export const AUTH_HERO_WIDE_URL = authAthletesFullWide;
export const AUTH_HERO_WEBP_URL = authAthletesFullWide;
export const AUTH_HERO_JPG_URL = authAthletesFullPortrait;

let retainedAuthHeroImage: HTMLImageElement | null = null;
let preloadStarted = false;

/**
 * Downloads, decodes, and retains the Login / Create Account full-body hero image in memory
 * so opening /login or /register renders the artwork on frame 1 with zero flicker or wait.
 */
export function preloadAuthHeroImage(): void {
  if (typeof window === 'undefined' || preloadStarted) return;
  preloadStarted = true;

  const isLandscapeWide =
    window.innerWidth >= 640 && window.innerWidth >= window.innerHeight;
  const src = isLandscapeWide ? AUTH_HERO_WIDE_URL : AUTH_HERO_PORTRAIT_URL;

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
}

export const LIVE_HERO_WEBP_URL = liveBroadcastsHeroBranded;
export const LIVE_HERO_JPG_URL = liveBroadcastsHeroBranded;

let retainedLiveHeroImage: HTMLImageElement | null = null;
let liveHeroPreloadStarted = false;

export function preloadLiveHeroImage(): void {
  if (typeof window === 'undefined' || liveHeroPreloadStarted) return;
  liveHeroPreloadStarted = true;

  const img = new Image();
  img.decoding = 'async';
  try {
    (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
  } catch {
    // ignore unsupported fetchPriority property
  }
  img.src = liveBroadcastsHeroBranded;
  retainedLiveHeroImage = img;

  if (typeof img.decode === 'function') {
    img.decode().catch(() => {
      // Fallback silently if decode rejects
    });
  }
}

export function isAuthHeroPreloaded(): boolean {
  return Boolean(retainedAuthHeroImage && retainedAuthHeroImage.complete && retainedAuthHeroImage.naturalWidth > 0);
}

export function isLiveHeroPreloaded(): boolean {
  return Boolean(retainedLiveHeroImage && retainedLiveHeroImage.complete && retainedLiveHeroImage.naturalWidth > 0);
}

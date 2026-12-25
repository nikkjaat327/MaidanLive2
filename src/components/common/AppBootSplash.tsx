import { useEffect } from "react";
import { preloadAuthHeroImage } from "../../utils/authHeroPreload.ts";

const BOOT_SPLASH_ID = "ml-boot-splash";
const BOOT_CLASS = "ml-booting";
const SPLASH_STORAGE_KEY = "ml_splash_config_v1";
const DEFAULT_DISPLAY_MS = 4000;
const MIN_ALLOWED_MS = 500;
const MAX_ALLOWED_MS = 15000;
const FALLBACK_SPLASH_IMAGE = "/splash-players-opt.jpg";
const DEFAULT_AMBIENT_IMAGE = "/splash-players-bg.webp";
const FADE_OUT_MS = 420;

export interface BootSplashConfig {
  imageUrl?: string;
  effectiveImageUrl?: string;
  durationMs?: number;
}

declare global {
  interface Window {
    __ML_SPLASH_CONFIG__?: BootSplashConfig;
    __ML_SPLASH_MANAGED__?: boolean;
  }
}

let splashDismissScheduled = false;

function clampDurationMs(raw: unknown): number {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0
    ? Math.min(MAX_ALLOWED_MS, Math.max(MIN_ALLOWED_MS, Math.round(num)))
    : DEFAULT_DISPLAY_MS;
}

function normalizeConfig(cfg?: BootSplashConfig | null): {
  imageUrl: string;
  effectiveImageUrl: string;
  durationMs: number;
} {
  const imageUrl = typeof cfg?.imageUrl === "string" ? cfg.imageUrl.trim() : "";
  const effectiveImageUrl =
    imageUrl ||
    (typeof cfg?.effectiveImageUrl === "string" && cfg.effectiveImageUrl.trim()
      ? cfg.effectiveImageUrl.trim()
      : "/splash-players.webp");
  return {
    imageUrl,
    effectiveImageUrl,
    durationMs: clampDurationMs(cfg?.durationMs),
  };
}

export function persistSplashConfig(cfg: BootSplashConfig): void {
  if (typeof window === "undefined") return;
  const normalized = normalizeConfig(cfg);
  window.__ML_SPLASH_CONFIG__ = normalized;
  try {
    window.localStorage.setItem(
      SPLASH_STORAGE_KEY,
      JSON.stringify({ ...normalized, updatedAt: Date.now() })
    );
  } catch {
    // ignore storage quota errors
  }
}

function readInitialSplashConfig(): { imageUrl: string; durationMs: number } {
  if (typeof window === "undefined") {
    return { imageUrl: "", durationMs: DEFAULT_DISPLAY_MS };
  }
  if (window.__ML_SPLASH_CONFIG__) {
    return normalizeConfig(window.__ML_SPLASH_CONFIG__);
  }
  try {
    const raw = window.localStorage.getItem(SPLASH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BootSplashConfig;
      if (parsed && typeof parsed === "object") {
        return normalizeConfig(parsed);
      }
    }
  } catch {
    // ignore corrupted cache
  }
  return { imageUrl: "", durationMs: DEFAULT_DISPLAY_MS };
}

function applySplashImageToDom(splashEl: HTMLElement, imageUrl: string): boolean {
  const imgEl = splashEl.querySelector("img.ml-boot-hero-img") as HTMLImageElement | null;
  const pictureEl = splashEl.querySelector("picture.ml-boot-hero-picture");
  const ambientEl = splashEl.querySelector(".ml-boot-bg-ambient") as HTMLElement | null;
  if (!imgEl) return false;

  const targetSrc = imageUrl || FALLBACK_SPLASH_IMAGE;
  const currentSrc = imgEl.getAttribute("src") || "";

  if (imageUrl) {
    const sourceEl = pictureEl?.querySelector("source");
    if (sourceEl) sourceEl.remove();
    if (ambientEl) {
      ambientEl.style.backgroundImage = `url("${imageUrl.replace(/"/g, "%22")}")`;
    }
  } else if (ambientEl) {
    ambientEl.style.backgroundImage = `url("${DEFAULT_AMBIENT_IMAGE}")`;
  }

  if (currentSrc !== targetSrc) {
    imgEl.setAttribute("src", targetSrc);
    return true;
  }
  return false;
}

function finishBootSplash() {
  if (typeof document === "undefined") return;
  const rootEl = document.documentElement;
  const splashEl = document.getElementById(BOOT_SPLASH_ID);
  if (!splashEl) {
    rootEl.classList.remove(BOOT_CLASS);
    return;
  }

  window.requestAnimationFrame(() => {
    splashEl.classList.add("ml-boot-splash--exit");
  });

  window.setTimeout(() => {
    splashEl.remove();
    rootEl.classList.remove(BOOT_CLASS);
  }, FADE_OUT_MS);
}

export function AppBootSplash() {
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (splashDismissScheduled) return;
    splashDismissScheduled = true;

    const isObsOverlay = window.location.pathname.startsWith("/broadcast/overlay/view/");
    const splashEl = document.getElementById(BOOT_SPLASH_ID);
    if (isObsOverlay || !splashEl) {
      splashEl?.remove();
      document.documentElement.classList.remove(BOOT_CLASS);
      preloadAuthHeroImage();
      return;
    }

    window.__ML_SPLASH_MANAGED__ = true;
    let activeDurationMs = readInitialSplashConfig().durationMs;
    let activeImageUrl = readInitialSplashConfig().imageUrl;
    const imgEl = splashEl.querySelector("img.ml-boot-hero-img") as HTMLImageElement | null;
    const pictureEl = splashEl.querySelector("picture.ml-boot-hero-picture");

    const swappedOnInit = applySplashImageToDom(splashEl, activeImageUrl);

    // Fallback gracefully to bundled image if custom external URL fails to load
    let triedFallback = false;
    const onImgError = () => {
      if (!imgEl || triedFallback) return;
      if (imgEl.getAttribute("src") !== FALLBACK_SPLASH_IMAGE) {
        triedFallback = true;
        const sourceEl = pictureEl?.querySelector("source");
        if (sourceEl) sourceEl.remove();
        imgEl.setAttribute("src", FALLBACK_SPLASH_IMAGE);
      }
    };
    imgEl?.addEventListener("error", onImgError);

    let done = false;
    let dismissTimer: number | null = null;
    let safetyTimer: number | null = null;
    let imageStartedAt = typeof performance !== "undefined" ? performance.now() : 0;

    const clearTimers = () => {
      if (dismissTimer !== null) {
        window.clearTimeout(dismissTimer);
        dismissTimer = null;
      }
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
    };

    const dismiss = () => {
      if (done) return;
      done = true;
      clearTimers();
      finishBootSplash();
    };

    const scheduleDismissFrom = (anchorPerfNow: number) => {
      if (done) return;
      clearTimers();
      const now = typeof performance !== "undefined" ? performance.now() : 0;
      const elapsed = Math.max(0, now - anchorPerfNow);
      const remaining = Math.max(0, activeDurationMs - elapsed);
      dismissTimer = window.setTimeout(dismiss, remaining);
      safetyTimer = window.setTimeout(() => {
        preloadAuthHeroImage();
        dismiss();
      }, remaining + 3000);
    };

    const revealAndSchedule = (anchorPerfNow: number) => {
      if (done) return;
      splashEl.classList.add("ml-splash-ready");
      preloadAuthHeroImage();
      scheduleDismissFrom(anchorPerfNow);
    };

    let activeLoadCleanup: (() => void) | null = null;
    const waitForImageAndReveal = (resetAnchor: boolean) => {
      if (activeLoadCleanup) {
        activeLoadCleanup();
        activeLoadCleanup = null;
      }
      if (!imgEl || (!resetAnchor && imgEl.complete)) {
        const anchor = resetAnchor
          ? typeof performance !== "undefined"
            ? performance.now()
            : 0
          : 0;
        imageStartedAt = anchor;
        if (imgEl && typeof imgEl.decode === "function") {
          imgEl.decode().then(
            () => revealAndSchedule(anchor),
            () => revealAndSchedule(anchor)
          );
        } else {
          revealAndSchedule(anchor);
        }
        return;
      }

      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
      safetyTimer = window.setTimeout(() => {
        preloadAuthHeroImage();
        dismiss();
      }, activeDurationMs + 3500);

      const onSettled = () => {
        activeLoadCleanup = null;
        if (done) return;
        const anchor = resetAnchor
          ? typeof performance !== "undefined"
            ? performance.now()
            : 0
          : 0;
        imageStartedAt = anchor;
        if (typeof imgEl.decode === "function") {
          imgEl.decode().then(
            () => revealAndSchedule(anchor),
            () => revealAndSchedule(anchor)
          );
        } else {
          revealAndSchedule(anchor);
        }
      };

      imgEl.addEventListener("load", onSettled, { once: true });
      imgEl.addEventListener("error", onSettled, { once: true });
      activeLoadCleanup = () => {
        imgEl.removeEventListener("load", onSettled);
        imgEl.removeEventListener("error", onSettled);
      };
    };

    waitForImageAndReveal(swappedOnInit);

    // Live sync with server so even cached HTML/SW launches pick up admin changes immediately
    const abortCtrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    fetch("/api/splash-config", {
      cache: "no-store",
      credentials: "same-origin",
      signal: abortCtrl?.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BootSplashConfig | null) => {
        if (!data || typeof data !== "object") return;
        const fresh = normalizeConfig(data);
        persistSplashConfig(fresh);
        if (done) return;

        const durationChanged = fresh.durationMs !== activeDurationMs;
        const imageChanged = fresh.imageUrl !== activeImageUrl;
        activeDurationMs = fresh.durationMs;
        activeImageUrl = fresh.imageUrl;

        if (imageChanged) {
          triedFallback = false;
          const swapped = applySplashImageToDom(splashEl, fresh.imageUrl);
          if (swapped) {
            waitForImageAndReveal(true);
            return;
          }
        }
        if (durationChanged) {
          scheduleDismissFrom(imageStartedAt);
        }
      })
      .catch(() => {
        // Offline / slow network: keep initial server-injected or cached config
      });

    return () => {
      abortCtrl?.abort();
      activeLoadCleanup?.();
      clearTimers();
      imgEl?.removeEventListener("error", onImgError);
    };
  }, []);

  return null;
}

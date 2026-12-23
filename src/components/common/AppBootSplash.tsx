import { useEffect } from "react";
import { preloadAuthHeroImage } from "../../utils/authHeroPreload.ts";

const BOOT_SPLASH_ID = "ml-boot-splash";
const BOOT_CLASS = "ml-booting";
const DEFAULT_DISPLAY_MS = 4000;
const MIN_ALLOWED_MS = 500;
const MAX_ALLOWED_MS = 15000;
const FALLBACK_SPLASH_IMAGE = "/splash-players-opt.jpg";
const FADE_OUT_MS = 420;

export interface BootSplashConfig {
  imageUrl?: string;
  effectiveImageUrl?: string;
  durationMs?: number;
}

declare global {
  interface Window {
    __ML_SPLASH_CONFIG__?: BootSplashConfig;
  }
}

let splashDismissScheduled = false;

function readBootSplashConfig(): { imageUrl: string; durationMs: number } {
  const cfg = typeof window !== "undefined" ? window.__ML_SPLASH_CONFIG__ : undefined;
  const rawDur = Number(cfg?.durationMs);
  const durationMs =
    Number.isFinite(rawDur) && rawDur > 0
      ? Math.min(MAX_ALLOWED_MS, Math.max(MIN_ALLOWED_MS, Math.round(rawDur)))
      : DEFAULT_DISPLAY_MS;
  const rawUrl = typeof cfg?.imageUrl === "string" ? cfg.imageUrl.trim() : "";
  return { imageUrl: rawUrl, durationMs };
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

    const { imageUrl, durationMs } = readBootSplashConfig();
    const imgEl = splashEl.querySelector("img.ml-boot-hero-img") as HTMLImageElement | null;
    const pictureEl = splashEl.querySelector("picture.ml-boot-hero-picture");

    // Apply custom admin image if present and not already injected into DOM
    if (imgEl && imageUrl) {
      const sourceEl = pictureEl?.querySelector("source");
      if (sourceEl) sourceEl.remove();
      if (imgEl.getAttribute("src") !== imageUrl) {
        imgEl.setAttribute("src", imageUrl);
      }
      const ambientEl = splashEl.querySelector(".ml-boot-bg-ambient") as HTMLElement | null;
      if (ambientEl) {
        ambientEl.style.backgroundImage = `url("${imageUrl.replace(/"/g, "%22")}")`;
      }
    }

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

    const elapsed = typeof performance !== "undefined" ? performance.now() : 0;
    const remaining = Math.max(0, durationMs - elapsed);

    let done = false;
    const dismiss = () => {
      if (done) return;
      done = true;
      finishBootSplash();
    };

    let revealStarted = false;
    const revealAndSchedule = (waitMs: number) => {
      if (revealStarted) return;
      revealStarted = true;
      splashEl.classList.add("ml-splash-ready");
      preloadAuthHeroImage();
      window.setTimeout(dismiss, Math.max(0, waitMs));
    };

    if (!imgEl || imgEl.complete) {
      if (imgEl && typeof imgEl.decode === "function") {
        imgEl.decode().then(
          () => revealAndSchedule(remaining),
          () => revealAndSchedule(remaining)
        );
      } else {
        revealAndSchedule(remaining);
      }
      return () => {
        imgEl?.removeEventListener("error", onImgError);
      };
    }

    // Ensure safety timer never cuts off the configured duration early
    const safetyTimer = window.setTimeout(() => {
      preloadAuthHeroImage();
      dismiss();
    }, durationMs + 3000);

    const onSettled = () => {
      window.clearTimeout(safetyTimer);
      const afterDecode = () => {
        // Guarantee the user sees the loaded artwork for the configured duration
        const nowElapsed = typeof performance !== "undefined" ? performance.now() : 0;
        const nextWait = Math.max(0, durationMs - nowElapsed);
        revealAndSchedule(nextWait);
      };
      if (typeof imgEl.decode === "function") {
        imgEl.decode().then(afterDecode, afterDecode);
      } else {
        afterDecode();
      }
    };

    imgEl.addEventListener("load", onSettled, { once: true });
    imgEl.addEventListener("error", onSettled, { once: true });

    return () => {
      window.clearTimeout(safetyTimer);
      imgEl.removeEventListener("load", onSettled);
      imgEl.removeEventListener("error", onSettled);
      imgEl.removeEventListener("error", onImgError);
    };
  }, []);

  return null;
}

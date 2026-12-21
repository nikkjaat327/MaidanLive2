import { useEffect } from "react";

const BOOT_SPLASH_ID = "ml-boot-splash";
const BOOT_CLASS = "ml-booting";
const MIN_DISPLAY_MS = 1650;
const FADE_OUT_MS = 420;

let splashDismissScheduled = false;

function finishBootSplash() {
  if (typeof document === "undefined") return;
  const rootEl = document.documentElement;
  const splashEl = document.getElementById(BOOT_SPLASH_ID);
  if (!splashEl) {
    rootEl.classList.remove(BOOT_CLASS);
    return;
  }

  splashEl.classList.add("ml-boot-splash--exit");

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
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const elapsed = typeof performance !== "undefined" ? performance.now() : 0;
    const minDuration = prefersReducedMotion ? 500 : MIN_DISPLAY_MS;
    const remaining = Math.max(0, minDuration - elapsed);

    const imgEl = splashEl.querySelector("img.ml-boot-hero-img") as HTMLImageElement | null;
    let done = false;
    const dismiss = () => {
      if (done) return;
      done = true;
      finishBootSplash();
    };

    const scheduleAfterImage = () => {
      window.setTimeout(dismiss, remaining);
    };

    if (!imgEl || imgEl.complete) {
      scheduleAfterImage();
      return;
    }

    const safetyTimer = window.setTimeout(dismiss, 2800);
    const onSettled = () => {
      window.clearTimeout(safetyTimer);
      window.setTimeout(dismiss, Math.max(remaining, 900));
    };

    imgEl.addEventListener("load", onSettled, { once: true });
    imgEl.addEventListener("error", onSettled, { once: true });

    return () => {
      window.clearTimeout(safetyTimer);
      imgEl.removeEventListener("load", onSettled);
      imgEl.removeEventListener("error", onSettled);
    };
  }, []);

  return null;
}

import { useEffect } from "react";
import { preloadAuthHeroImage } from "../../utils/authHeroPreload.ts";

const BOOT_SPLASH_ID = "ml-boot-splash";
const BOOT_CLASS = "ml-booting";
const MIN_DISPLAY_MS = 1400;
const FADE_OUT_MS = 380;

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
      preloadAuthHeroImage();
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const elapsed = typeof performance !== "undefined" ? performance.now() : 0;
    const minDuration = prefersReducedMotion ? 400 : MIN_DISPLAY_MS;
    const remaining = Math.max(0, minDuration - elapsed);

    const imgEl = splashEl.querySelector("img.ml-boot-hero-img") as HTMLImageElement | null;
    let done = false;
    const dismiss = () => {
      if (done) return;
      done = true;
      finishBootSplash();
    };

    const revealAndSchedule = () => {
      splashEl.classList.add("ml-splash-ready");
      // Preload & decode Login/Register hero image immediately once splash artwork is ready
      preloadAuthHeroImage();
      window.setTimeout(dismiss, remaining);
    };

    if (!imgEl || imgEl.complete) {
      if (imgEl && typeof imgEl.decode === "function") {
        imgEl.decode().then(revealAndSchedule, revealAndSchedule);
      } else {
        revealAndSchedule();
      }
      return;
    }

    const safetyTimer = window.setTimeout(() => {
      preloadAuthHeroImage();
      dismiss();
    }, 2800);

    const onSettled = () => {
      window.clearTimeout(safetyTimer);
      const afterDecode = () => {
        splashEl.classList.add("ml-splash-ready");
        preloadAuthHeroImage();
        window.setTimeout(dismiss, Math.max(remaining, 750));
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
    };
  }, []);

  return null;
}

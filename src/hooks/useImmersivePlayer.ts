import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { MaidanNative } from '../services/native/maidanNativePlugin.ts';
import {
  MediaLayoutState,
  resolveMediaLayoutMode,
} from '../utils/mediaPlayerUtils.ts';

export const EXIT_FULLSCREEN_EVENT = 'maidanlive:exit-fullscreen';
export const UNLOCK_TOUCH_EVENT = 'maidanlive:unlock-touch';

function canUseNativeFullscreen(el: HTMLElement | null): boolean {
  if (!el || typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenEnabled?: boolean };
  const node = el as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  const enabled =
    typeof document.fullscreenEnabled === 'boolean'
      ? document.fullscreenEnabled
      : Boolean(doc.webkitFullscreenEnabled);
  return (
    enabled &&
    (typeof el.requestFullscreen === 'function' ||
      typeof node.webkitRequestFullscreen === 'function')
  );
}

async function tryLockLandscapeOrientation(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (Capacitor.isNativePlatform()) {
      await MaidanNative.setScreenOrientation({
        orientation: 'landscape',
        immersive: true,
      }).catch(() => {});
    }
  } catch {
    // Ignore native orientation plugin errors
  }

  if (typeof screen === 'undefined') return;
  try {
    const orientation = screen.orientation as
      | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
      | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
    }
  } catch {
    // Expected on desktop browsers and iOS Safari where orientation lock is restricted
  }
}

async function tryUnlockOrientation(preferPortrait = false): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (Capacitor.isNativePlatform()) {
      await MaidanNative.setScreenOrientation({
        orientation: preferPortrait ? 'portrait' : 'unspecified',
        immersive: false,
      }).catch(() => {});
      if (preferPortrait) {
        window.setTimeout(() => {
          MaidanNative.setScreenOrientation({
            orientation: 'unspecified',
            immersive: false,
          }).catch(() => {});
        }, 350);
      }
    }
  } catch {
    // Ignore native orientation plugin errors
  }

  if (typeof screen === 'undefined') return;
  try {
    const orientation = screen.orientation as
      | (ScreenOrientation & { unlock?: () => void })
      | undefined;
    if (orientation && typeof orientation.unlock === 'function') {
      orientation.unlock();
    }
  } catch {
    // Safe no-op when unlock is unsupported
  }
}

export interface UseImmersivePlayerOptions {
  autoHideMs?: number;
  initiallyVisible?: boolean;
  isPaused?: boolean;
  onFullscreenFallbackNotice?: (notice: string | null) => void;
}

export function useImmersivePlayer(options: UseImmersivePlayerOptions = {}) {
  const {
    autoHideMs = 5000,
    initiallyVisible = true,
    isPaused = false,
    onFullscreenFallbackNotice,
  } = options;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const autoHideTimerRef = useRef<number | null>(null);
  const lockHintTimerRef = useRef<number | null>(null);
  const autoHidePausedRef = useRef(false);
  const enteredFromPortraitRef = useRef(false);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const wasPausedRef = useRef(isPaused);
  const initiallyVisibleRef = useRef(initiallyVisible);

  const [controlsVisible, setControlsVisible] = useState(initiallyVisible);
  const controlsVisibleRef = useRef(controlsVisible);
  controlsVisibleRef.current = controlsVisible;
  const [touchLocked, setTouchLocked] = useState(false);
  const [lockedHintVisible, setLockedHintVisible] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isExpandedFallback, setIsExpandedFallback] = useState(false);

  const [dimensions, setDimensions] = useState<{
    cw: number;
    ch: number;
    vw: number;
    vh: number;
  }>(() => ({
    cw: 0,
    ch: 0,
    vw: typeof window !== 'undefined' ? window.innerWidth : 1280,
    vh: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const isFullscreenActive = isNativeFullscreen || isExpandedFallback;

  const clearAutoHideTimer = useCallback(() => {
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoHide = useCallback(() => {
    clearAutoHideTimer();
    if (autoHidePausedRef.current || isPausedRef.current) return;
    autoHideTimerRef.current = window.setTimeout(() => {
      autoHideTimerRef.current = null;
      controlsVisibleRef.current = false;
      setControlsVisible(false);
    }, autoHideMs);
  }, [autoHideMs, clearAutoHideTimer]);

  const showControlsTemporarily = useCallback(() => {
    controlsVisibleRef.current = true;
    setControlsVisible(true);
    scheduleAutoHide();
  }, [scheduleAutoHide]);

  const hideControls = useCallback(() => {
    clearAutoHideTimer();
    controlsVisibleRef.current = false;
    setControlsVisible(false);
  }, [clearAutoHideTimer]);

  const toggleControls = useCallback(() => {
    if (controlsVisibleRef.current) {
      clearAutoHideTimer();
      controlsVisibleRef.current = false;
      setControlsVisible(false);
    } else {
      controlsVisibleRef.current = true;
      setControlsVisible(true);
      scheduleAutoHide();
    }
  }, [clearAutoHideTimer, scheduleAutoHide]);

  const notifyUserInteraction = useCallback(() => {
    if (controlsVisibleRef.current) {
      scheduleAutoHide();
    }
  }, [scheduleAutoHide]);

  const pauseAutoHide = useCallback(() => {
    autoHidePausedRef.current = true;
    clearAutoHideTimer();
  }, [clearAutoHideTimer]);

  const resumeAutoHide = useCallback(() => {
    autoHidePausedRef.current = false;
    if (controlsVisibleRef.current) {
      scheduleAutoHide();
    }
  }, [scheduleAutoHide]);

  const showLockedHintBriefly = useCallback(() => {
    setLockedHintVisible(true);
    if (lockHintTimerRef.current !== null) {
      window.clearTimeout(lockHintTimerRef.current);
    }
    lockHintTimerRef.current = window.setTimeout(() => {
      setLockedHintVisible(false);
    }, 2400);
  }, []);

  const toggleTouchLock = useCallback(() => {
    setTouchLocked((prev) => {
      const next = !prev;
      if (next) {
        clearAutoHideTimer();
        controlsVisibleRef.current = false;
        setControlsVisible(false);
        showLockedHintBriefly();
      } else {
        setLockedHintVisible(false);
        controlsVisibleRef.current = true;
        setControlsVisible(true);
        scheduleAutoHide();
      }
      return next;
    });
  }, [clearAutoHideTimer, scheduleAutoHide, showLockedHintBriefly]);

  // Initial mount: show for autoHideMs (5s) then hide cleanly (unless paused)
  useEffect(() => {
    if (initiallyVisibleRef.current) {
      scheduleAutoHide();
    }
    return () => {
      clearAutoHideTimer();
      if (lockHintTimerRef.current !== null) {
        window.clearTimeout(lockHintTimerRef.current);
      }
    };
  }, [clearAutoHideTimer, scheduleAutoHide]);

  // Keep controls visible when paused, and run full autoHideMs timer when playback resumes
  useEffect(() => {
    if (wasPausedRef.current === isPaused) return;
    wasPausedRef.current = isPaused;
    if (isPaused) {
      clearAutoHideTimer();
      controlsVisibleRef.current = true;
      setControlsVisible(true);
    } else if (controlsVisibleRef.current) {
      scheduleAutoHide();
    }
  }, [isPaused, clearAutoHideTimer, scheduleAutoHide]);

  // Observe both container dimensions and viewport/orientation changes (zero iframe remount)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncViewport = () => {
      const el = stageRef.current;
      const rect = el?.getBoundingClientRect();
      setDimensions({
        cw: rect ? Math.round(rect.width) : 0,
        ch: rect ? Math.round(rect.height) : 0,
        vw: window.innerWidth,
        vh: window.innerHeight,
      });
    };

    syncViewport();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const { width, height } = entry.contentRect;
        setDimensions({
          cw: Math.round(width),
          ch: Math.round(height),
          vw: window.innerWidth,
          vh: window.innerHeight,
        });
      });
      ro.observe(stageRef.current);
    }

    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  // Sync html data attributes for global app-nav hiding, touch-lock back handling & scroll lock
  useEffect(() => {
    if (isFullscreenActive) {
      document.documentElement.dataset.broadcastFullscreen = 'true';
    } else {
      delete document.documentElement.dataset.broadcastFullscreen;
    }
    return () => {
      delete document.documentElement.dataset.broadcastFullscreen;
    };
  }, [isFullscreenActive]);

  // Safety cleanup if user navigates away while fullscreen/landscape lock is active
  useEffect(() => {
    return () => {
      tryUnlockOrientation();
    };
  }, []);

  useEffect(() => {
    if (touchLocked) {
      document.documentElement.dataset.playerTouchLocked = 'true';
    } else {
      delete document.documentElement.dataset.playerTouchLocked;
    }
    return () => {
      delete document.documentElement.dataset.playerTouchLocked;
    };
  }, [touchLocked]);

  useEffect(() => {
    const onUnlockTouch = () => {
      setTouchLocked(false);
      setLockedHintVisible(false);
      setControlsVisible(true);
      scheduleAutoHide();
    };
    window.addEventListener(UNLOCK_TOUCH_EVENT, onUnlockTouch);
    return () => window.removeEventListener(UNLOCK_TOUCH_EVENT, onUnlockTouch);
  }, [scheduleAutoHide]);

  // Listen to native fullscreenchange & Android Capacitor hardware back exit event
  useEffect(() => {
    const onFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const fsEl = document.fullscreenElement || doc.webkitFullscreenElement || null;
      const active = Boolean(fsEl && fsEl === stageRef.current);
      setIsNativeFullscreen(active);
      if (!active) {
        void tryUnlockOrientation(enteredFromPortraitRef.current);
      }
      // Show controls briefly after entering/exiting fullscreen
      showControlsTemporarily();
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    };
  }, [showControlsTemporarily]);

  const exitFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    if (isNativeFullscreen || doc.fullscreenElement || doc.webkitFullscreenElement) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } catch {
        setIsNativeFullscreen(false);
      }
    }
    setIsExpandedFallback(false);
    void tryUnlockOrientation(enteredFromPortraitRef.current);
    onFullscreenFallbackNotice?.(null);
    showControlsTemporarily();
  }, [isNativeFullscreen, onFullscreenFallbackNotice, showControlsTemporarily]);

  const enterFullscreen = useCallback(async () => {
    const el = stageRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;

    if (typeof window !== 'undefined') {
      enteredFromPortraitRef.current = window.innerHeight > window.innerWidth;
    }

    onFullscreenFallbackNotice?.(null);

    // On native Capacitor (Android/iOS), lock hardware landscape + immersive edge-to-edge bars directly
    if (Capacitor.isNativePlatform()) {
      setIsExpandedFallback(true);
      await tryLockLandscapeOrientation();
      showControlsTemporarily();
      return;
    }

    if (canUseNativeFullscreen(el) && el) {
      try {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        await tryLockLandscapeOrientation();
        showControlsTemporarily();
        return;
      } catch {
        // Fall through cleanly to Expanded Landscape View
      }
    }

    setIsExpandedFallback(true);
    await tryLockLandscapeOrientation();
    showControlsTemporarily();
  }, [onFullscreenFallbackNotice, showControlsTemporarily]);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreenActive) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }, [isFullscreenActive, exitFullscreen, enterFullscreen]);

  // Escape key + Capacitor Android back button exit event handling
  useEffect(() => {
    if (!isFullscreenActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isExpandedFallback) {
        exitFullscreen();
      }
    };
    const onBackEvent = () => {
      exitFullscreen();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(EXIT_FULLSCREEN_EVENT, onBackEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(EXIT_FULLSCREEN_EVENT, onBackEvent);
    };
  }, [isFullscreenActive, isExpandedFallback, exitFullscreen]);

  // When fullscreen is active on a portrait viewport where the browser blocked hardware rotation,
  // rotate the stage cleanly via CSS into landscape like JioHotstar.
  const isCssLandscapeFallback =
    isFullscreenActive &&
    dimensions.vw > 0 &&
    dimensions.vh > 0 &&
    dimensions.vh > dimensions.vw;

  const layout: MediaLayoutState = useMemo(
    () =>
      resolveMediaLayoutMode({
        containerWidth: isCssLandscapeFallback ? dimensions.vh : dimensions.cw,
        containerHeight: isCssLandscapeFallback ? dimensions.vw : dimensions.ch,
        viewportWidth: isCssLandscapeFallback ? dimensions.vh : dimensions.vw,
        viewportHeight: isCssLandscapeFallback ? dimensions.vw : dimensions.vh,
        isFullscreen: isFullscreenActive,
      }),
    [
      isCssLandscapeFallback,
      dimensions.cw,
      dimensions.ch,
      dimensions.vw,
      dimensions.vh,
      isFullscreenActive,
    ]
  );

  return {
    stageRef,
    controlsVisible,
    touchLocked,
    lockedHintVisible,
    isNativeFullscreen,
    isExpandedFallback,
    isFullscreenActive,
    isCssLandscapeFallback,
    viewportWidth: dimensions.vw,
    viewportHeight: dimensions.vh,
    stageWidth: isCssLandscapeFallback ? dimensions.vh : dimensions.cw,
    stageHeight: isCssLandscapeFallback ? dimensions.vw : dimensions.ch,
    layout,
    showControlsTemporarily,
    hideControls,
    toggleControls,
    notifyUserInteraction,
    pauseAutoHide,
    resumeAutoHide,
    toggleTouchLock,
    showLockedHintBriefly,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}

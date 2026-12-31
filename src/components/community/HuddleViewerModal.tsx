import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import {
  AtSign,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Film,
  GraduationCap,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Shield,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  communityService,
  type HuddleGroup,
  type HuddleViewer,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { resolveVideoPosterUrl } from '../../utils/mediaProcessing.ts';
import { computeReshareLayerLayout } from '../../utils/huddleReshareLayout.ts';
import { hapticLight } from '../../utils/haptics.ts';
import { prefetchImage } from '../../utils/imageCache.ts';
import { markOwnHuddleSeenLocally } from '../../utils/huddleSeen.ts';
import { AppImage } from '../common/AppImage.tsx';
import { ShareContentModal } from './ShareContentModal.tsx';
import { HuddleInteractiveOverlays } from './huddleEditor/HuddleInteractiveOverlays.tsx';

interface HuddleViewerModalProps {
  groups: HuddleGroup[];
  initialGroupIndex: number;
  initialItemId?: string | null;
  open: boolean;
  onClose: () => void;
  onHuddleViewed: (huddleId: string, viewsCount: number) => void;
  onHuddleDeleted: (huddleId: string) => void;
}

const CARD_BG_MAP: Record<string, string> = {
  ember: 'bg-gradient-to-br from-[#EA580C] via-orange-600 to-amber-500',
  navy: 'bg-gradient-to-br from-slate-950 via-slate-900 to-sky-900',
  turf: 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500',
  plum: 'bg-gradient-to-br from-rose-700 via-fuchsia-800 to-slate-900',
};

function formatHuddleTime(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min}m ago`;
  return `${Math.floor(min / 60)}h ago`;
}

export function HuddleViewerModal({
  groups,
  initialGroupIndex,
  initialItemId = null,
  open,
  onClose,
  onHuddleViewed,
  onHuddleDeleted,
}: HuddleViewerModalProps) {
  const { customerUser } = useAuth();
  const { isDarkArena } = useCustomerTheme();
  const navigate = useNavigate();
  const [sessionGroups, setSessionGroups] = useState<HuddleGroup[]>([]);
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [itemIdx, setItemIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [timerStoppedByButton, setTimerStoppedByButton] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [videoBuffering, setVideoBuffering] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const [updatingVisibilityKey, setUpdatingVisibilityKey] = useState<string | null>(null);
  const [heartBursts, setHeartBursts] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [viewers, setViewers] = useState<HuddleViewer[]>([]);
  const [loadingViewers, setLoadingViewers] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isDraggingY, setIsDraggingY] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);
  const [storySlideDir, setStorySlideDir] = useState<'next' | 'prev' | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 390, height: 680 });

  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const contentCanvasRef = useRef<HTMLDivElement>(null);
  const activeProgressFillRef = useRef<HTMLDivElement | null>(null);
  const progressValueRef = useRef(0);
  const progressRafRef = useRef<number | null>(null);
  const lastFrameTsRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const heartSeqRef = useRef(0);
  const dragOffsetYRef = useRef(0);
  const dragOffsetXRef = useRef(0);
  const dragRafRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recordedViewsRef = useRef<Set<string>>(new Set());
  const onCloseRef = useRef(onClose);
  const viewersOpenRef = useRef(viewersOpen);
  const mentionsOpenRef = useRef(mentionsOpen);
  const shareOpenRef = useRef(shareOpen);
  const wasOpenRef = useRef(false);
  const pushedHistoryRef = useRef(false);
  const closedViaPopStateRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dismissTimerRef = useRef<number | null>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lock: 'none' | 'down' | 'up' | 'horizontal';
    lastDx: number;
    lastDy: number;
  } | null>(null);

  const setActiveProgressDom = (pct: number) => {
    const clamped = Math.min(100, Math.max(0, pct));
    progressValueRef.current = clamped;
    if (activeProgressFillRef.current) {
      activeProgressFillRef.current.style.transform = `scaleX(${(clamped / 100).toFixed(4)})`;
    }
  };

  const applyDragVisuals = (dy: number, immediate: boolean, dismissing = false) => {
    const backdrop = backdropRef.current;
    const card = cardRef.current;
    const safeDy = Math.max(0, dy);
    const dragProgress = Math.min(1, safeDy / 360);
    const backdropOpacity = dismissing ? 0 : Math.max(0.08, 0.95 - dragProgress * 0.87);
    const cardScale = dismissing ? 0.88 : Math.max(0.88, 1 - dragProgress * 0.12);
    const radiusPx = safeDy > 4 || dismissing ? Math.min(24, Math.round(safeDy * 0.35)) : 0;

    if (backdrop) {
      backdrop.style.transition = immediate ? 'none' : 'background-color 220ms cubic-bezier(0.22, 1, 0.36, 1)';
      backdrop.style.backgroundColor = `rgba(0, 0, 0, ${backdropOpacity.toFixed(3)})`;
    }
    if (card) {
      card.style.transition = immediate
        ? 'none'
        : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 190ms ease-out, border-radius 180ms ease-out';
      card.style.willChange = immediate || dismissing ? 'transform, opacity' : 'auto';
      card.style.transform =
        safeDy > 0 || dismissing
          ? `translate3d(0, ${safeDy.toFixed(1)}px, 0) scale(${cardScale.toFixed(4)})`
          : '';
      card.style.opacity = dismissing ? '0' : '1';
      card.style.borderRadius = radiusPx > 0 ? `${radiusPx}px` : '';
    }
  };

  const applyHorizontalDragVisuals = (dx: number, immediate: boolean) => {
    const card = cardRef.current;
    if (!card) return;
    const clampedDx = Math.max(-220, Math.min(220, dx));
    const ratio = Math.min(1, Math.abs(clampedDx) / 280);
    const rotateDeg = (clampedDx / 280) * 3.2;
    const scale = 1 - ratio * 0.04;
    card.style.transition = immediate
      ? 'none'
      : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 180ms ease-out';
    card.style.willChange = immediate ? 'transform' : 'auto';
    if (Math.abs(clampedDx) < 0.5 && !immediate) {
      card.style.transform = '';
      card.style.borderRadius = '';
    } else {
      card.style.transform = `translate3d(${clampedDx.toFixed(1)}px, 0, 0) scale(${scale.toFixed(4)}) rotate(${rotateDeg.toFixed(2)}deg)`;
      card.style.borderRadius = Math.abs(clampedDx) > 4 ? '18px' : '';
    }
  };

  onCloseRef.current = onClose;
  viewersOpenRef.current = viewersOpen;
  mentionsOpenRef.current = mentionsOpen;
  shareOpenRef.current = shareOpen;

  const anySheetOpen = viewersOpen || mentionsOpen || shareOpen;

  // Initialize session snapshot ONLY when transitioning closed -> open
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      if (dragRafRef.current !== null) {
        window.cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
      dragOffsetYRef.current = 0;
      setSessionGroups([]);
      setIsDraggingY(false);
      setIsDismissing(false);
      setShareOpen(false);
      setViewersOpen(false);
      setMentionsOpen(false);
      setTimerStoppedByButton(false);
      setMediaReady(false);
      setVideoBuffering(false);
      gestureRef.current = null;
      suppressClickRef.current = false;
      return;
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      const snapshot = groups.map((g) => ({ ...g, items: [...g.items] }));
      const safeGroupIdx = Math.max(0, Math.min(initialGroupIndex, Math.max(0, snapshot.length - 1)));
      let resolvedItemIdx = 0;
      if (initialItemId && snapshot[safeGroupIdx]) {
        const foundIdx = snapshot[safeGroupIdx].items.findIndex((it) => it.id === initialItemId);
        if (foundIdx >= 0) resolvedItemIdx = foundIdx;
      }
      dragOffsetYRef.current = 0;
      setSessionGroups(snapshot);
      setGroupIdx(safeGroupIdx);
      setItemIdx(resolvedItemIdx);
      setProgress(0);
      setPaused(false);
      setTimerStoppedByButton(false);
      setMediaReady(snapshot[safeGroupIdx]?.items?.[resolvedItemIdx]?.mediaType === 'text');
      setVideoBuffering(false);
      setViewersOpen(false);
      setMentionsOpen(false);
      setShareOpen(false);
      setIsDraggingY(false);
      setIsDismissing(false);
      gestureRef.current = null;
      suppressClickRef.current = false;
    }
  }, [open, initialGroupIndex, initialItemId, groups]);

  // Keep viewsCount / viewedByMe / entityMentions / interactiveStickers synced into stable sessionGroups
  // WITHOUT dropping items during background refetches (deletions are removed explicitly in handleDeleteCurrent).
  useEffect(() => {
    if (!open || !wasOpenRef.current || groups.length === 0) return;
    setSessionGroups((prev) => {
      if (prev.length === 0) return groups.map((g) => ({ ...g, items: [...g.items] }));
      const latestItemMap = new Map<string, (typeof groups)[number]['items'][number]>();
      for (const g of groups) {
        for (const it of g.items) {
          latestItemMap.set(it.id, it);
        }
      }
      let changed = false;
      const next = prev.map((g) => {
        const updatedItems = g.items.map((it) => {
          const latest = latestItemMap.get(it.id);
          if (!latest) return it;
          const nextViews = latest.viewsCount;
          const nextViewed = latest.viewedByMe ?? it.viewedByMe;
          const nextEntityJson = JSON.stringify(latest.entityMentions || []);
          const prevEntityJson = JSON.stringify(it.entityMentions || []);
          const nextMentionJson = JSON.stringify(latest.mentionedUsers || []);
          const prevMentionJson = JSON.stringify(it.mentionedUsers || []);
          const nextStickerLen = Array.isArray(latest.interactiveStickers) ? latest.interactiveStickers.length : 0;
          const prevStickerLen = Array.isArray(it.interactiveStickers) ? it.interactiveStickers.length : 0;
          const entityChanged = nextEntityJson !== prevEntityJson;
          const mentionsChanged = nextMentionJson !== prevMentionJson || latest.showMentionedPeople !== it.showMentionedPeople;
          const stickerChanged = nextStickerLen !== prevStickerLen;
          if (
            nextViews === it.viewsCount &&
            nextViewed === it.viewedByMe &&
            !entityChanged &&
            !mentionsChanged &&
            !stickerChanged
          ) {
            return it;
          }
          changed = true;
          return {
            ...it,
            viewsCount: nextViews,
            viewedByMe: nextViewed,
            showMentionedPeople: latest.showMentionedPeople,
            mentionedUsers: mentionsChanged ? latest.mentionedUsers : it.mentionedUsers,
            entityMentions: entityChanged ? latest.entityMentions : it.entityMentions,
            interactiveStickers: stickerChanged ? latest.interactiveStickers : it.interactiveStickers,
          };
        });
        return { ...g, items: updatedItems };
      });
      return changed ? next : prev;
    });
  }, [open, groups]);

  useEffect(() => {
    const handleVisibility = () => {
      setIsPageHidden(document.visibilityState === 'hidden');
    };
    const handleBlur = () => setIsPageHidden(true);
    const handleFocus = () => setIsPageHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
      }
      if (dragRafRef.current !== null) {
        window.cancelAnimationFrame(dragRafRef.current);
      }
      if (progressRafRef.current !== null) {
        window.cancelAnimationFrame(progressRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      delete document.documentElement.dataset.huddleViewerOpen;
      return;
    }

    document.documentElement.dataset.huddleViewerOpen = 'true';

    const onCloseHuddle = () => {
      if (shareOpenRef.current) {
        setShareOpen(false);
      } else if (mentionsOpenRef.current) {
        setMentionsOpen(false);
      } else if (viewersOpenRef.current) {
        setViewersOpen(false);
      } else {
        onCloseRef.current();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseHuddle();
      }
    };

    window.addEventListener('maidanlive:close-huddle-viewer', onCloseHuddle);
    window.addEventListener('keydown', onKeyDown);

    // On web browsers, trap back navigation with a lightweight history entry so
    // pressing browser Back closes the open Huddle instead of changing routes.
    let onPopState: (() => void) | null = null;
    let isEffectCleanedUp = false;
    let pushTimer: number | null = null;
    if (!Capacitor.isNativePlatform()) {
      closedViaPopStateRef.current = false;
      // Delay pushState by one microtask/tick so React StrictMode double-mount
      // never pushes & immediately calls history.back() causing an instant popstate close.
      pushTimer = window.setTimeout(() => {
        if (isEffectCleanedUp) return;
        pushedHistoryRef.current = true;
        window.history.pushState(
          { ...(window.history.state || {}), __maidanHuddleOverlay: true },
          ''
        );
        onPopState = () => {
          if (pushedHistoryRef.current) {
            closedViaPopStateRef.current = true;
            pushedHistoryRef.current = false;
            onCloseRef.current();
          }
        };
        window.addEventListener('popstate', onPopState);
      }, 0);
    }

    return () => {
      isEffectCleanedUp = true;
      if (pushTimer !== null) window.clearTimeout(pushTimer);
      delete document.documentElement.dataset.huddleViewerOpen;
      window.removeEventListener('maidanlive:close-huddle-viewer', onCloseHuddle);
      window.removeEventListener('keydown', onKeyDown);
      if (onPopState) {
        window.removeEventListener('popstate', onPopState);
      }
      if (
        pushedHistoryRef.current &&
        !closedViaPopStateRef.current &&
        window.history.state?.__maidanHuddleOverlay
      ) {
        pushedHistoryRef.current = false;
        window.history.back();
      } else {
        pushedHistoryRef.current = false;
      }
    };
  }, [open]);

  const activeGroups = sessionGroups.length > 0 ? sessionGroups : groups;
  const safeGroupIndex = Math.min(groupIdx, Math.max(0, activeGroups.length - 1));
  const currentGroup = activeGroups[safeGroupIndex] || null;
  const safeItemIndex = currentGroup
    ? Math.min(itemIdx, Math.max(0, currentGroup.items.length - 1))
    : 0;
  const currentItem = currentGroup?.items[safeItemIndex] || null;

  // Reset mediaReady, mediaError & per-story button pause whenever the active story item changes
  useEffect(() => {
    if (!open || !currentItem) return;
    setProgress(0);
    setActiveProgressDom(0);
    lastFrameTsRef.current = null;
    setTimerStoppedByButton(false);
    setMentionsOpen(false);
    setVideoBuffering(false);
    setMediaError(false);
    if (currentItem.mediaType === 'text' || !currentItem.mediaUrl) {
      setMediaReady(true);
    } else {
      setMediaReady(false);
    }
  }, [open, currentItem?.id, currentItem?.mediaType, currentItem?.mediaUrl]);

  useEffect(() => {
    if (!open) return;
    const el = contentCanvasRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, currentGroup?.author?.id]);

  let nextPreloadItem =
    currentGroup && safeItemIndex + 1 < currentGroup.items.length
      ? currentGroup.items[safeItemIndex + 1]
      : null;
  if (!nextPreloadItem) {
    let nextG = safeGroupIndex + 1;
    while (nextG < activeGroups.length && activeGroups[nextG]?.isOwn) {
      nextG += 1;
    }
    nextPreloadItem = activeGroups[nextG]?.items?.[0] || null;
  }

  useEffect(() => {
    if (!open || !nextPreloadItem) return;
    if (nextPreloadItem.mediaType === 'image' && nextPreloadItem.mediaUrl) {
      void prefetchImage(nextPreloadItem.mediaUrl, 1280, 0);
    } else if (nextPreloadItem.mediaType === 'video' && nextPreloadItem.thumbnailUrl) {
      void prefetchImage(nextPreloadItem.thumbnailUrl, 960, 0);
    }
  }, [open, nextPreloadItem?.id, nextPreloadItem?.mediaType, nextPreloadItem?.mediaUrl, nextPreloadItem?.thumbnailUrl]);

  // Record view for peer stories AND mark own stories seen locally for ring transition
  useEffect(() => {
    if (!open || !currentItem) return;
    if (customerUser && currentGroup?.isOwn) {
      markOwnHuddleSeenLocally(customerUser.id, currentItem.id);
      return;
    }
    if (customerUser && !currentGroup?.isOwn && !recordedViewsRef.current.has(currentItem.id)) {
      recordedViewsRef.current.add(currentItem.id);
      communityService
        .viewHuddle(currentItem.id)
        .then((res) => onHuddleViewed(currentItem.id, res.viewsCount))
        .catch(() => {});
    }
  }, [open, currentItem?.id, currentGroup?.isOwn, customerUser?.id]);

  function goNext(manual = false) {
    if (manual) hapticLight();
    if (!currentGroup) {
      onClose();
      return;
    }
    if (safeItemIndex + 1 < currentGroup.items.length) {
      setItemIdx(safeItemIndex + 1);
      setProgress(0);
      setViewersOpen(false);
      setMentionsOpen(false);
      setShareOpen(false);
      return;
    }
    // Find the next non-own group; auto-close when all stories end (never reopen self huddle at the end)
    let nextIdx = safeGroupIndex + 1;
    while (nextIdx < activeGroups.length && activeGroups[nextIdx]?.isOwn) {
      nextIdx += 1;
    }
    if (nextIdx < activeGroups.length) {
      setStorySlideDir('next');
      setGroupIdx(nextIdx);
      setItemIdx(0);
      setProgress(0);
      setViewersOpen(false);
      setMentionsOpen(false);
      setShareOpen(false);
    } else {
      onClose();
    }
  }

  function goPrev() {
    hapticLight();
    if (safeItemIndex > 0) {
      setItemIdx(safeItemIndex - 1);
      setProgress(0);
      setViewersOpen(false);
      setMentionsOpen(false);
      setShareOpen(false);
    } else if (safeGroupIndex > 0) {
      const prevGroup = activeGroups[safeGroupIndex - 1];
      setStorySlideDir('prev');
      setGroupIdx(safeGroupIndex - 1);
      setItemIdx(Math.max(0, prevGroup.items.length - 1));
      setProgress(0);
      setViewersOpen(false);
      setMentionsOpen(false);
      setShareOpen(false);
    }
  }

  const isTimerStopped =
    paused ||
    timerStoppedByButton ||
    anySheetOpen ||
    isDraggingY ||
    isDismissing ||
    isPageHidden ||
    mediaError;

  // Silky 60/120fps GPU-composited progress bar via requestAnimationFrame (zero React re-renders per frame)
  useEffect(() => {
    if (!open || !currentItem || isTimerStopped || !mediaReady) {
      lastFrameTsRef.current = null;
      if (progressRafRef.current !== null) {
        window.cancelAnimationFrame(progressRafRef.current);
        progressRafRef.current = null;
      }
      return;
    }

    const totalMs = 5500;
    const isVideo = currentItem.mediaType === 'video';

    const tick = (ts: number) => {
      if (isVideo) {
        const v = videoRef.current;
        if (v && Number.isFinite(v.duration) && v.duration > 0) {
          const pct = Math.min(100, (v.currentTime / v.duration) * 100);
          setActiveProgressDom(pct);
        }
        progressRafRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (lastFrameTsRef.current === null) {
        lastFrameTsRef.current = ts;
      }
      const dt = Math.min(120, Math.max(0, ts - lastFrameTsRef.current));
      lastFrameTsRef.current = ts;
      const nextPct = Math.min(100, progressValueRef.current + (dt / totalMs) * 100);
      setActiveProgressDom(nextPct);
      if (nextPct >= 100) {
        progressRafRef.current = null;
        lastFrameTsRef.current = null;
        goNext(false);
        return;
      }
      progressRafRef.current = window.requestAnimationFrame(tick);
    };

    progressRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      lastFrameTsRef.current = null;
      if (progressRafRef.current !== null) {
        window.cancelAnimationFrame(progressRafRef.current);
        progressRafRef.current = null;
      }
    };
  }, [
    open,
    currentItem?.id,
    currentItem?.mediaType,
    isTimerStopped,
    mediaReady,
    safeGroupIndex,
    safeItemIndex,
  ]);

  // Pause/resume video cleanly; if unmuted autoplay is blocked, fall back to muted play
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !currentItem || currentItem.mediaType !== 'video') return;
    v.muted = videoMuted;
    if (isTimerStopped) {
      v.pause();
    } else {
      const playPromise = v.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          if (err?.name === 'NotAllowedError' && !v.muted) {
            v.muted = true;
            setVideoMuted(true);
            v.play().catch(() => {});
          }
        });
      }
    }
  }, [isTimerStopped, videoMuted, currentItem?.id, currentItem?.mediaType]);

  if (!open || !currentGroup || !currentItem) return null;

  function triggerSlideDownDismiss() {
    if (isDismissing) return;
    setIsDraggingY(false);
    setIsDismissing(true);
    const targetY = typeof window !== 'undefined' ? window.innerHeight + 40 : 860;
    dragOffsetYRef.current = targetY;
    applyDragVisuals(targetY, false, true);
    dismissTimerRef.current = window.setTimeout(() => {
      dismissTimerRef.current = null;
      onCloseRef.current();
    }, 190);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (anySheetOpen || isDismissing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const targetEl = e.target as HTMLElement | null;
    const interactiveEl = targetEl?.closest('button, a, input, textarea');
    if (interactiveEl && !interactiveEl.hasAttribute('data-story-nav')) {
      return;
    }

    setPaused(true);
    suppressClickRef.current = false;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lock: 'none',
      lastDx: 0,
      lastDy: 0,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId || anySheetOpen || isDismissing) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    g.lastDx = dx;
    g.lastDy = dy;

    if (g.lock === 'none') {
      if (dy > 6 && dy > Math.abs(dx) * 1.1) {
        g.lock = 'down';
        setIsDraggingY(true);
        suppressClickRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer cannot be captured
        }
      } else if (dy < -10 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        g.lock = 'up';
        suppressClickRef.current = true;
      } else if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        g.lock = 'horizontal';
        suppressClickRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer cannot be captured
        }
      }
    }

    if (g.lock === 'down') {
      dragOffsetYRef.current = Math.max(0, dy);
      if (dragRafRef.current === null) {
        dragRafRef.current = window.requestAnimationFrame(() => {
          dragRafRef.current = null;
          applyDragVisuals(dragOffsetYRef.current, true, false);
        });
      }
    } else if (g.lock === 'horizontal') {
      dragOffsetXRef.current = dx;
      if (dragRafRef.current === null) {
        dragRafRef.current = window.requestAnimationFrame(() => {
          dragRafRef.current = null;
          applyHorizontalDragVisuals(dragOffsetXRef.current, true);
        });
      }
    }
  }

  function spawnHeartBurst(clientX: number, clientY: number) {
    const canvas = contentCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(24, Math.min(rect.width - 24, clientX - rect.left));
    const y = Math.max(24, Math.min(rect.height - 24, clientY - rect.top));
    heartSeqRef.current += 1;
    const id = heartSeqRef.current;
    hapticLight();
    setHeartBursts((prev) => [...prev.slice(-4), { id, x, y }]);
    window.setTimeout(() => {
      setHeartBursts((prev) => prev.filter((b) => b.id !== id));
    }, 760);
  }

  function finishPointerGesture(e: React.PointerEvent<HTMLDivElement>, cancelled = false) {
    setPaused(false);
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;

    if (dragRafRef.current !== null) {
      window.cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
    }

    const elapsedMs = performance.now() - g.startTime;

    // Detect double-tap heart burst at exact tap coordinates
    if (!cancelled && g.lock === 'none' && elapsedMs < 210) {
      const now = performance.now();
      const prevTap = lastTapRef.current;
      if (
        prevTap &&
        now - prevTap.time < 280 &&
        Math.hypot(e.clientX - prevTap.x, e.clientY - prevTap.y) < 42
      ) {
        lastTapRef.current = null;
        spawnHeartBurst(e.clientX, e.clientY);
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);
        return;
      }
      lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
    }

    if (g.lock === 'none' && elapsedMs >= 210) {
      // Long-press hold released: resume story without triggering prev/next tap navigation
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
      return;
    }

    if (g.lock === 'up' && !cancelled) {
      if (g.lastDy < -44) {
        hapticLight();
        if (hasAnyMentionsForSheet) {
          openMentionsSheet();
        } else if (currentGroup?.isOwn) {
          void openViewersDrawer();
        }
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 90);
      return;
    }

    if (g.lock === 'down') {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      const elapsed = Math.max(1, elapsedMs);
      const velocity = g.lastDy / elapsed;
      if (!cancelled && (g.lastDy >= 90 || (g.lastDy >= 35 && velocity >= 0.4))) {
        triggerSlideDownDismiss();
      } else {
        setIsDraggingY(false);
        dragOffsetYRef.current = 0;
        applyDragVisuals(0, false, false);
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
      return;
    }

    if (g.lock === 'horizontal') {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      dragOffsetXRef.current = 0;
      applyHorizontalDragVisuals(0, false);

      if (!cancelled) {
        if (g.lastDx < -58) {
          hapticLight();
          let nextIdx = safeGroupIndex + 1;
          while (nextIdx < activeGroups.length && activeGroups[nextIdx]?.isOwn) {
            nextIdx += 1;
          }
          if (nextIdx < activeGroups.length) {
            setStorySlideDir('next');
            setGroupIdx(nextIdx);
            setItemIdx(0);
            setProgress(0);
            setActiveProgressDom(0);
          } else {
            goNext(false);
          }
        } else if (g.lastDx > 58) {
          if (safeGroupIndex > 0) {
            hapticLight();
            setStorySlideDir('prev');
            setGroupIdx(safeGroupIndex - 1);
            setItemIdx(0);
            setProgress(0);
            setActiveProgressDom(0);
          } else {
            goPrev();
          }
        }
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
  }

  async function openViewersDrawer() {
    if (!currentItem) return;
    setTimerStoppedByButton(true);
    setShareOpen(false);
    setMentionsOpen(false);
    setViewersOpen(true);
    setLoadingViewers(true);
    try {
      const list = await communityService.getHuddleViewers(currentItem.id);
      setViewers(list);
    } catch {
      setViewers([]);
    } finally {
      setLoadingViewers(false);
    }
  }

  function openMentionsSheet() {
    if (!currentItem) return;
    setTimerStoppedByButton(true);
    setShareOpen(false);
    setViewersOpen(false);
    setMentionsOpen(true);
  }

  function openShareSheet() {
    setTimerStoppedByButton(true);
    setViewersOpen(false);
    setMentionsOpen(false);
    setShareOpen(true);
  }

  function navigateFromViewer(path: string) {
    setTimerStoppedByButton(true);
    // Avoid history.back() in the overlay cleanup racing against React Router navigation
    closedViaPopStateRef.current = true;
    pushedHistoryRef.current = false;
    onClose();
    navigate(path);
  }

  async function handleDeleteCurrent() {
    if (!currentItem || deleting) return;
    const deletedId = currentItem.id;
    setTimerStoppedByButton(true);
    setDeleting(true);
    try {
      await communityService.deleteHuddle(deletedId);
      setSessionGroups((prev) =>
        prev
          .map((g) => ({
            ...g,
            items: g.items.filter((it) => it.id !== deletedId),
          }))
          .filter((g) => g.items.length > 0)
      );
      onHuddleDeleted(deletedId);
      if (currentGroup.items.length <= 1 && activeGroups.length <= 1) {
        onClose();
      } else {
        setItemIdx(0);
        setProgress(0);
      }
    } finally {
      setDeleting(false);
    }
  }

  const profileHref = currentGroup.author.username
    ? `/u/${encodeURIComponent(currentGroup.author.username)}`
    : `/users/${currentGroup.author.id}`;

  const showLoadingMediaSpinner =
    currentItem.mediaType !== 'text' &&
    !mediaError &&
    (!mediaReady || (currentItem.mediaType === 'video' && videoBuffering && !isTimerStopped));

  const rawMentionedUsers = Array.isArray(currentItem.mentionedUsers) ? currentItem.mentionedUsers : [];
  const rawEntityMentions = Array.isArray(currentItem.entityMentions)
    ? currentItem.entityMentions.filter((em) => em && em.entityId && em.name)
    : [];

  const visibleMentionedUsers = Boolean(currentGroup.isOwn)
    ? rawMentionedUsers
    : rawMentionedUsers.filter(
        (m) => currentItem.showMentionedPeople !== false && m.isVisible !== false
      );
  const visibleEntityMentions = Boolean(currentGroup.isOwn)
    ? rawEntityMentions
    : rawEntityMentions.filter((em) => em.isVisible !== false);
  const hasAnyVisibleMentions =
    visibleMentionedUsers.length > 0 || visibleEntityMentions.length > 0;
  const hasAnyMentionsForSheet = hasAnyVisibleMentions;

  async function handleUpdateMentionsVisibility(
    payload: {
      action?: 'hide_all' | 'show_all';
      targetKind?: 'user' | 'player' | 'entity';
      targetId?: string;
      entityType?: 'team' | 'academy' | 'tournament';
      isVisible?: boolean;
    },
    busyKey: string
  ) {
    if (!currentItem || !currentGroup?.isOwn || updatingVisibilityKey) return;
    setUpdatingVisibilityKey(busyKey);
    try {
      const updated = await communityService.updateHuddleMentionsVisibility(currentItem.id, payload);
      setSessionGroups((prev) =>
        prev.map((g) => ({
          ...g,
          items: g.items.map((it) =>
            it.id === currentItem.id
              ? {
                  ...it,
                  showMentionedPeople: updated.showMentionedPeople,
                  mentionedUsers: updated.mentionedUsers,
                  entityMentions: updated.entityMentions,
                }
              : it
          ),
        }))
      );
    } catch {
      // keep previous state on error
    } finally {
      setUpdatingVisibilityKey(null);
    }
  }

  const reshareCreator = currentItem.sharedFromHuddle || null;
  const reshareCreatorHref = reshareCreator
    ? reshareCreator.creatorUsername
      ? `/u/${encodeURIComponent(reshareCreator.creatorUsername)}`
      : reshareCreator.creatorUserId
        ? `/users/${encodeURIComponent(reshareCreator.creatorUserId)}`
        : null
    : null;
  const reshareCreatorLabel = reshareCreator
    ? reshareCreator.creatorUsername
      ? `@${reshareCreator.creatorUsername}`
      : reshareCreator.creatorName
    : '';
  const hasReshareCardLayout = Boolean(reshareCreator && currentItem.reshareTransform);
  const reshareLayout =
    hasReshareCardLayout && currentItem.reshareTransform
      ? computeReshareLayerLayout({
          stageWidth: canvasSize.width,
          stageHeight: canvasSize.height,
          mediaWidth: currentItem.mediaWidth,
          mediaHeight: currentItem.mediaHeight,
          aspectRatio: currentItem.aspectRatio,
          transform: currentItem.reshareTransform,
          safeTop: 74,
          safeBottom: 92,
          safeSide: 14,
          badgeInset: 10,
        })
      : null;

  return createPortal(
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label="Huddle story viewer"
      data-no-pull-refresh="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      style={{
        touchAction: anySheetOpen ? 'auto' : 'none',
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
        transition: 'background-color 200ms ease-out',
      }}
      className="fixed inset-0 z-[95] flex items-center justify-center sm:p-4 overflow-hidden overscroll-none"
    >
      <div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointerGesture(e, false)}
        onPointerCancel={(e) => finishPointerGesture(e, true)}
        onPointerLeave={(e) => {
          if (gestureRef.current && gestureRef.current.lock === 'none') {
            finishPointerGesture(e, true);
          }
        }}
        onContextMenu={(e) => {
          if (!anySheetOpen) e.preventDefault();
        }}
        onClickCapture={(e) => {
          if (suppressClickRef.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClickRef.current = false;
            return;
          }
          const targetEl = e.target as HTMLElement | null;
          const clickedButton = targetEl?.closest('button, a');
          if (
            clickedButton &&
            !clickedButton.hasAttribute('data-story-nav') &&
            !clickedButton.hasAttribute('data-story-close') &&
            !clickedButton.hasAttribute('data-story-resume')
          ) {
            setTimerStoppedByButton(true);
          }
        }}
        style={{
          touchAction: anySheetOpen ? 'auto' : 'none',
          transformOrigin: 'center top',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
        className={`relative w-full h-full sm:max-w-md sm:max-h-[860px] overflow-hidden bg-slate-950 flex flex-col select-none sm:rounded-2xl ${
          storySlideDir === 'next'
            ? 'ml-story-slide-next'
            : storySlideDir === 'prev'
              ? 'ml-story-slide-prev'
              : ''
        }`}
      >
        {/* Top segmented progress bars */}
        <div className="absolute top-0 left-0 right-0 z-20 p-3 bg-gradient-to-b from-black/75 to-transparent space-y-2.5 safe-pt">
          <div className="flex items-center gap-1">
            {currentGroup.items.map((it, idx) => (
              <div key={it.id} className="flex-1 h-[3px] rounded-full bg-white/30 overflow-hidden">
                <div
                  ref={idx === safeItemIndex ? activeProgressFillRef : undefined}
                  className="h-full w-full bg-white will-change-transform"
                  style={{
                    transformOrigin: 'left center',
                    transform:
                      idx < safeItemIndex
                        ? 'scaleX(1)'
                        : idx === safeItemIndex
                          ? `scaleX(${(Math.min(100, Math.max(0, progressValueRef.current || progress)) / 100).toFixed(4)})`
                          : 'scaleX(0)',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Link
              to={profileHref}
              draggable={false}
              onClick={(e) => {
                e.stopPropagation();
                setTimerStoppedByButton(true);
                onClose();
              }}
              className="flex items-center gap-2.5 min-w-0"
            >
              <AppImage
                src={currentGroup.author.avatarUrl}
                name={currentGroup.author.name}
                alt={currentGroup.author.name}
                variant="avatar"
                maxWidth={128}
                showSkeleton={false}
                draggable={false}
                className="w-9 h-9 rounded-full border border-white/25 shrink-0 font-bold text-sm"
                fallbackClassName="bg-slate-800 text-white"
              />
              <div className="min-w-0 text-white">
                <p className="text-xs font-bold truncate">
                  {currentGroup.author.username
                    ? `@${currentGroup.author.username}`
                    : currentGroup.author.name}
                </p>
                <p className="text-[11px] text-white/70">
                  {formatHuddleTime(currentItem.createdAt)}
                  {currentItem.sportType ? ` · ${currentItem.sportType}` : ''}
                  {timerStoppedByButton || paused ? ' · Paused' : ''}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-1.5 shrink-0">
              {currentItem.mediaType === 'video' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setTimerStoppedByButton(true);
                    setVideoMuted((m) => !m);
                  }}
                  aria-label={videoMuted ? 'Unmute story video' : 'Mute story video'}
                  className="min-h-[36px] min-w-[36px] rounded-full bg-black/50 text-white hover:bg-white/20 flex items-center justify-center"
                >
                  {videoMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                data-story-resume={timerStoppedByButton ? 'true' : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  setTimerStoppedByButton((prev) => !prev);
                }}
                aria-label={timerStoppedByButton ? 'Resume story timer' : 'Pause story timer'}
                className="min-h-[36px] min-w-[36px] rounded-full bg-black/50 text-white hover:bg-white/20 flex items-center justify-center"
              >
                {timerStoppedByButton ? (
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>
              {currentGroup.isOwn && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteCurrent();
                  }}
                  aria-label="Delete Huddle"
                  className="min-h-[36px] min-w-[36px] rounded-full bg-black/50 text-white hover:bg-red-600 flex items-center justify-center"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                data-story-close="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="Close Huddle viewer"
                className="min-h-[36px] min-w-[36px] rounded-full bg-black/50 text-white hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Content canvas */}
        <div
          ref={contentCanvasRef}
          className="relative flex-1 flex items-center justify-center overflow-hidden bg-black"
        >
          {reshareLayout && reshareCreator ? (
            <>
              {/* Blurred ambient backdrop for reshared Huddles */}
              {currentItem.mediaType === 'text' ? (
                <div
                  className={`absolute inset-0 scale-110 blur-2xl opacity-65 ${
                    CARD_BG_MAP[currentItem.textCard?.bgStyle || 'ember'] || CARD_BG_MAP.ember
                  }`}
                />
              ) : (currentItem.thumbnailUrl || currentItem.mediaUrl) ? (
                <img
                  src={resolveApiMediaUrl(
                    currentItem.mediaType === 'video'
                      ? currentItem.thumbnailUrl || ''
                      : currentItem.mediaUrl
                  )}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-50 pointer-events-none"
                />
              ) : null}
              <div className="absolute inset-0 bg-black/30 pointer-events-none" />

              {/* Layer 1: Resized & positioned rounded media preview card */}
              <div
                style={{
                  left: `${reshareLayout.rect.left}px`,
                  top: `${reshareLayout.rect.top}px`,
                  width: `${reshareLayout.rect.width}px`,
                  height: `${reshareLayout.rect.height}px`,
                }}
                className="absolute rounded-[22px] overflow-hidden shadow-[0_18px_48px_rgba(0,0,0,0.55)] ring-1 ring-white/20 bg-black z-[5]"
              >
                {currentItem.mediaType === 'text' ? (
                  <div
                    className={`w-full h-full flex items-center justify-center p-6 text-center text-white ${
                      CARD_BG_MAP[currentItem.textCard?.bgStyle || 'ember'] || CARD_BG_MAP.ember
                    }`}
                  >
                    <p className="font-display text-2xl font-bold leading-snug break-words">
                      {currentItem.textCard?.text || currentItem.caption}
                    </p>
                  </div>
                ) : currentItem.mediaType === 'video' ? (
                  (() => {
                    const huddlePoster = resolveVideoPosterUrl(
                      currentItem.mediaUrl,
                      currentItem.thumbnailUrl
                    );
                    return (
                      <video
                        key={currentItem.id}
                        ref={videoRef}
                        src={resolveApiMediaUrl(currentItem.mediaUrl)}
                        poster={huddlePoster || undefined}
                        preload="auto"
                        muted={videoMuted}
                        playsInline
                        onLoadedData={() => {
                          setMediaReady(true);
                          setVideoBuffering(false);
                        }}
                        onCanPlay={() => {
                          setMediaReady(true);
                          setVideoBuffering(false);
                        }}
                        onPlaying={() => {
                          setMediaReady(true);
                          setVideoBuffering(false);
                        }}
                        onWaiting={() => setVideoBuffering(true)}
                        onError={() => {
                          setVideoBuffering(false);
                          setMediaError(true);
                        }}
                        onTimeUpdate={(e) => {
                          const v = e.currentTarget;
                          if (mediaReady && !isTimerStopped && v.duration > 0) {
                            setActiveProgressDom((v.currentTime / v.duration) * 100);
                          }
                        }}
                        onEnded={() => {
                          if (!isTimerStopped) goNext(false);
                        }}
                        className="w-full h-full object-cover bg-black"
                      />
                    );
                  })()
                ) : (
                  <AppImage
                    key={currentItem.id}
                    src={currentItem.mediaUrl}
                    alt={currentItem.caption || 'Reshared Huddle'}
                    variant="post"
                    maxWidth={1280}
                    loading="eager"
                    fetchPriority="high"
                    showRetryButton
                    showSkeleton={false}
                    draggable={false}
                    onLoadSuccess={() => {
                      setMediaReady(true);
                      setMediaError(false);
                    }}
                    onLoadError={() => {
                      setMediaReady(false);
                      setMediaError(true);
                    }}
                    className="w-full h-full bg-black"
                    imgClassName="w-full h-full object-cover bg-black"
                    fallbackClassName="bg-black text-white/70"
                  />
                )}
              </div>

              {/* Layer 2: Permanent coordinated attribution badge at top-left (clickable to creator profile) */}
              {reshareCreatorLabel &&
                (reshareCreatorHref ? (
                  <Link
                    to={reshareCreatorHref}
                    onClick={(e) => {
                      e.stopPropagation();
                      setTimerStoppedByButton(true);
                      onClose();
                    }}
                    style={{
                      top: `${reshareLayout.attribution.top}px`,
                      left: `${reshareLayout.attribution.left}px`,
                    }}
                    className="absolute z-[22] inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 hover:bg-black/85 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold shadow-[0_4px_14px_rgba(0,0,0,0.4)] max-w-[65%] truncate transition"
                  >
                    <AtSign className="w-3 h-3 text-[#FF6B00] shrink-0" />
                    <span className="truncate">{reshareCreatorLabel}</span>
                  </Link>
                ) : (
                  <span
                    style={{
                      top: `${reshareLayout.attribution.top}px`,
                      left: `${reshareLayout.attribution.left}px`,
                    }}
                    className="absolute z-[22] inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold shadow-[0_4px_14px_rgba(0,0,0,0.4)] max-w-[65%] truncate pointer-events-none"
                  >
                    <AtSign className="w-3 h-3 text-[#FF6B00] shrink-0" />
                    <span className="truncate">{reshareCreatorLabel}</span>
                  </span>
                ))}
            </>
          ) : currentItem.mediaType === 'text' ? (
            <div
              className={`w-full h-full flex items-center justify-center p-8 text-center text-white ${
                CARD_BG_MAP[currentItem.textCard?.bgStyle || 'ember'] || CARD_BG_MAP.ember
              }`}
            >
              <p className="font-display text-2xl font-bold leading-snug break-words">
                {currentItem.textCard?.text || currentItem.caption}
              </p>
            </div>
          ) : currentItem.mediaType === 'video' ? (
            (() => {
              const huddlePoster = resolveVideoPosterUrl(
                currentItem.mediaUrl,
                currentItem.thumbnailUrl
              );
              return (
                <video
                  key={currentItem.id}
                  ref={videoRef}
                  src={resolveApiMediaUrl(currentItem.mediaUrl)}
                  poster={huddlePoster || undefined}
                  preload="auto"
                  muted={videoMuted}
                  playsInline
                  onLoadedData={() => {
                    setMediaReady(true);
                    setVideoBuffering(false);
                  }}
                  onCanPlay={() => {
                    setMediaReady(true);
                    setVideoBuffering(false);
                  }}
                  onPlaying={() => {
                    setMediaReady(true);
                    setVideoBuffering(false);
                  }}
                  onWaiting={() => setVideoBuffering(true)}
                  onError={() => {
                    setVideoBuffering(false);
                    setMediaError(true);
                  }}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    if (mediaReady && !isTimerStopped && v.duration > 0) {
                      setActiveProgressDom((v.currentTime / v.duration) * 100);
                    }
                  }}
                  onEnded={() => {
                    if (!isTimerStopped) goNext(false);
                  }}
                  className="w-full h-full object-contain bg-black"
                />
              );
            })()
          ) : (
            <AppImage
              key={currentItem.id}
              src={currentItem.mediaUrl}
              alt={currentItem.caption || 'Huddle update'}
              variant="post"
              maxWidth={1280}
              loading="eager"
              fetchPriority="high"
              showRetryButton
              showSkeleton={false}
              draggable={false}
              onLoadSuccess={() => {
                setMediaError(false);
                setMediaReady(true);
              }}
              onLoadError={() => {
                setMediaReady(false);
                setMediaError(true);
              }}
              className="w-full h-full bg-black"
              imgClassName="w-full h-full object-contain bg-black"
              fallbackClassName="bg-black text-white/70"
            />
          )}

          {showLoadingMediaSpinner && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-xs flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              </div>
            </div>
          )}

          {mediaError && currentItem.mediaType === 'video' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/80 px-6 text-center text-white">
              <p className="text-sm font-semibold">Unable to load video</p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMediaError(false);
                  setMediaReady(false);
                  setVideoBuffering(true);
                  videoRef.current?.load();
                  videoRef.current?.play().catch(() => {});
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {heartBursts.map((burst) => (
            <span
              key={burst.id}
              aria-hidden="true"
              style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
            >
              <img
                src="/assets/aistudio/Glowing_Neon_Heart_Ripples_75bd8f71.png"
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                className="w-[62px] h-[62px] object-contain select-none pointer-events-none ml-heart-burst drop-shadow-[0_4px_14px_rgba(255,45,85,0.45)]"
              />
            </span>
          ))}

          {nextPreloadItem?.mediaType === 'video' && nextPreloadItem.mediaUrl && (
            <video
              key={nextPreloadItem.id}
              src={resolveApiMediaUrl(nextPreloadItem.mediaUrl)}
              preload="auto"
              muted
              playsInline
              className="hidden"
              aria-hidden="true"
            />
          )}

          {/* Tap Navigation Hotspots */}
          <button
            type="button"
            data-story-nav="prev"
            aria-label="Previous Huddle"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="absolute inset-y-16 left-0 w-1/3 z-10 flex items-center justify-start pl-2 opacity-0 hover:opacity-100 transition"
          >
            <span className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center">
              <ChevronLeft className="w-5 h-5" />
            </span>
          </button>
          <button
            type="button"
            data-story-nav="next"
            aria-label="Next Huddle"
            onClick={(e) => {
              e.stopPropagation();
              goNext(true);
            }}
            className="absolute inset-y-16 right-0 w-1/3 z-10 flex items-center justify-end pr-2 opacity-0 hover:opacity-100 transition"
          >
            <span className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center">
              <ChevronRight className="w-5 h-5" />
            </span>
          </button>

          {/* Interactive Sports Ecosystem Overlays (entity mentions, live scores, stats, polls, predictions, Q&A, CTAs) */}
          <HuddleInteractiveOverlays
            key={currentItem.id}
            huddle={currentItem}
            isLoggedIn={Boolean(customerUser)}
            onNavigate={navigateFromViewer}
            onPauseChange={(p) => setPaused(p)}
          />
        </div>

        {/* Top-left clickable mentioner/original creator attribution for baked reshared Huddles */}
        {currentItem.sharedFromHuddle && !hasReshareCardLayout && reshareCreatorLabel && (
          reshareCreatorHref ? (
            <Link
              to={reshareCreatorHref}
              onClick={(e) => {
                e.stopPropagation();
                setTimerStoppedByButton(true);
                onClose();
              }}
              className="absolute top-[74px] left-3 z-[22] inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 hover:bg-black/85 border border-white/25 text-[11px] font-bold text-white backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.4)] max-w-[68%] truncate transition"
            >
              <AtSign className="w-3 h-3 text-[#FF6B00] shrink-0" />
              <span className="truncate">{reshareCreatorLabel}</span>
            </Link>
          ) : (
            <span className="absolute top-[74px] left-3 z-[22] inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 border border-white/25 text-[11px] font-bold text-white backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.4)] max-w-[68%] truncate pointer-events-none">
              <AtSign className="w-3 h-3 text-[#FF6B00] shrink-0" />
              <span className="truncate">{reshareCreatorLabel}</span>
            </span>
          )
        )}

        {/* Floating @ button over story media (teams/academies/tournaments always visible; people gated by privacy toggle) */}
        {hasAnyVisibleMentions && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openMentionsSheet();
            }}
            aria-label="View mentions"
            className="absolute bottom-[74px] right-4 z-[25] w-11 h-11 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] active:scale-95 text-white border-2 border-white/90 shadow-[0_6px_22px_rgba(255,107,0,0.48)] flex items-center justify-center transition cursor-pointer"
          >
            <AtSign className="w-5 h-5 stroke-[2.6]" />
          </button>
        )}

        {/* Bottom Caption, Shared Creator Attribution, Viewer Count & Share Button */}
        <div className="absolute bottom-0 left-0 right-0 z-20 p-4 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white space-y-2.5">
          {currentItem.sharedFromReel && (
            <div className="flex items-center flex-wrap gap-2">
              <Link
                to={
                  currentItem.sharedFromReel.creatorUsername
                    ? `/u/${encodeURIComponent(currentItem.sharedFromReel.creatorUsername)}`
                    : `/users/${encodeURIComponent(currentItem.sharedFromReel.creatorUserId)}`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  setTimerStoppedByButton(true);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 hover:bg-black/75 border border-white/25 text-xs text-white backdrop-blur-xs"
              >
                <Film className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span className="font-mono font-bold">
                  {currentItem.sharedFromReel.creatorUsername
                    ? `@${currentItem.sharedFromReel.creatorUsername}`
                    : currentItem.sharedFromReel.creatorName}
                </span>
              </Link>
              <Link
                to={`/skills/${encodeURIComponent(currentItem.sharedFromReel.reelId)}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setTimerStoppedByButton(true);
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white"
              >
                <span>Watch Skill</span>
              </Link>
            </div>
          )}
          {currentItem.caption && currentItem.mediaType !== 'text' && (
            <p className="text-sm text-white/95 leading-snug">{currentItem.caption}</p>
          )}
          <div className="flex items-center justify-between gap-3">
            <div>
              {currentGroup.isOwn && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openViewersDrawer();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold text-white"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{currentItem.viewsCount} {currentItem.viewsCount === 1 ? 'view' : 'views'}</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openShareSheet();
              }}
              aria-label="Share Huddle"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xs text-xs font-bold text-white border border-white/20"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Owner Viewer List Drawer */}
        {viewersOpen && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setViewersOpen(false);
            }}
            className="absolute inset-0 z-30 bg-black/60 flex items-end"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white text-slate-900 rounded-t-2xl max-h-[60%] flex flex-col"
            >
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <span className="font-display font-bold text-sm flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#EA580C]" />
                  <span>Huddle Viewers ({viewers.length})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setViewersOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {loadingViewers ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
                  </div>
                ) : viewers.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No viewers yet.</p>
                ) : (
                  viewers.map((v) => (
                    <Link
                      key={v.id}
                      to={v.username ? `/u/${encodeURIComponent(v.username)}` : `/users/${v.id}`}
                      onClick={onClose}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AppImage
                          src={v.avatarUrl}
                          name={v.name}
                          alt={v.name}
                          variant="avatar"
                          maxWidth={96}
                          showSkeleton={false}
                          className="w-8 h-8 rounded-full shrink-0 text-xs font-bold"
                          fallbackClassName="bg-slate-900 text-white"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{v.name}</p>
                          {v.username && (
                            <p className="text-[11px] font-mono text-slate-500 truncate">@{v.username}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatHuddleTime(v.viewedAt)}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mentions Bottom Sheet (Teams/Academies/Tournaments always visible; People gated by showMentionedPeople) */}
        {mentionsOpen && hasAnyVisibleMentions && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setMentionsOpen(false);
            }}
            className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] flex items-end"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full rounded-t-3xl max-h-[62%] flex flex-col border-t shadow-2xl pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] ${
                isDarkArena
                  ? 'bg-[#0F1623] text-white border-white/10'
                  : 'bg-white text-slate-900 border-slate-200'
              }`}
            >
              <div className="flex justify-center pt-2.5 pb-1 shrink-0">
                <span
                  className={`w-10 h-1 rounded-full ${
                    isDarkArena ? 'bg-slate-600' : 'bg-slate-300'
                  }`}
                />
              </div>
              <div
                className={`px-5 pt-2 pb-3 flex items-center justify-between gap-2 shrink-0 border-b ${
                  isDarkArena ? 'border-white/[0.08]' : 'border-slate-100'
                }`}
              >
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-extrabold tracking-tight">
                    {visibleEntityMentions.length > 0 ? 'Mentions' : 'Mentioned People'}
                  </h3>
                  {currentGroup.isOwn && (
                    <p
                      className={`text-[11px] font-medium ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      Toggle each mention individually or hide/show all
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {currentGroup.isOwn && (
                    <>
                      <button
                        type="button"
                        disabled={Boolean(updatingVisibilityKey)}
                        onClick={() => void handleUpdateMentionsVisibility({ action: 'hide_all' }, 'hide_all')}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer disabled:opacity-50 ${
                          isDarkArena
                            ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        Hide All
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(updatingVisibilityKey)}
                        onClick={() => void handleUpdateMentionsVisibility({ action: 'show_all' }, 'show_all')}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#FF6B00] text-white hover:bg-[#EA580C] transition cursor-pointer disabled:opacity-50"
                      >
                        Show All
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setMentionsOpen(false)}
                    aria-label="Close Mentions"
                    className={`p-1.5 rounded-full transition cursor-pointer ${
                      isDarkArena
                        ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-2 space-y-2">
                {visibleEntityMentions.length > 0 && (
                  <div className="space-y-1">
                    {visibleMentionedUsers.length > 0 && (
                      <p
                        className={`px-2.5 pt-1 text-[10px] font-black uppercase tracking-wider ${
                          isDarkArena ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        Teams, Academies &amp; Tournaments
                      </p>
                    )}
                    {visibleEntityMentions.map((em, idx) => {
                      const isVis = em.isVisible !== false;
                      const busyKey = `entity:${em.entityType}:${em.entityId}`;
                      const targetHref =
                        em.entityType === 'team'
                          ? `/teams/${encodeURIComponent(em.entityId)}`
                          : em.entityType === 'academy'
                            ? `/academies/${encodeURIComponent(em.entityId)}`
                            : `/tournaments/${encodeURIComponent(em.entityId)}`;
                      const Icon =
                        em.entityType === 'team'
                          ? Shield
                          : em.entityType === 'academy'
                            ? GraduationCap
                            : Trophy;
                      const typeLabel =
                        em.entityType === 'team'
                          ? 'Team'
                          : em.entityType === 'academy'
                            ? 'Academy'
                            : 'Tournament';
                      return (
                        <div
                          key={`${em.entityType}:${em.entityId}:${idx}`}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl transition ${
                            !isVis ? 'opacity-60' : ''
                          } ${isDarkArena ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-50'}`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigateFromViewer(targetHref);
                            }}
                            className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer"
                          >
                            <AppImage
                              src={em.logoUrl}
                              name={em.name}
                              alt={em.name}
                              variant={
                                em.entityType === 'team'
                                  ? 'team'
                                  : em.entityType === 'academy'
                                    ? 'academy'
                                    : 'tournament'
                              }
                              fallbackMode="icon"
                              maxWidth={112}
                              showSkeleton={false}
                              className={`w-11 h-11 rounded-full shrink-0 text-sm font-bold border ${
                                isDarkArena ? 'border-white/15' : 'border-slate-200'
                              }`}
                              fallbackClassName="bg-[#FF6B00]/15 text-[#FF6B00]"
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-bold truncate flex items-center gap-1 ${
                                  isDarkArena ? 'text-white' : 'text-slate-900'
                                }`}
                              >
                                <span className="truncate">{em.name}</span>
                                {em.isVerified && (
                                  <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-[#0095F6]" />
                                )}
                              </p>
                              <p
                                className={`text-xs truncate flex items-center gap-1 ${
                                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                <Icon className="w-3 h-3 text-[#FF6B00] shrink-0" />
                                <span>{em.subtitle || typeLabel}</span>
                                {!isVis && <span className="text-amber-500 font-semibold">· Hidden</span>}
                              </p>
                            </div>
                          </button>
                          {currentGroup.isOwn ? (
                            <button
                              type="button"
                              disabled={updatingVisibilityKey === busyKey}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleUpdateMentionsVisibility(
                                  {
                                    targetKind: 'entity',
                                    entityType: em.entityType,
                                    targetId: em.entityId,
                                    isVisible: !isVis,
                                  },
                                  busyKey
                                );
                              }}
                              aria-label={isVis ? `Hide ${em.name}` : `Show ${em.name}`}
                              className={`min-h-[36px] min-w-[36px] rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition ${
                                isVis
                                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500'
                                  : isDarkArena
                                    ? 'border-white/15 bg-white/5 text-slate-400'
                                    : 'border-slate-200 bg-slate-100 text-slate-500'
                              }`}
                            >
                              {updatingVisibilityKey === busyKey ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : isVis ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>
                          ) : (
                            <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {visibleMentionedUsers.length > 0 && (
                  <div className="space-y-1">
                    {visibleEntityMentions.length > 0 && (
                      <p
                        className={`px-2.5 pt-1 text-[10px] font-black uppercase tracking-wider ${
                          isDarkArena ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        People
                      </p>
                    )}
                    {visibleMentionedUsers.map((person) => {
                      const isVis =
                        currentItem.showMentionedPeople !== false && person.isVisible !== false;
                      const personTargetId = person.userId || person.playerProfileId || person.id;
                      const busyKey = `person:${personTargetId}`;
                      const targetHref = person.username
                        ? `/u/${encodeURIComponent(person.username)}`
                        : person.userId
                          ? `/users/${encodeURIComponent(person.userId)}`
                          : person.playerProfileId
                            ? `/players/${encodeURIComponent(person.playerProfileId)}`
                            : null;
                      const rowContent = (
                        <div className="flex items-center gap-3 min-w-0">
                          <AppImage
                            src={person.avatarUrl}
                            name={person.name}
                            alt={person.name}
                            variant="avatar"
                            maxWidth={112}
                            showSkeleton={false}
                            className={`w-11 h-11 rounded-full shrink-0 text-sm font-bold border ${
                              isDarkArena ? 'border-white/15' : 'border-slate-200'
                            }`}
                            fallbackClassName="bg-[#FF6B00] text-white"
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold truncate ${
                                isDarkArena ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {person.username || person.name}
                            </p>
                            <p
                              className={`text-xs truncate ${
                                isDarkArena ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              {person.name}
                              {!isVis && currentGroup.isOwn ? ' · Hidden' : ''}
                            </p>
                          </div>
                        </div>
                      );

                      return (
                        <div
                          key={person.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl transition ${
                            !isVis ? 'opacity-60' : ''
                          } ${isDarkArena ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-50'}`}
                        >
                          {targetHref ? (
                            <Link
                              to={targetHref}
                              onClick={(e) => {
                                e.stopPropagation();
                                setTimerStoppedByButton(true);
                                onClose();
                              }}
                              className="flex-1 min-w-0"
                            >
                              {rowContent}
                            </Link>
                          ) : (
                            <div className="flex-1 min-w-0">{rowContent}</div>
                          )}
                          {currentGroup.isOwn ? (
                            <button
                              type="button"
                              disabled={updatingVisibilityKey === busyKey}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleUpdateMentionsVisibility(
                                  {
                                    targetKind: person.userId ? 'user' : 'player',
                                    targetId: personTargetId,
                                    isVisible: !isVis,
                                  },
                                  busyKey
                                );
                              }}
                              aria-label={isVis ? `Hide ${person.name}` : `Show ${person.name}`}
                              className={`min-h-[36px] min-w-[36px] rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition ${
                                isVis
                                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500'
                                  : isDarkArena
                                    ? 'border-white/15 bg-white/5 text-slate-400'
                                    : 'border-slate-200 bg-slate-100 text-slate-500'
                              }`}
                            >
                              {updatingVisibilityKey === busyKey ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : isVis ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>
                          ) : (
                            <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Unified Share Sheet (Connected chats + User search + WhatsApp / Copy / More Apps) */}
      <ShareContentModal
        open={shareOpen}
        manageOverlayAttr={false}
        zIndexClass="z-[100]"
        payload={{
          mode: 'huddle',
          huddle: currentItem,
          author: currentGroup.author,
        }}
        onClose={() => setShareOpen(false)}
      />
    </div>,
    document.body
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { ChevronLeft, ChevronRight, Eye, Loader2, Trash2, Users, X } from 'lucide-react';
import {
  communityService,
  type HuddleGroup,
  type HuddleViewer,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';

interface HuddleViewerModalProps {
  groups: HuddleGroup[];
  initialGroupIndex: number;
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
  open,
  onClose,
  onHuddleViewed,
  onHuddleDeleted,
}: HuddleViewerModalProps) {
  const { customerUser } = useAuth();
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [itemIdx, setItemIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewers, setViewers] = useState<HuddleViewer[]>([]);
  const [loadingViewers, setLoadingViewers] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDraggingY, setIsDraggingY] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const recordedViewsRef = useRef<Set<string>>(new Set());
  const onCloseRef = useRef(onClose);
  const viewersOpenRef = useRef(viewersOpen);
  const pushedHistoryRef = useRef(false);
  const closedViaPopStateRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dismissTimerRef = useRef<number | null>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lock: 'none' | 'down' | 'horizontal';
    lastDx: number;
    lastDy: number;
  } | null>(null);

  onCloseRef.current = onClose;
  viewersOpenRef.current = viewersOpen;

  useEffect(() => {
    if (!open) {
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      setDragOffsetY(0);
      setIsDraggingY(false);
      setIsDismissing(false);
      gestureRef.current = null;
      suppressClickRef.current = false;
      return;
    }
    setGroupIdx(Math.max(0, Math.min(initialGroupIndex, groups.length - 1)));
    setItemIdx(0);
    setProgress(0);
    setPaused(false);
    setViewersOpen(false);
    setDragOffsetY(0);
    setIsDraggingY(false);
    setIsDismissing(false);
    gestureRef.current = null;
    suppressClickRef.current = false;
  }, [open, initialGroupIndex, groups.length]);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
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
      if (viewersOpenRef.current) {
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
    if (!Capacitor.isNativePlatform()) {
      closedViaPopStateRef.current = false;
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
    }

    return () => {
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

  const currentGroup = groups[groupIdx] || null;
  const currentItem = currentGroup?.items[itemIdx] || null;

  // Record view whenever a non-owner views an item
  useEffect(() => {
    if (!open || !currentItem) return;
    if (customerUser && !currentGroup?.isOwn && !recordedViewsRef.current.has(currentItem.id)) {
      recordedViewsRef.current.add(currentItem.id);
      communityService
        .viewHuddle(currentItem.id)
        .then((res) => onHuddleViewed(currentItem.id, res.viewsCount))
        .catch(() => {});
    }
  }, [open, currentItem?.id, customerUser?.id]);

  function goNext() {
    if (!currentGroup) {
      onClose();
      return;
    }
    if (itemIdx + 1 < currentGroup.items.length) {
      setItemIdx(itemIdx + 1);
      setProgress(0);
      setViewersOpen(false);
    } else if (groupIdx + 1 < groups.length) {
      setGroupIdx(groupIdx + 1);
      setItemIdx(0);
      setProgress(0);
      setViewersOpen(false);
    } else {
      onClose();
    }
  }

  function goPrev() {
    if (itemIdx > 0) {
      setItemIdx(itemIdx - 1);
      setProgress(0);
      setViewersOpen(false);
    } else if (groupIdx > 0) {
      const prevGroup = groups[groupIdx - 1];
      setGroupIdx(groupIdx - 1);
      setItemIdx(Math.max(0, prevGroup.items.length - 1));
      setProgress(0);
      setViewersOpen(false);
    }
  }

  // Auto-advance timer for image & text Huddles
  useEffect(() => {
    if (!open || !currentItem || paused || viewersOpen || isDraggingY || isDismissing) return;
    if (currentItem.mediaType === 'video') return;

    const totalMs = 5500;
    const stepMs = 50;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / totalMs) * 100;
        if (next >= 100) {
          window.clearInterval(timer);
          goNext();
          return 100;
        }
        return next;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [open, currentItem?.id, paused, viewersOpen, isDraggingY, isDismissing, groupIdx, itemIdx]);

  // Pause/resume video cleanly
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !currentItem || currentItem.mediaType !== 'video') return;
    if (paused || viewersOpen || isDraggingY || isDismissing) {
      v.pause();
    } else {
      v.play().catch(() => {});
    }
  }, [paused, viewersOpen, isDraggingY, isDismissing, currentItem?.id]);

  if (!open || !currentGroup || !currentItem) return null;

  function triggerSlideDownDismiss() {
    if (isDismissing) return;
    setIsDraggingY(false);
    setIsDismissing(true);
    setDragOffsetY(typeof window !== 'undefined' ? window.innerHeight : 800);
    dismissTimerRef.current = window.setTimeout(() => {
      dismissTimerRef.current = null;
      onCloseRef.current();
    }, 180);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (viewersOpen || isDismissing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    setPaused(true);
    suppressClickRef.current = false;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      lock: 'none',
      lastDx: 0,
      lastDy: 0,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId || viewersOpen || isDismissing) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    g.lastDx = dx;
    g.lastDy = dy;

    if (g.lock === 'none') {
      if (dy > 8 && dy > Math.abs(dx) * 1.15) {
        g.lock = 'down';
        setIsDraggingY(true);
        suppressClickRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer cannot be captured
        }
      } else if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        g.lock = 'horizontal';
        suppressClickRef.current = true;
      }
    }

    if (g.lock === 'down') {
      setDragOffsetY(Math.max(0, dy));
    }
  }

  function finishPointerGesture(e: React.PointerEvent<HTMLDivElement>, cancelled = false) {
    setPaused(false);
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;

    if (g.lock === 'down') {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      const elapsed = Math.max(1, Date.now() - g.startTime);
      const velocity = g.lastDy / elapsed;
      if (!cancelled && (g.lastDy >= 100 || (g.lastDy >= 40 && velocity >= 0.45))) {
        triggerSlideDownDismiss();
      } else {
        setIsDraggingY(false);
        setDragOffsetY(0);
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
      return;
    }

    if (g.lock === 'horizontal' && !cancelled) {
      if (g.lastDx < -60) {
        if (groupIdx + 1 < groups.length) {
          setGroupIdx(groupIdx + 1);
          setItemIdx(0);
          setProgress(0);
        } else {
          goNext();
        }
      } else if (g.lastDx > 60) {
        if (groupIdx > 0) {
          setGroupIdx(groupIdx - 1);
          setItemIdx(0);
          setProgress(0);
        } else {
          goPrev();
        }
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
  }

  async function openViewersDrawer() {
    if (!currentItem) return;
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

  async function handleDeleteCurrent() {
    if (!currentItem || deleting) return;
    setDeleting(true);
    try {
      await communityService.deleteHuddle(currentItem.id);
      onHuddleDeleted(currentItem.id);
      if (currentGroup.items.length <= 1 && groups.length <= 1) {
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

  const dragProgress = Math.min(1, dragOffsetY / 360);
  const backdropOpacity = isDismissing ? 0 : Math.max(0.1, 0.95 - dragProgress * 0.85);
  const cardScale = Math.max(0.88, 1 - dragProgress * 0.12);

  return (
    <div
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
        touchAction: viewersOpen ? 'auto' : 'none',
        backgroundColor: `rgba(0, 0, 0, ${backdropOpacity.toFixed(3)})`,
        transition: isDraggingY ? 'none' : 'background-color 180ms ease-out',
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center sm:p-4 overflow-hidden overscroll-none"
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointerGesture(e, false)}
        onPointerCancel={(e) => finishPointerGesture(e, true)}
        onClickCapture={(e) => {
          if (suppressClickRef.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClickRef.current = false;
          }
        }}
        style={{
          touchAction: viewersOpen ? 'auto' : 'none',
          transform:
            dragOffsetY > 0 || isDismissing
              ? `translate3d(0, ${dragOffsetY}px, 0) scale(${cardScale})`
              : undefined,
          opacity: isDismissing ? 0 : 1,
          transition: isDraggingY
            ? 'none'
            : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out',
        }}
        className={`relative w-full h-full sm:max-w-md sm:max-h-[860px] overflow-hidden bg-slate-950 flex flex-col select-none ${
          dragOffsetY > 4 ? 'rounded-2xl shadow-2xl' : 'sm:rounded-2xl'
        }`}
      >
        {/* Top segmented progress bars */}
        <div className="absolute top-0 left-0 right-0 z-20 p-3 bg-gradient-to-b from-black/75 to-transparent space-y-2.5 safe-pt">
          <div className="flex items-center gap-1">
            {currentGroup.items.map((it, idx) => (
              <div key={it.id} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-75"
                  style={{
                    width:
                      idx < itemIdx
                        ? '100%'
                        : idx === itemIdx
                          ? `${Math.min(100, Math.max(0, progress))}%`
                          : '0%',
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
                onClose();
              }}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-9 h-9 rounded-full bg-slate-800 text-white font-bold text-sm flex items-center justify-center overflow-hidden border border-white/25 shrink-0">
                {currentGroup.author.avatarUrl ? (
                  <img
                    src={currentGroup.author.avatarUrl}
                    alt={currentGroup.author.name}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  currentGroup.author.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0 text-white">
                <p className="text-xs font-bold truncate">
                  {currentGroup.author.username
                    ? `@${currentGroup.author.username}`
                    : currentGroup.author.name}
                </p>
                <p className="text-[11px] text-white/70">
                  {formatHuddleTime(currentItem.createdAt)}
                  {currentItem.sportType ? ` · ${currentItem.sportType}` : ''}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-1.5 shrink-0">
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
        <div className="relative flex-1 flex items-center justify-center overflow-hidden">
          {currentItem.mediaType === 'text' ? (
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
            <video
              ref={videoRef}
              src={currentItem.mediaUrl}
              poster={currentItem.thumbnailUrl || undefined}
              autoPlay
              playsInline
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0) setProgress((v.currentTime / v.duration) * 100);
              }}
              onEnded={goNext}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <img
              src={currentItem.mediaUrl}
              alt={currentItem.caption || 'Huddle update'}
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-black"
            />
          )}

          {/* Tap Navigation Hotspots */}
          <button
            type="button"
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
            aria-label="Next Huddle"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="absolute inset-y-16 right-0 w-1/3 z-10 flex items-center justify-end pr-2 opacity-0 hover:opacity-100 transition"
          >
            <span className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center">
              <ChevronRight className="w-5 h-5" />
            </span>
          </button>
        </div>

        {/* Bottom Caption & Owner Viewer Count */}
        <div className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white space-y-2 safe-pb">
          {currentItem.caption && currentItem.mediaType !== 'text' && (
            <p className="text-sm text-white/95 leading-snug">{currentItem.caption}</p>
          )}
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
                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center overflow-hidden">
                          {v.avatarUrl ? (
                            <img src={v.avatarUrl} alt={v.name} className="w-full h-full object-cover" />
                          ) : (
                            v.name.charAt(0).toUpperCase()
                          )}
                        </div>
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
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  communityService,
  type DirectConversationItem,
  type HuddleGroup,
  type HuddleViewer,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';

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
  const [sessionGroups, setSessionGroups] = useState<HuddleGroup[]>([]);
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [itemIdx, setItemIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewers, setViewers] = useState<HuddleViewer[]>([]);
  const [loadingViewers, setLoadingViewers] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareChats, setShareChats] = useState<DirectConversationItem[]>([]);
  const [loadingShareChats, setLoadingShareChats] = useState(false);
  const [shareSearch, setShareSearch] = useState('');
  const [sendingConvIds, setSendingConvIds] = useState<Record<string, boolean>>({});
  const [sentConvIds, setSentConvIds] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDraggingY, setIsDraggingY] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const recordedViewsRef = useRef<Set<string>>(new Set());
  const onCloseRef = useRef(onClose);
  const viewersOpenRef = useRef(viewersOpen);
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
    lock: 'none' | 'down' | 'horizontal';
    lastDx: number;
    lastDy: number;
  } | null>(null);

  onCloseRef.current = onClose;
  viewersOpenRef.current = viewersOpen;
  shareOpenRef.current = shareOpen;

  const anySheetOpen = viewersOpen || shareOpen;

  // Initialize session snapshot ONLY when transitioning closed -> open
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      setSessionGroups([]);
      setDragOffsetY(0);
      setIsDraggingY(false);
      setIsDismissing(false);
      setShareOpen(false);
      setViewersOpen(false);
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
      setSessionGroups(snapshot);
      setGroupIdx(safeGroupIdx);
      setItemIdx(resolvedItemIdx);
      setProgress(0);
      setPaused(false);
      setViewersOpen(false);
      setShareOpen(false);
      setShareSearch('');
      setSentConvIds({});
      setSendingConvIds({});
      setCopiedLink(false);
      setShareFeedback(null);
      setDragOffsetY(0);
      setIsDraggingY(false);
      setIsDismissing(false);
      gestureRef.current = null;
      suppressClickRef.current = false;
    }
  }, [open, initialGroupIndex, initialItemId, groups]);

  // Keep viewsCount / viewedByMe / deletions synced into stable sessionGroups without re-sorting
  useEffect(() => {
    if (!open || !wasOpenRef.current) return;
    setSessionGroups((prev) => {
      if (prev.length === 0) return prev;
      const latestItemMap = new Map<string, { viewsCount: number; viewedByMe?: boolean }>();
      for (const g of groups) {
        for (const it of g.items) {
          latestItemMap.set(it.id, { viewsCount: it.viewsCount, viewedByMe: it.viewedByMe });
        }
      }
      return prev
        .map((g) => ({
          ...g,
          items: g.items
            .filter((it) => latestItemMap.has(it.id))
            .map((it) => {
              const latest = latestItemMap.get(it.id)!;
              return {
                ...it,
                viewsCount: latest.viewsCount,
                viewedByMe: latest.viewedByMe ?? it.viewedByMe,
              };
            }),
        }))
        .filter((g) => g.items.length > 0);
    });
  }, [open, groups]);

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
      if (shareOpenRef.current) {
        setShareOpen(false);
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

  const activeGroups = sessionGroups.length > 0 ? sessionGroups : groups;
  const safeGroupIndex = Math.min(groupIdx, Math.max(0, activeGroups.length - 1));
  const currentGroup = activeGroups[safeGroupIndex] || null;
  const safeItemIndex = currentGroup
    ? Math.min(itemIdx, Math.max(0, currentGroup.items.length - 1))
    : 0;
  const currentItem = currentGroup?.items[safeItemIndex] || null;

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
    if (safeItemIndex + 1 < currentGroup.items.length) {
      setItemIdx(safeItemIndex + 1);
      setProgress(0);
      setViewersOpen(false);
      setShareOpen(false);
      return;
    }
    // Find the next non-own group; auto-close when all stories end (never reopen self huddle at the end)
    let nextIdx = safeGroupIndex + 1;
    while (nextIdx < activeGroups.length && activeGroups[nextIdx]?.isOwn) {
      nextIdx += 1;
    }
    if (nextIdx < activeGroups.length) {
      setGroupIdx(nextIdx);
      setItemIdx(0);
      setProgress(0);
      setViewersOpen(false);
      setShareOpen(false);
    } else {
      onClose();
    }
  }

  function goPrev() {
    if (safeItemIndex > 0) {
      setItemIdx(safeItemIndex - 1);
      setProgress(0);
      setViewersOpen(false);
      setShareOpen(false);
    } else if (safeGroupIndex > 0) {
      const prevGroup = activeGroups[safeGroupIndex - 1];
      setGroupIdx(safeGroupIndex - 1);
      setItemIdx(Math.max(0, prevGroup.items.length - 1));
      setProgress(0);
      setViewersOpen(false);
      setShareOpen(false);
    }
  }

  // Auto-advance timer for image & text Huddles
  useEffect(() => {
    if (!open || !currentItem || paused || anySheetOpen || isDraggingY || isDismissing) return;
    if (currentItem.mediaType === 'video') return;

    const totalMs = 5500;
    const stepMs = 50;
    const timer = window.setInterval(() => {
      setProgress((prev) => Math.min(100, prev + (stepMs / totalMs) * 100));
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [open, currentItem?.id, paused, anySheetOpen, isDraggingY, isDismissing, safeGroupIndex, safeItemIndex]);

  useEffect(() => {
    if (!open || !currentItem || currentItem.mediaType === 'video' || isDismissing) return;
    if (progress >= 100) {
      goNext();
    }
  }, [progress, open, currentItem?.id, isDismissing]);

  // Pause/resume video cleanly
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !currentItem || currentItem.mediaType !== 'video') return;
    if (paused || anySheetOpen || isDraggingY || isDismissing) {
      v.pause();
    } else {
      v.play().catch(() => {});
    }
  }, [paused, anySheetOpen, isDraggingY, isDismissing, currentItem?.id]);

  const filteredShareChats = useMemo(() => {
    const q = shareSearch.trim().toLowerCase();
    if (!q) return shareChats;
    return shareChats.filter((c) => {
      const name = c.peer?.name?.toLowerCase() || '';
      const uname = c.peer?.username?.toLowerCase() || '';
      return name.includes(q) || uname.includes(q);
    });
  }, [shareChats, shareSearch]);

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
    if (anySheetOpen || isDismissing) return;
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
    if (!g || g.pointerId !== e.pointerId || anySheetOpen || isDismissing) return;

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
        let nextIdx = safeGroupIndex + 1;
        while (nextIdx < activeGroups.length && activeGroups[nextIdx]?.isOwn) {
          nextIdx += 1;
        }
        if (nextIdx < activeGroups.length) {
          setGroupIdx(nextIdx);
          setItemIdx(0);
          setProgress(0);
        } else {
          goNext();
        }
      } else if (g.lastDx > 60) {
        if (safeGroupIndex > 0) {
          setGroupIdx(safeGroupIndex - 1);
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
    setShareOpen(false);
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

  async function openShareSheet() {
    setViewersOpen(false);
    setShareOpen(true);
    setShareSearch('');
    setCopiedLink(false);
    setShareFeedback(null);
    if (!customerUser) {
      setShareChats([]);
      return;
    }
    setLoadingShareChats(true);
    try {
      const [inboxRes, reqRes] = await Promise.all([
        communityService.listConversations('inbox'),
        communityService.listConversations('requests').catch(() => ({ conversations: [] })),
      ]);
      const mergedMap = new Map<string, DirectConversationItem>();
      for (const conv of [...(inboxRes.conversations || []), ...(reqRes.conversations || [])]) {
        if (conv.peer && !mergedMap.has(conv.id)) {
          mergedMap.set(conv.id, conv);
        }
      }
      setShareChats(Array.from(mergedMap.values()));
    } catch {
      setShareChats([]);
    } finally {
      setLoadingShareChats(false);
    }
  }

  async function handleSendHuddleToChat(conv: DirectConversationItem) {
    if (!currentItem || !currentGroup || sendingConvIds[conv.id] || sentConvIds[conv.id]) return;
    setSendingConvIds((prev) => ({ ...prev, [conv.id]: true }));
    setShareFeedback(null);
    const huddleShareUrl = `${window.location.origin}/updates?huddle=${encodeURIComponent(currentItem.id)}`;
    const authorLabel = currentGroup.author.username
      ? `@${currentGroup.author.username}`
      : currentGroup.author.name;
    try {
      if (currentItem.mediaType === 'image' && currentItem.mediaUrl) {
        await communityService.sendDirectMessage(conv.id, {
          messageType: 'image',
          mediaUrl: currentItem.mediaUrl,
          thumbnailUrl: currentItem.thumbnailUrl || '',
          text: currentItem.caption
            ? `Shared ${authorLabel}'s Huddle: ${currentItem.caption}\n${huddleShareUrl}`
            : `Shared ${authorLabel}'s Huddle\n${huddleShareUrl}`,
        });
      } else if (currentItem.mediaType === 'video' && currentItem.mediaUrl) {
        await communityService.sendDirectMessage(conv.id, {
          messageType: 'video',
          mediaUrl: currentItem.mediaUrl,
          thumbnailUrl: currentItem.thumbnailUrl || '',
          durationSeconds: currentItem.durationSeconds ?? null,
          text: currentItem.caption
            ? `Shared ${authorLabel}'s Huddle: ${currentItem.caption}\n${huddleShareUrl}`
            : `Shared ${authorLabel}'s Huddle\n${huddleShareUrl}`,
        });
      } else {
        const cardLine = currentItem.textCard?.text || currentItem.caption || 'Huddle update';
        await communityService.sendDirectMessage(conv.id, {
          messageType: 'text',
          text: `Shared ${authorLabel}'s Huddle: "${cardLine}"\n${huddleShareUrl}`,
        });
      }
      setSentConvIds((prev) => ({ ...prev, [conv.id]: true }));
    } catch {
      setShareFeedback('Could not send to this chat. Please try again.');
    } finally {
      setSendingConvIds((prev) => ({ ...prev, [conv.id]: false }));
    }
  }

  async function handleDeleteCurrent() {
    if (!currentItem || deleting) return;
    setDeleting(true);
    try {
      await communityService.deleteHuddle(currentItem.id);
      onHuddleDeleted(currentItem.id);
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

  const huddleShareUrl = `${window.location.origin}/updates?huddle=${encodeURIComponent(currentItem.id)}`;
  const shareAuthorLabel = currentGroup.author.username
    ? `@${currentGroup.author.username}`
    : currentGroup.author.name;
  const huddleShareSummary =
    currentItem.mediaType === 'text'
      ? `${shareAuthorLabel} shared a Huddle on MaidanLive: "${currentItem.textCard?.text || currentItem.caption || ''}"`
      : currentItem.caption
        ? `${shareAuthorLabel}'s Huddle on MaidanLive: ${currentItem.caption}`
        : `Watch ${shareAuthorLabel}'s 24h Huddle on MaidanLive`;
  const huddleShareTextWithUrl = `${huddleShareSummary} ${huddleShareUrl}`;

  async function handleCopyHuddleLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(huddleShareUrl);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setShareFeedback('Unable to copy link on this browser.');
    }
  }

  async function handleNativeHuddleShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${currentGroup.author.name} · MaidanLive Huddle`,
          text: huddleShareSummary,
          url: huddleShareUrl,
        });
        return;
      } catch {
        // User cancelled or share failed
      }
    }
    await handleCopyHuddleLink();
  }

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
        touchAction: anySheetOpen ? 'auto' : 'none',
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
          touchAction: anySheetOpen ? 'auto' : 'none',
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
                      idx < safeItemIndex
                        ? '100%'
                        : idx === safeItemIndex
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
                    src={resolveApiMediaUrl(currentGroup.author.avatarUrl)}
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
              src={resolveApiMediaUrl(currentItem.mediaUrl)}
              poster={currentItem.thumbnailUrl ? resolveApiMediaUrl(currentItem.thumbnailUrl) : undefined}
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
              src={resolveApiMediaUrl(currentItem.mediaUrl)}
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

        {/* Bottom Caption, Viewer Count & Instagram-style Share Button */}
        <div className="absolute bottom-0 left-0 right-0 z-20 p-4 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white space-y-2.5">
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

        {/* Instagram-style Huddle Share Sheet (Chats + Bottom External Platforms Bar) */}
        {shareOpen && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setShareOpen(false);
            }}
            className="absolute inset-0 z-30 bg-black/65 flex items-end"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white text-slate-900 rounded-t-2xl max-h-[78%] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
                <span className="font-display font-bold text-sm flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#EA580C]" />
                  <span>Share Huddle</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShareOpen(false)}
                  aria-label="Close share sheet"
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {customerUser && (
                <div className="px-4 pt-3 pb-2 border-b border-slate-100 shrink-0">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={shareSearch}
                      onChange={(e) => setShareSearch(e.target.value)}
                      placeholder="Search chats to share..."
                      className="w-full min-h-[38px] pl-9 pr-3 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                  </div>
                </div>
              )}

              {shareFeedback && (
                <div className="mx-4 mt-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 shrink-0">
                  {shareFeedback}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5 min-h-[140px]">
                {!customerUser ? (
                  <div className="text-center py-6 space-y-2">
                    <p className="text-xs text-slate-500">
                      Sign in to share this Huddle directly to MaidanLive chats.
                    </p>
                    <Link
                      to="/login?next=/updates"
                      onClick={onClose}
                      className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      Sign In
                    </Link>
                  </div>
                ) : loadingShareChats ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
                  </div>
                ) : filteredShareChats.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    {shareChats.length === 0
                      ? 'No chats yet. Start a conversation or share externally below.'
                      : 'No matching chats found.'}
                  </p>
                ) : (
                  filteredShareChats.map((conv) => {
                    const peer = conv.peer!;
                    const isSending = Boolean(sendingConvIds[conv.id]);
                    const isSent = Boolean(sentConvIds[conv.id]);
                    return (
                      <div
                        key={conv.id}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-10 h-10 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
                            {peer.avatarUrl ? (
                              <img
                                src={resolveApiMediaUrl(peer.avatarUrl)}
                                alt={peer.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              peer.name.charAt(0).toUpperCase()
                            )}
                            {peer.isOnline && (
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{peer.name}</p>
                            {peer.username && (
                              <p className="text-[11px] font-mono text-slate-500 truncate">
                                @{peer.username}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isSending || isSent}
                          onClick={() => handleSendHuddleToChat(conv)}
                          className={`min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 shrink-0 transition ${
                            isSent
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-[#EA580C] text-white hover:bg-orange-700 disabled:opacity-60'
                          }`}
                        >
                          {isSending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isSent ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Sent</span>
                            </>
                          ) : (
                            <span>Send</span>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Platform Share Navbar */}
              <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] grid grid-cols-3 gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(huddleShareTextWithUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyHuddleLink}
                  className="min-h-[42px] px-2 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNativeHuddleShare}
                  className="min-h-[42px] px-2 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>More Apps</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Copy,
  Eraser,
  Film,
  Flag,
  ImagePlus,
  Loader2,
  Mail,
  MailOpen,
  MessageCircle,
  MoreVertical,
  Pin,
  PinOff,
  Reply,
  Search,
  Send,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  communityService,
  type DirectConversationItem,
  type DirectMessageItem,
  type FollowUserItem,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { useHorizontalSwipe } from '../../hooks/useHorizontalSwipe.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { authService } from '../../services/auth/authService.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { getVideoDurationSeconds, normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';
import { ShortVideoPlayer } from '../../components/community/ShortVideoPlayer.tsx';
import { ImageCropEditModal } from '../../components/community/ImageCropEditModal.tsx';
import { VideoTrimmerModal } from '../../components/community/VideoTrimmerModal.tsx';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';

const QUICK_REACTIONS = ['❤️', '😂', '😮', '😢', '🙏', '👍'];

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatPresenceStatus(
  peer: { isOnline?: boolean; lastSeenAt?: string | null; username?: string } | null | undefined,
  isTyping = false
): string {
  if (isTyping) return 'Typing...';
  if (!peer) return 'Offline';
  if (peer.isOnline) return 'Online';
  if (peer.lastSeenAt) {
    const seenMs = new Date(peer.lastSeenAt).getTime();
    if (Number.isFinite(seenMs)) {
      const diffMs = Math.max(0, Date.now() - seenMs);
      if (diffMs < 60_000) return 'Last seen just now';
      const mins = Math.floor(diffMs / 60_000);
      if (mins < 60) return `Last seen ${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `Last seen ${hours}h ago`;
      const days = Math.floor(hours / 24);
      if (days < 7) return `Last seen ${days}d ago`;
      return `Last seen ${new Date(seenMs).toLocaleDateString()}`;
    }
  }
  return peer.username ? `@${peer.username}` : 'Offline';
}

function formatMuteSummary(mutedUntil?: string | null): string {
  if (!mutedUntil) return 'Always';
  const diffMs = new Date(mutedUntil).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'Always';
  const hours = Math.ceil(diffMs / (60 * 60 * 1000));
  if (hours <= 24) return `${hours}h left`;
  const days = Math.ceil(hours / 24);
  return `${days}d left`;
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

export function MessagesPage() {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { customerUser, customerLoading } = useAuth();

  const [tab, setTab] = useState<'inbox' | 'requests' | 'archived'>('inbox');
  const [searchTerm, setSearchTerm] = useState('');
  const [conversations, setConversations] = useState<DirectConversationItem[]>([]);
  const [requestCount, setRequestCount] = useState(0);
  const [archivedCount, setArchivedCount] = useState(0);
  const [loadingConvs, setLoadingConvs] = useState(true);

  const [activeConv, setActiveConv] = useState<DirectConversationItem | null>(null);
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);

  const [textInput, setTextInput] = useState('');
  const [replyingTo, setReplyingTo] = useState<DirectMessageItem | null>(null);
  const [sending, setSending] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [pendingImageFile, setPendingImageFile] = useState<File | null>(null);
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [viewportMetrics, setViewportMetrics] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height:
      typeof window !== 'undefined'
        ? window.visualViewport?.height || window.innerHeight
        : 760,
  }));

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<FollowUserItem[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTargetSpec | null>(null);

  // WhatsApp / Instagram tap-and-hold & 3-dot menus
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [convActionTarget, setConvActionTarget] = useState<DirectConversationItem | null>(null);
  const [mutePickerTarget, setMutePickerTarget] = useState<DirectConversationItem | null>(null);
  const [msgActionTarget, setMsgActionTarget] = useState<DirectMessageItem | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [, setPresenceTick] = useState(0);

  const headerMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesListRef = useRef<HTMLDivElement>(null);
  const initialThreadScrollPendingRef = useRef(false);
  const stickToBottomRef = useRef(true);
  const textInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);

  // Long press state refs
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  const scrollToLatestMessage = useCallback((instant = false) => {
    const el = messagesListRef.current;
    if (el) {
      if (instant) {
        el.scrollTop = el.scrollHeight;
      } else {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
    } else {
      messagesEndRef.current?.scrollIntoView({
        behavior: instant ? 'auto' : 'smooth',
        block: 'end',
      });
    }
  }, []);

  useOutsideClick(headerMenuRef, headerMenuOpen, () => setHeaderMenuOpen(false));

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2400);
  }

  // Keep "Last seen Xm ago" relative labels fresh in real time
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPresenceTick((t) => t + 1);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Register overlay flag for Android back button handling
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const hasOverlay = Boolean(
      newChatOpen ||
        reportTarget ||
        lightboxUrl ||
        convActionTarget ||
        mutePickerTarget ||
        msgActionTarget ||
        confirmDialog ||
        headerMenuOpen
    );
    if (hasOverlay) {
      document.documentElement.dataset.modalOverlayOpen = 'true';
    } else {
      delete document.documentElement.dataset.modalOverlayOpen;
    }
    return () => {
      delete document.documentElement.dataset.modalOverlayOpen;
    };
  }, [
    newChatOpen,
    reportTarget,
    lightboxUrl,
    convActionTarget,
    mutePickerTarget,
    msgActionTarget,
    confirmDialog,
    headerMenuOpen,
  ]);

  useEffect(() => {
    const onCloseOverlay = () => {
      if (confirmDialog && !confirmBusy) setConfirmDialog(null);
      else if (reportTarget) setReportTarget(null);
      else if (lightboxUrl) setLightboxUrl(null);
      else if (mutePickerTarget) setMutePickerTarget(null);
      else if (msgActionTarget) setMsgActionTarget(null);
      else if (convActionTarget) setConvActionTarget(null);
      else if (headerMenuOpen) setHeaderMenuOpen(false);
      else if (newChatOpen) setNewChatOpen(false);
    };
    window.addEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
    return () => window.removeEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
  }, [
    confirmDialog,
    confirmBusy,
    reportTarget,
    lightboxUrl,
    mutePickerTarget,
    msgActionTarget,
    convActionTarget,
    headerMenuOpen,
    newChatOpen,
  ]);

  // Track visualViewport height so opening the mobile keyboard keeps header & composer locked cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateViewport = () => {
      const vv = window.visualViewport;
      const nextHeight = vv?.height || window.innerHeight;
      const nextWidth = window.innerWidth;
      setViewportMetrics({ width: nextWidth, height: nextHeight });
      if (nextWidth < 768 && conversationId) {
        if (window.scrollY !== 0) {
          window.scrollTo(0, 0);
        }
        window.requestAnimationFrame(() => {
          if (messagesListRef.current) {
            messagesListRef.current.scrollTop = messagesListRef.current.scrollHeight;
          }
        });
      }
    };
    updateViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateViewport);
    vv?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);
    return () => {
      vv?.removeEventListener('resize', updateViewport);
      vv?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, [conversationId]);

  const loadConversations = useCallback(async () => {
    if (!customerUser) return;
    try {
      const res = await communityService.listConversations(tab, searchTerm);
      setConversations(res.conversations || []);
      setRequestCount(res.requestCount || 0);
      setArchivedCount(res.archivedCount || 0);
    } catch {
      // keep existing list
    } finally {
      setLoadingConvs(false);
    }
  }, [customerUser?.id, tab, searchTerm]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Support deep link /messages?userId=... to start/open conversation directly
  useEffect(() => {
    const targetUserId = searchParams.get('userId');
    if (!targetUserId || !customerUser) return;
    setSearchParams({}, { replace: true });
    communityService
      .openDirectConversation(targetUserId)
      .then((conv) => {
        navigate(`/messages/${encodeURIComponent(conv.id)}`, { replace: true });
      })
      .catch((err) => {
        setError(extractApiError(err, 'Cannot start direct message with this user.'));
      });
  }, [searchParams, customerUser?.id]);

  // Load selected conversation messages
  useEffect(() => {
    if (!conversationId || !customerUser) {
      initialThreadScrollPendingRef.current = false;
      stickToBottomRef.current = true;
      setActiveConv(null);
      setMessages([]);
      setReplyingTo(null);
      setHeaderMenuOpen(false);
      return;
    }
    let cancelled = false;
    initialThreadScrollPendingRef.current = true;
    stickToBottomRef.current = true;
    setLoadingMsgs(true);
    setError(null);
    setPeerTyping(false);
    setReplyingTo(null);
    setHeaderMenuOpen(false);

    communityService
      .getConversationMessages(conversationId)
      .then((res) => {
        if (cancelled) return;
        setActiveConv(res.conversation);
        setMessages(res.messages || []);
        communityService.markConversationSeen(conversationId).catch(() => {});
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId ? { ...c, unreadCount: 0, isMarkedUnread: false } : c
          )
        );
      })
      .catch((err) => {
        if (!cancelled) setError(extractApiError(err, 'Unable to load conversation.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingMsgs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [conversationId, customerUser?.id]);

  useLayoutEffect(() => {
    if (!conversationId || loadingMsgs) return;
    if (initialThreadScrollPendingRef.current) {
      initialThreadScrollPendingRef.current = false;
      stickToBottomRef.current = true;
      scrollToLatestMessage(true);
      const raf1 = window.requestAnimationFrame(() => {
        scrollToLatestMessage(true);
        window.requestAnimationFrame(() => scrollToLatestMessage(true));
      });
      const timer = window.setTimeout(() => {
        if (stickToBottomRef.current) scrollToLatestMessage(true);
      }, 120);
      return () => {
        window.cancelAnimationFrame(raf1);
        window.clearTimeout(timer);
      };
    }
    if (stickToBottomRef.current) {
      scrollToLatestMessage(true);
    }
    return undefined;
  }, [conversationId, loadingMsgs, messages.length, peerTyping, scrollToLatestMessage]);

  // Real-time Socket.IO room + DM listeners
  useEffect(() => {
    if (!customerUser) return;
    const socket = getSocketClient();
    const token = authService.getCustomerToken();
    if (token) {
      socket.emit('user:join', { token });
      if (conversationId) {
        socket.emit('dm:join', { token, conversationId });
      }
    }

    const onDmMessage = (payload: {
      conversationId?: string;
      message?: DirectMessageItem;
    }) => {
      if (!payload?.message || !payload.conversationId) return;
      const msg = payload.message;
      if (msg.conversationId === conversationId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (msg.senderUserId !== customerUser.id) {
          communityService.markConversationSeen(conversationId).catch(() => {});
        }
      }
      loadConversations();
    };

    const onDmDeleted = (payload: {
      conversationId?: string;
      messageId?: string;
      scope?: 'everyone' | 'me';
    }) => {
      if (!payload?.messageId || !payload.conversationId) return;
      if (payload.conversationId === conversationId) {
        setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
      }
      loadConversations();
    };

    const onDmReacted = (payload: {
      conversationId?: string;
      messageId?: string;
      reactions?: Array<{ userId: string; emoji: string }>;
    }) => {
      if (!payload?.messageId || payload.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === payload.messageId ? { ...m, reactions: payload.reactions || [] } : m
        )
      );
    };

    const onDmTyping = (payload: { conversationId?: string; userId?: string; isTyping?: boolean }) => {
      if (payload?.conversationId === conversationId && payload.userId !== customerUser.id) {
        setPeerTyping(Boolean(payload.isTyping));
      }
    };

    const onDmSeen = (payload: { conversationId?: string; seenByUserId?: string; seenAt?: string }) => {
      if (payload?.conversationId === conversationId && payload.seenByUserId !== customerUser.id) {
        setMessages((prev) =>
          prev.map((m) =>
            m.senderUserId === customerUser.id && !m.seenAt
              ? {
                  ...m,
                  seenAt: payload.seenAt || new Date().toISOString(),
                  deliveredAt: m.deliveredAt || payload.seenAt || new Date().toISOString(),
                }
              : m
          )
        );
      }
    };

    const onPresence = (payload: {
      userId?: string;
      isOnline?: boolean;
      lastSeenAt?: string | null;
    }) => {
      if (!payload?.userId) return;
      const nextOnline = Boolean(payload.isOnline);
      const nextSeen = payload.lastSeenAt || (!nextOnline ? new Date().toISOString() : undefined);
      setConversations((prev) =>
        prev.map((c) =>
          c.peer && c.peer.id === payload.userId
            ? {
                ...c,
                peer: {
                  ...c.peer,
                  isOnline: nextOnline,
                  ...(nextSeen ? { lastSeenAt: nextSeen } : {}),
                },
              }
            : c
        )
      );
      setActiveConv((prev) =>
        prev && prev.peer && prev.peer.id === payload.userId
          ? {
              ...prev,
              peer: {
                ...prev.peer,
                isOnline: nextOnline,
                ...(nextSeen ? { lastSeenAt: nextSeen } : {}),
              },
            }
          : prev
      );
    };

    socket.on('dm:message', onDmMessage);
    socket.on('dm:message-deleted', onDmDeleted);
    socket.on('dm:message-reacted', onDmReacted);
    socket.on('dm:typing', onDmTyping);
    socket.on('dm:seen', onDmSeen);
    socket.on('dm:presence', onPresence);

    return () => {
      if (conversationId) socket.emit('dm:leave', { conversationId });
      socket.off('dm:message', onDmMessage);
      socket.off('dm:message-deleted', onDmDeleted);
      socket.off('dm:message-reacted', onDmReacted);
      socket.off('dm:typing', onDmTyping);
      socket.off('dm:seen', onDmSeen);
      socket.off('dm:presence', onPresence);
    };
  }, [customerUser?.id, conversationId, loadConversations]);

  // Search people for new chat modal
  useEffect(() => {
    if (!newChatOpen) return;
    const timer = window.setTimeout(() => {
      setSearchingUsers(true);
      communityService
        .discover({ q: userSearch, type: 'users' }, true)
        .then((res) => {
          setUserResults((res.users || []).filter((u) => u.id !== customerUser?.id));
        })
        .catch(() => setUserResults([]))
        .finally(() => setSearchingUsers(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [newChatOpen, userSearch, customerUser?.id]);

  // Horizontal swipe gestures for Chat List tabs & Back from open thread
  const visibleChatTabs: Array<'inbox' | 'requests' | 'archived'> = ['inbox', 'requests', 'archived'];

  const listSwipeHandlers = useHorizontalSwipe({
    enabled: !conversationId && !convActionTarget && !mutePickerTarget && !newChatOpen,
    onSwipeLeft: () => {
      const idx = visibleChatTabs.indexOf(tab);
      if (idx >= 0 && idx + 1 < visibleChatTabs.length) {
        setTab(visibleChatTabs[idx + 1]);
      } else {
        navigate('/search');
      }
    },
    onSwipeRight: () => {
      const idx = visibleChatTabs.indexOf(tab);
      if (idx > 0) {
        setTab(visibleChatTabs[idx - 1]);
      } else {
        navigate('/updates');
      }
    },
  });

  const threadSwipeHandlers = useHorizontalSwipe({
    enabled: Boolean(conversationId) && viewportMetrics.width < 768 && !msgActionTarget && !lightboxUrl,
    onSwipeRight: () => {
      navigate('/messages');
    },
  });

  if (customerLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#EA580C]" />
      </div>
    );
  }

  if (!customerUser) {
    return <Navigate to="/login" replace />;
  }

  function clearLongPressTimer() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  }

  function startLongPress(clientX: number, clientY: number, onTrigger: () => void) {
    clearLongPressTimer();
    longPressOriginRef.current = { x: clientX, y: clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 450);
      onTrigger();
    }, 420);
  }

  function moveLongPress(clientX: number, clientY: number) {
    const origin = longPressOriginRef.current;
    if (!origin) return;
    if (Math.hypot(clientX - origin.x, clientY - origin.y) > 10) {
      clearLongPressTimer();
    }
  }

  function emitTyping(isTyping: boolean) {
    if (!conversationId) return;
    getSocketClient().emit('dm:typing', { conversationId, isTyping });
  }

  async function handleSendText(e: React.FormEvent) {
    e.preventDefault();
    if (!conversationId || !textInput.trim() || sending) return;
    const textToSend = textInput.trim();
    const replyTarget = replyingTo;
    setTextInput('');
    setReplyingTo(null);
    emitTyping(false);
    setSending(true);
    setError(null);
    try {
      const msg = await communityService.sendDirectMessage(conversationId, {
        messageType: 'text',
        text: textToSend,
        replyToMessageId: replyTarget?.id || null,
      });
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      loadConversations();
    } catch (err) {
      setError(extractApiError(err, 'Failed to send message.'));
      setTextInput(textToSend);
      setReplyingTo(replyTarget);
    } finally {
      setSending(false);
    }
  }

  async function uploadAndSendChatMedia(file: File, expected: 'image' | 'video', duration?: number) {
    if (!conversationId) return;
    setError(null);
    setUploadingMedia(true);
    try {
      const finalFile =
        expected === 'image' ? await normalizeImageFileForUpload(file, 1440, 0.86) : file;
      const uploaded = await communityService.uploadMedia(finalFile, 'chat', duration);
      const msg = await communityService.sendDirectMessage(conversationId, {
        messageType: expected,
        mediaUrl: uploaded.url,
        mediaPublicId: uploaded.publicId || '',
        thumbnailUrl: uploaded.thumbnailUrl || '',
        durationSeconds: expected === 'video' ? (uploaded.durationSeconds ?? duration ?? null) : null,
        replyToMessageId: replyingTo?.id || null,
      });
      setReplyingTo(null);
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      loadConversations();
    } catch (err) {
      setError(extractApiError(err, 'Failed to send media.'));
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleSendMedia(e: React.ChangeEvent<HTMLInputElement>, expected: 'image' | 'video') {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !conversationId) return;

    setError(null);
    if (expected === 'image') {
      setPendingImageFile(file);
      return;
    }

    const duration = await getVideoDurationSeconds(file);
    if (duration > 15.2) {
      setPendingVideoFile(file);
    } else {
      await uploadAndSendChatMedia(file, 'video', duration);
    }
  }

  async function handleAcceptRequest() {
    if (!activeConv) return;
    try {
      await communityService.acceptMessageRequest(activeConv.id);
      setActiveConv((prev) => (prev ? { ...prev, status: 'ACTIVE', isIncomingRequest: false } : prev));
      setTab('inbox');
      loadConversations();
    } catch (err) {
      setError(extractApiError(err, 'Failed to accept request.'));
    }
  }

  async function handleDeclineRequest() {
    if (!activeConv) return;
    try {
      await communityService.declineMessageRequest(activeConv.id);
      navigate('/messages', { replace: true });
      loadConversations();
    } catch (err) {
      setError(extractApiError(err, 'Failed to decline request.'));
    }
  }

  async function handleReactMessage(msg: DirectMessageItem, emoji: string) {
    if (!conversationId) return;
    setMsgActionTarget(null);
    try {
      const res = await communityService.reactDirectMessage(conversationId, msg.id, emoji);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, reactions: res.reactions } : m))
      );
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update reaction.'));
    }
  }

  function promptDeleteMessage(msg: DirectMessageItem, scope: 'everyone' | 'me') {
    if (!conversationId) return;
    setMsgActionTarget(null);
    const isPermanentAll = scope === 'everyone';
    setConfirmDialog({
      title: isPermanentAll ? 'Delete Message Permanently?' : 'Delete Message for You?',
      description: isPermanentAll
        ? 'This permanently removes the message for everyone in this chat.'
        : 'This permanently deletes the message from your chat view.',
      confirmLabel: isPermanentAll ? 'Delete Permanently' : 'Delete for Me',
      onConfirm: async () => {
        await communityService.deleteDirectMessage(conversationId, msg.id, scope);
        setMessages((prev) => prev.filter((m) => m.id !== msg.id));
        loadConversations();
        showToast(isPermanentAll ? 'Message permanently deleted.' : 'Message deleted.');
      },
    });
  }

  async function handleToggleConvPref(
    conv: DirectConversationItem,
    patch: {
      isMuted?: boolean;
      muteDuration?: '8h' | '1w' | 'always';
      isPinned?: boolean;
      isArchived?: boolean;
      isMarkedUnread?: boolean;
    },
    successText: string
  ) {
    setConvActionTarget(null);
    setMutePickerTarget(null);
    setHeaderMenuOpen(false);
    try {
      const res = await communityService.updateConversationPreferences(conv.id, patch);
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, ...res.preferences } : c))
      );
      if (activeConv?.id === conv.id) {
        setActiveConv((prev) => (prev ? { ...prev, ...res.preferences } : prev));
      }
      if (patch.isArchived !== undefined || patch.isPinned !== undefined || patch.isMarkedUnread !== undefined) {
        loadConversations();
      }
      if (patch.isMarkedUnread && activeConv?.id === conv.id) {
        navigate('/messages');
      }
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      showToast(successText);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update chat settings.'));
    }
  }

  function handleMuteActionClick(conv: DirectConversationItem) {
    setConvActionTarget(null);
    setHeaderMenuOpen(false);
    if (conv.isMuted) {
      handleToggleConvPref(conv, { isMuted: false }, 'Notifications unmuted.');
    } else {
      setMutePickerTarget(conv);
    }
  }

  function promptClearChat(conv: DirectConversationItem) {
    setConvActionTarget(null);
    setHeaderMenuOpen(false);
    setConfirmDialog({
      title: `Clear chat with ${conv.peer?.name || 'User'}?`,
      description: 'All current messages in this conversation will be cleared from your view.',
      confirmLabel: 'Clear Chat',
      onConfirm: async () => {
        await communityService.clearConversation(conv.id);
        if (activeConv?.id === conv.id) setMessages([]);
        loadConversations();
        showToast('Chat cleared.');
      },
    });
  }

  function promptDeleteChat(conv: DirectConversationItem) {
    setConvActionTarget(null);
    setHeaderMenuOpen(false);
    setConfirmDialog({
      title: `Delete chat with ${conv.peer?.name || 'User'}?`,
      description: 'This removes the conversation from your chat list permanently.',
      confirmLabel: 'Delete Chat',
      onConfirm: async () => {
        await communityService.deleteConversation(conv.id);
        if (activeConv?.id === conv.id) {
          navigate('/messages', { replace: true });
        }
        loadConversations();
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        showToast('Chat deleted.');
      },
    });
  }

  function promptBlockPeer(conv: DirectConversationItem) {
    if (!conv.peer) return;
    setConvActionTarget(null);
    setHeaderMenuOpen(false);
    const peerId = conv.peer.id;
    const peerName = conv.peer.name;
    setConfirmDialog({
      title: `Block ${peerName}?`,
      description: 'You will no longer receive messages or see posts from this account.',
      confirmLabel: 'Block User',
      onConfirm: async () => {
        await communityService.toggleBlockUser(peerId);
        if (activeConv?.id === conv.id) {
          navigate('/messages', { replace: true });
        }
        loadConversations();
        showToast(`${peerName} blocked.`);
      },
    });
  }

  const isMobileViewport = viewportMetrics.width < 768;
  // On mobile Chat list (!conversationId), bottom navbar (60px) is visible; when a thread is open, bottom navbar hides
  const mobileThreadHeight = Math.max(
    300,
    Math.round(viewportMetrics.height - 56 - (conversationId ? 0 : 60))
  );

  return (
    <div className="max-w-6xl mx-auto px-0 sm:px-4 py-0 sm:py-6">
      <div
        style={
          isMobileViewport
            ? { height: `${mobileThreadHeight}px` }
            : undefined
        }
        className="bg-white sm:border border-slate-200 sm:rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-[320px_1fr] md:h-[calc(100vh-120px)] md:min-h-[600px] md:max-h-[780px]"
      >
        {/* Left Conversation Sidebar (hidden on mobile when thread active) */}
        <aside
          onTouchStart={listSwipeHandlers.onTouchStart}
          onTouchEnd={listSwipeHandlers.onTouchEnd}
          className={`border-r border-slate-200 flex flex-col min-h-0 bg-white ${
            conversationId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="font-display font-extrabold text-lg text-slate-900">Messages</h1>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="min-h-[36px] px-3 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setTab('inbox')}
                className={`min-h-[34px] rounded-lg text-xs font-bold transition ${
                  tab === 'inbox' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Inbox
              </button>
              <button
                type="button"
                onClick={() => setTab('requests')}
                className={`min-h-[34px] rounded-lg text-xs font-bold transition ${
                  tab === 'requests' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Requests {requestCount > 0 ? `(${requestCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setTab('archived')}
                className={`min-h-[34px] rounded-lg text-xs font-bold transition ${
                  tab === 'archived' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Archive {archivedCount > 0 ? `(${archivedCount})` : ''}
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search chats..."
                className="w-full min-h-[38px] pl-9 pr-3 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingConvs ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <MessageCircle className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-600">
                  {tab === 'requests'
                    ? 'No pending message requests'
                    : tab === 'archived'
                      ? 'No archived chats'
                      : 'No conversations yet'}
                </p>
                {tab === 'inbox' && (
                  <button
                    type="button"
                    onClick={() => setNewChatOpen(true)}
                    className="text-xs font-bold text-[#EA580C] hover:underline"
                  >
                    Start a conversation
                  </button>
                )}
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = conv.id === conversationId;
                const hasUnread = conv.unreadCount > 0 || conv.isMarkedUnread;
                return (
                  <div
                    key={conv.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (suppressNextClickRef.current) return;
                      navigate(`/messages/${encodeURIComponent(conv.id)}`);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/messages/${encodeURIComponent(conv.id)}`);
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setConvActionTarget(conv);
                    }}
                    onTouchStart={(e) => {
                      if (e.touches.length === 1) {
                        const t = e.touches[0];
                        startLongPress(t.clientX, t.clientY, () => setConvActionTarget(conv));
                      }
                    }}
                    onTouchMove={(e) => {
                      if (e.touches.length === 1) {
                        moveLongPress(e.touches[0].clientX, e.touches[0].clientY);
                      }
                    }}
                    onTouchEnd={clearLongPressTimer}
                    onTouchCancel={clearLongPressTimer}
                    className={`w-full text-left p-3.5 flex items-center gap-3 transition select-none cursor-pointer ${
                      isSelected ? 'bg-orange-50/70' : 'hover:bg-slate-50 active:bg-slate-100'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-full bg-slate-900 text-white text-sm font-bold flex items-center justify-center overflow-hidden">
                        {conv.peer?.avatarUrl ? (
                          <img
                            src={resolveApiMediaUrl(conv.peer.avatarUrl)}
                            alt={conv.peer.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (conv.peer?.name || 'U').charAt(0).toUpperCase()
                        )}
                      </div>
                      {conv.peer?.isOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                          <span className="truncate">{conv.peer?.name || 'Athlete'}</span>
                          {conv.isMuted && (
                            <BellOff
                              aria-label="Muted"
                              className="w-3.5 h-3.5 text-slate-400 shrink-0"
                            />
                          )}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {conv.isPinned && (
                            <Pin
                              aria-label="Pinned chat"
                              className="w-3 h-3 text-[#EA580C] rotate-45"
                            />
                          )}
                          <span className="text-[10px] text-slate-400">
                            {formatShortTime(conv.lastMessageAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p
                          className={`text-xs truncate ${
                            hasUnread ? 'font-bold text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {conv.lastMessageText || formatPresenceStatus(conv.peer, false)}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {conv.unreadCount > 0 ? (
                            <span
                              className={`min-w-[18px] h-[18px] px-1 rounded-full text-white font-mono text-[10px] font-bold flex items-center justify-center ${
                                conv.isMuted ? 'bg-slate-400' : 'bg-[#EA580C]'
                              }`}
                            >
                              {conv.unreadCount}
                            </span>
                          ) : conv.isMarkedUnread ? (
                            <span
                              className={`w-2.5 h-2.5 rounded-full ${
                                conv.isMuted ? 'bg-slate-400' : 'bg-[#EA580C]'
                              }`}
                            />
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Active Chat Thread */}
        <section
          onTouchStart={threadSwipeHandlers.onTouchStart}
          onTouchEnd={threadSwipeHandlers.onTouchEnd}
          className={`flex flex-col min-h-0 h-full overflow-hidden bg-slate-50/50 ${
            conversationId ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!conversationId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center">
                <MessageCircle className="w-7 h-7" />
              </div>
              <h2 className="font-display font-bold text-slate-900 text-lg">Your Sports Inbox</h2>
              <p className="text-xs text-slate-500 max-w-sm">
                Message players, captains, academies, and tournament organizers in real time. Tap &amp; hold any chat or message for Instagram &amp; WhatsApp controls.
              </p>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700"
              >
                New Message
              </button>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="shrink-0 px-3 sm:px-4 py-2.5 sm:py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate('/messages')}
                    aria-label="Back to conversations"
                    className="md:hidden min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 shrink-0"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  {activeConv?.peer && (
                    <div
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setConvActionTarget(activeConv);
                      }}
                      onTouchStart={(e) => {
                        if (e.touches.length === 1) {
                          const t = e.touches[0];
                          startLongPress(t.clientX, t.clientY, () => setConvActionTarget(activeConv));
                        }
                      }}
                      onTouchMove={(e) => {
                        if (e.touches.length === 1) {
                          moveLongPress(e.touches[0].clientX, e.touches[0].clientY);
                        }
                      }}
                      onTouchEnd={clearLongPressTimer}
                      onTouchCancel={clearLongPressTimer}
                      className="flex items-center gap-2.5 min-w-0 select-none"
                    >
                      <Link
                        to={
                          activeConv.peer.username
                            ? `/u/${encodeURIComponent(activeConv.peer.username)}`
                            : `/users/${activeConv.peer.id}`
                        }
                        onClick={(e) => {
                          if (suppressNextClickRef.current) e.preventDefault();
                        }}
                        className="flex items-center gap-2.5 min-w-0"
                      >
                        <div className="relative shrink-0">
                          <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-sm font-bold flex items-center justify-center overflow-hidden">
                            {activeConv.peer.avatarUrl ? (
                              <img
                                src={resolveApiMediaUrl(activeConv.peer.avatarUrl)}
                                alt={activeConv.peer.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              activeConv.peer.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          {activeConv.peer.isOnline && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <span className="truncate">{activeConv.peer.name}</span>
                            {activeConv.isMuted && (
                              <BellOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {formatPresenceStatus(activeConv.peer, peerTyping)}
                          </p>
                        </div>
                      </Link>
                    </div>
                  )}
                </div>

                {activeConv?.peer && (
                  <div ref={headerMenuRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setHeaderMenuOpen((p) => !p)}
                      aria-label="Chat options"
                      className="min-h-[36px] min-w-[36px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {headerMenuOpen && (
                      <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-30 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => handleMuteActionClick(activeConv)}
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          {activeConv.isMuted ? (
                            <Bell className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : (
                            <BellOff className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span className="truncate">
                            {activeConv.isMuted
                              ? `Unmute (${formatMuteSummary(activeConv.mutedUntil)})`
                              : 'Mute Notifications'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleConvPref(
                              activeConv,
                              { isPinned: !activeConv.isPinned },
                              activeConv.isPinned ? 'Chat unpinned.' : 'Chat pinned.'
                            )
                          }
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          {activeConv.isPinned ? (
                            <PinOff className="w-4 h-4 text-slate-500" />
                          ) : (
                            <Pin className="w-4 h-4 text-slate-500" />
                          )}
                          <span>{activeConv.isPinned ? 'Unpin Chat' : 'Pin Chat'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleConvPref(
                              activeConv,
                              { isMarkedUnread: true },
                              'Marked as unread.'
                            )
                          }
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          <Mail className="w-4 h-4 text-slate-500" />
                          <span>Mark as Unread</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleConvPref(
                              activeConv,
                              { isArchived: !activeConv.isArchived },
                              activeConv.isArchived ? 'Chat unarchived.' : 'Chat archived.'
                            )
                          }
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          {activeConv.isArchived ? (
                            <ArchiveRestore className="w-4 h-4 text-slate-500" />
                          ) : (
                            <Archive className="w-4 h-4 text-slate-500" />
                          )}
                          <span>{activeConv.isArchived ? 'Unarchive Chat' : 'Archive Chat'}</span>
                        </button>
                        <Link
                          to={
                            activeConv.peer.username
                              ? `/u/${encodeURIComponent(activeConv.peer.username)}`
                              : `/users/${activeConv.peer.id}`
                          }
                          onClick={() => setHeaderMenuOpen(false)}
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          <User className="w-4 h-4 text-slate-500" />
                          <span>View Profile</span>
                        </Link>
                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => promptClearChat(activeConv)}
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          <Eraser className="w-4 h-4 text-slate-500" />
                          <span>Clear Chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => promptDeleteChat(activeConv)}
                          className="w-full px-3.5 py-2.5 text-left text-red-600 hover:bg-red-50 flex items-center gap-2.5"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete Chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setHeaderMenuOpen(false);
                            setReportTarget({
                              targetType: 'user',
                              targetId: activeConv.peer!.id,
                              label: 'User',
                            });
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-red-600 hover:bg-red-50 flex items-center gap-2.5"
                        >
                          <Flag className="w-4 h-4" />
                          <span>Report User</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => promptBlockPeer(activeConv)}
                          className="w-full px-3.5 py-2.5 text-left text-red-600 hover:bg-red-50 flex items-center gap-2.5"
                        >
                          <Ban className="w-4 h-4" />
                          <span>Block User</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Message Request Banner */}
              {activeConv?.isIncomingRequest && (
                <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-amber-900 font-medium">
                    <strong>{activeConv.peer?.name}</strong> wants to message you. Accept to move to your Inbox.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAcceptRequest}
                      className="px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={handleDeclineRequest}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="mx-4 mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              {/* Messages Feed */}
              <div
                ref={messagesListRef}
                onScroll={() => {
                  const el = messagesListRef.current;
                  if (!el) return;
                  const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                  stickToBottomRef.current = distanceFromBottom < 120;
                }}
                className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-3"
              >
                {loadingMsgs ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="w-6 h-6 animate-spin text-[#EA580C]" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-10">
                    Say hello to start chatting!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderUserId === customerUser.id;
                    const reactions = m.reactions || [];
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setMsgActionTarget(m);
                          }}
                          onTouchStart={(e) => {
                            if (e.touches.length === 1) {
                              const t = e.touches[0];
                              startLongPress(t.clientX, t.clientY, () => setMsgActionTarget(m));
                            }
                          }}
                          onTouchMove={(e) => {
                            if (e.touches.length === 1) {
                              moveLongPress(e.touches[0].clientX, e.touches[0].clientY);
                            }
                          }}
                          onTouchEnd={clearLongPressTimer}
                          onTouchCancel={clearLongPressTimer}
                          className={`max-w-[82%] sm:max-w-[70%] rounded-2xl overflow-hidden shadow-xs select-none transition ${
                            isMine
                              ? 'bg-slate-900 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                          }`}
                        >
                          {m.replyTo && (
                            <div
                              className={`mx-2.5 mt-2 px-2.5 py-1.5 rounded-lg border-l-2 border-[#EA580C] text-[11px] ${
                                isMine ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              <p className="font-bold truncate">{m.replyTo.senderName}</p>
                              <p className="truncate opacity-85">{m.replyTo.text}</p>
                            </div>
                          )}

                          {m.messageType === 'image' && m.mediaUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                setLightboxUrl(m.mediaUrl || null);
                              }}
                              aria-label="View full photo"
                              className="block w-full bg-black/10"
                            >
                              <img
                                src={resolveApiMediaUrl(m.mediaUrl)}
                                alt="Chat photo"
                                referrerPolicy="no-referrer"
                                onLoad={() => {
                                  if (stickToBottomRef.current) scrollToLatestMessage(true);
                                }}
                                className="max-h-72 w-full object-cover"
                              />
                            </button>
                          )}
                          {m.messageType === 'video' && m.mediaUrl && (
                            <ShortVideoPlayer
                              src={resolveApiMediaUrl(m.mediaUrl)}
                              poster={m.thumbnailUrl ? resolveApiMediaUrl(m.thumbnailUrl) : undefined}
                              durationSeconds={m.durationSeconds}
                              autoPlayWhenVisible={false}
                              className="w-64 sm:w-72 aspect-video"
                            />
                          )}
                          {m.text && (
                            <p className="px-3.5 py-2 text-sm whitespace-pre-wrap break-words">
                              {m.text}
                            </p>
                          )}
                          <div
                            className={`px-3 pb-1.5 flex items-center justify-end gap-1.5 text-[10px] ${
                              isMine ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            <span>{formatShortTime(m.createdAt)}</span>
                            {isMine &&
                              (m.seenAt ? (
                                <CheckCheck className="w-3.5 h-3.5 text-sky-400" />
                              ) : m.deliveredAt ? (
                                <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-slate-400" />
                              ))}
                          </div>
                        </div>

                        {reactions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setMsgActionTarget(m)}
                            className="-mt-2 mx-2 px-2 py-0.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs flex items-center gap-1 z-10"
                          >
                            {Array.from(new Set(reactions.map((r) => r.emoji))).map((em) => (
                              <span key={em}>{em}</span>
                            ))}
                            {reactions.length > 1 && (
                              <span className="text-[10px] font-bold text-slate-600">
                                {reactions.length}
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer (with Reply Preview + soft keyboard lock) */}
              <div className="shrink-0 bg-white border-t border-slate-200 pb-[max(10px,env(safe-area-inset-bottom))]">
                {replyingTo && (
                  <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0 border-l-2 border-[#EA580C] pl-2.5">
                      <p className="text-[11px] font-bold text-[#EA580C]">
                        Replying to{' '}
                        {replyingTo.senderUserId === customerUser.id
                          ? 'yourself'
                          : activeConv?.peer?.name || 'Athlete'}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {replyingTo.text ||
                          (replyingTo.messageType === 'image' ? 'Photo' : 'Short video')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      aria-label="Cancel reply"
                      className="p-1 rounded-lg text-slate-500 hover:bg-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleSendText}
                  className="px-3 pt-2.5 flex items-center gap-2"
                >
                  <label
                    title="Send photo"
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <ImagePlus className="w-4 h-4 text-[#EA580C]" />
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingMedia}
                      onChange={(e) => handleSendMedia(e, 'image')}
                      className="hidden"
                    />
                  </label>

                  <label
                    title="Send short video (≤ 15s)"
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Film className="w-4 h-4 text-[#EA580C]" />
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      disabled={uploadingMedia}
                      onChange={(e) => handleSendMedia(e, 'video')}
                      className="hidden"
                    />
                  </label>

                  <input
                    ref={textInputRef}
                    type="text"
                    value={textInput}
                    onChange={(e) => {
                      setTextInput(e.target.value);
                      emitTyping(true);
                      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
                      typingTimerRef.current = window.setTimeout(() => emitTyping(false), 1600);
                    }}
                    maxLength={2000}
                    placeholder={uploadingMedia ? 'Uploading media...' : 'Message...'}
                    disabled={uploadingMedia}
                    className="flex-1 min-h-[42px] px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                  />

                  <button
                    type="submit"
                    disabled={sending || uploadingMedia || !textInput.trim()}
                    aria-label="Send message"
                    className="min-h-[42px] min-w-[44px] px-3.5 rounded-xl bg-[#EA580C] text-white font-bold inline-flex items-center justify-center hover:bg-orange-700 disabled:opacity-50"
                  >
                    {sending || uploadingMedia ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Tap-and-Hold Message Action Sheet (Instagram + WhatsApp style) */}
      {msgActionTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMsgActionTarget(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div className="w-full max-w-sm space-y-2.5 safe-pb">
            {/* Emoji Reaction Strip */}
            <div className="bg-white rounded-2xl border border-slate-200 px-3 py-2.5 shadow-xl flex items-center justify-between gap-1">
              {QUICK_REACTIONS.map((emoji) => {
                const isMineReacted = (msgActionTarget.reactions || []).some(
                  (r) => r.userId === customerUser.id && r.emoji === emoji
                );
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleReactMessage(msgActionTarget, emoji)}
                    className={`w-10 h-10 rounded-full text-xl flex items-center justify-center transition active:scale-90 ${
                      isMineReacted ? 'bg-orange-100 ring-2 ring-[#EA580C]' : 'hover:bg-slate-100'
                    }`}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>

            {/* Message Actions */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-sm font-semibold">
              <button
                type="button"
                onClick={() => {
                  const target = msgActionTarget;
                  setMsgActionTarget(null);
                  setReplyingTo(target);
                  window.setTimeout(() => textInputRef.current?.focus(), 60);
                }}
                className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
              >
                <Reply className="w-4 h-4 text-slate-500" />
                <span>Reply</span>
              </button>

              {msgActionTarget.text && (
                <button
                  type="button"
                  onClick={() => {
                    const text = msgActionTarget.text;
                    setMsgActionTarget(null);
                    navigator.clipboard?.writeText(text).catch(() => {});
                    showToast('Message copied.');
                  }}
                  className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
                >
                  <Copy className="w-4 h-4 text-slate-500" />
                  <span>Copy Text</span>
                </button>
              )}

              {msgActionTarget.senderUserId === customerUser.id ? (
                <>
                  <button
                    type="button"
                    onClick={() => promptDeleteMessage(msgActionTarget, 'everyone')}
                    className="w-full min-h-[46px] px-4 text-left text-red-600 font-bold hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Permanently (Unsend)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => promptDeleteMessage(msgActionTarget, 'me')}
                    className="w-full min-h-[46px] px-4 text-left text-slate-700 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
                  >
                    <Trash2 className="w-4 h-4 text-slate-400" />
                    <span>Delete for Me</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => promptDeleteMessage(msgActionTarget, 'me')}
                    className="w-full min-h-[46px] px-4 text-left text-red-600 font-bold hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete for Me</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = msgActionTarget;
                      setMsgActionTarget(null);
                      setReportTarget({
                        targetType: 'direct_message',
                        targetId: target.id,
                        label: 'Message',
                      });
                    }}
                    className="w-full min-h-[46px] px-4 text-left text-red-600 hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Report Message</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setMsgActionTarget(null)}
                className="w-full min-h-[46px] px-4 text-center text-slate-500 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tap-and-Hold Conversation / User Action Sheet (WhatsApp + Instagram style) */}
      {convActionTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setConvActionTarget(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-sm font-semibold safe-pb">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-sm font-bold flex items-center justify-center overflow-hidden shrink-0">
                {convActionTarget.peer?.avatarUrl ? (
                  <img
                    src={resolveApiMediaUrl(convActionTarget.peer.avatarUrl)}
                    alt={convActionTarget.peer.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (convActionTarget.peer?.name || 'U').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">
                  {convActionTarget.peer?.name || 'Athlete'}
                </p>
                {convActionTarget.peer?.username && (
                  <p className="text-xs font-mono text-slate-500 truncate">
                    @{convActionTarget.peer.username}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleMuteActionClick(convActionTarget)}
              className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
            >
              {convActionTarget.isMuted ? (
                <Bell className="w-4 h-4 text-slate-500" />
              ) : (
                <BellOff className="w-4 h-4 text-slate-500" />
              )}
              <span>
                {convActionTarget.isMuted
                  ? `Unmute Notifications (${formatMuteSummary(convActionTarget.mutedUntil)})`
                  : 'Mute Notifications'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleToggleConvPref(
                  convActionTarget,
                  { isPinned: !convActionTarget.isPinned },
                  convActionTarget.isPinned ? 'Chat unpinned.' : 'Chat pinned.'
                )
              }
              className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
            >
              {convActionTarget.isPinned ? (
                <PinOff className="w-4 h-4 text-slate-500" />
              ) : (
                <Pin className="w-4 h-4 text-slate-500" />
              )}
              <span>{convActionTarget.isPinned ? 'Unpin Chat' : 'Pin Chat'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const willMarkUnread = !(
                  convActionTarget.unreadCount > 0 || convActionTarget.isMarkedUnread
                );
                handleToggleConvPref(
                  convActionTarget,
                  { isMarkedUnread: willMarkUnread },
                  willMarkUnread ? 'Marked as unread.' : 'Marked as read.'
                );
              }}
              className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
            >
              {convActionTarget.unreadCount > 0 || convActionTarget.isMarkedUnread ? (
                <MailOpen className="w-4 h-4 text-slate-500" />
              ) : (
                <Mail className="w-4 h-4 text-slate-500" />
              )}
              <span>
                {convActionTarget.unreadCount > 0 || convActionTarget.isMarkedUnread
                  ? 'Mark as Read'
                  : 'Mark as Unread'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleToggleConvPref(
                  convActionTarget,
                  { isArchived: !convActionTarget.isArchived },
                  convActionTarget.isArchived ? 'Chat unarchived.' : 'Chat archived.'
                )
              }
              className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
            >
              {convActionTarget.isArchived ? (
                <ArchiveRestore className="w-4 h-4 text-slate-500" />
              ) : (
                <Archive className="w-4 h-4 text-slate-500" />
              )}
              <span>{convActionTarget.isArchived ? 'Unarchive Chat' : 'Archive Chat'}</span>
            </button>

            {convActionTarget.peer && (
              <Link
                to={
                  convActionTarget.peer.username
                    ? `/u/${encodeURIComponent(convActionTarget.peer.username)}`
                    : `/users/${convActionTarget.peer.id}`
                }
                onClick={() => setConvActionTarget(null)}
                className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
              >
                <User className="w-4 h-4 text-slate-500" />
                <span>View Profile</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => promptClearChat(convActionTarget)}
              className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
            >
              <Eraser className="w-4 h-4 text-slate-500" />
              <span>Clear Chat</span>
            </button>

            <button
              type="button"
              onClick={() => promptDeleteChat(convActionTarget)}
              className="w-full min-h-[46px] px-4 text-left text-red-600 font-bold hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Chat</span>
            </button>

            {convActionTarget.peer && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const peerId = convActionTarget.peer!.id;
                    setConvActionTarget(null);
                    setReportTarget({
                      targetType: 'user',
                      targetId: peerId,
                      label: 'User',
                    });
                  }}
                  className="w-full min-h-[46px] px-4 text-left text-red-600 hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
                >
                  <Flag className="w-4 h-4" />
                  <span>Report User</span>
                </button>
                <button
                  type="button"
                  onClick={() => promptBlockPeer(convActionTarget)}
                  className="w-full min-h-[46px] px-4 text-left text-red-600 hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
                >
                  <Ban className="w-4 h-4" />
                  <span>Block User</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setConvActionTarget(null)}
              className="w-full min-h-[46px] px-4 text-center text-slate-500 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp-style Mute Duration Picker */}
      {mutePickerTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMutePickerTarget(null);
          }}
          className="fixed inset-0 z-[55] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-sm font-semibold">
            <div className="px-4 py-3.5 border-b border-slate-100">
              <p className="font-display font-bold text-slate-900">
                Mute {mutePickerTarget.peer?.name || 'Chat'}
              </p>
              <p className="text-xs font-normal text-slate-500 mt-0.5">
                Choose how long to mute notifications for this chat.
              </p>
            </div>
            {(
              [
                { id: '8h', label: '8 Hours', msg: 'Muted for 8 hours.' },
                { id: '1w', label: '1 Week', msg: 'Muted for 1 week.' },
                { id: 'always', label: 'Always (Until I change it)', msg: 'Muted until you unmute.' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  handleToggleConvPref(
                    mutePickerTarget,
                    { muteDuration: opt.id },
                    opt.msg
                  )
                }
                className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-orange-50/60 border-b border-slate-100 flex items-center justify-between"
              >
                <span>{opt.label}</span>
                <BellOff className="w-4 h-4 text-slate-400" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMutePickerTarget(null)}
              className="w-full min-h-[46px] px-4 text-center text-slate-500 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !confirmBusy) setConfirmDialog(null);
          }}
          className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900 text-base">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1">{confirmDialog.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  } catch (err) {
                    showToast(extractApiError(err, 'Action failed.'));
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 inline-flex items-center gap-1.5"
              >
                {confirmBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmDialog.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Chat Search Modal */}
      {newChatOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewChatOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[80vh] flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">New Direct Message</h3>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-100">
              <input
                type="text"
                autoFocus
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name or @username..."
                className="w-full min-h-[40px] px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {searchingUsers ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
                </div>
              ) : userResults.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No members matched. Try another name or @username.
                </p>
              ) : (
                userResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={async () => {
                      setNewChatOpen(false);
                      try {
                        const conv = await communityService.openDirectConversation(u.id);
                        navigate(`/messages/${encodeURIComponent(conv.id)}`);
                      } catch (err) {
                        setError(extractApiError(err, 'Unable to start conversation.'));
                      }
                    }}
                    className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
                        {u.avatarUrl ? (
                          <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" />
                        ) : (
                          u.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{u.name}</p>
                        {u.username && (
                          <p className="text-xs font-mono text-slate-500 truncate">@{u.username}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#EA580C] shrink-0">Chat</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ReportContentModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitted={(msg) => showToast(msg)}
      />

      <ImageCropEditModal
        open={Boolean(pendingImageFile)}
        file={pendingImageFile}
        title="Crop & Edit Chat Photo"
        defaultAspect="original"
        allowAspectSwitch
        onCancel={() => setPendingImageFile(null)}
        onSkipOriginal={(orig) => {
          setPendingImageFile(null);
          uploadAndSendChatMedia(orig, 'image');
        }}
        onApply={(edited) => {
          setPendingImageFile(null);
          uploadAndSendChatMedia(edited, 'image');
        }}
      />

      <VideoTrimmerModal
        open={Boolean(pendingVideoFile)}
        file={pendingVideoFile}
        maxDurationSeconds={15}
        title="Trim Video Clip for Chat (Max 15s)"
        onCancel={() => setPendingVideoFile(null)}
        onApply={(trimmed, dur) => {
          setPendingVideoFile(null);
          uploadAndSendChatMedia(trimmed, 'video', dur);
        }}
      />

      <MediaLightboxModal
        open={Boolean(lightboxUrl)}
        items={lightboxUrl ? [{ url: lightboxUrl }] : []}
        title={activeConv?.peer?.name || 'Chat Photo'}
        onClose={() => setLightboxUrl(null)}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

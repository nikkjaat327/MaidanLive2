import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  Film,
  Flag,
  ImagePlus,
  Loader2,
  MessageCircle,
  Search,
  Send,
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
import { authService } from '../../services/auth/authService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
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

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function MessagesPage() {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { customerUser, customerLoading } = useAuth();

  const [tab, setTab] = useState<'inbox' | 'requests'>('inbox');
  const [searchTerm, setSearchTerm] = useState('');
  const [conversations, setConversations] = useState<DirectConversationItem[]>([]);
  const [requestCount, setRequestCount] = useState(0);
  const [loadingConvs, setLoadingConvs] = useState(true);

  const [activeConv, setActiveConv] = useState<DirectConversationItem | null>(null);
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);

  const [textInput, setTextInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesListRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);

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
      setActiveConv(null);
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoadingMsgs(true);
    setError(null);
    setPeerTyping(false);

    communityService
      .getConversationMessages(conversationId)
      .then((res) => {
        if (cancelled) return;
        setActiveConv(res.conversation);
        setMessages(res.messages || []);
        communityService.markConversationSeen(conversationId).catch(() => {});
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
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

  useEffect(() => {
    if (messagesListRef.current) {
      messagesListRef.current.scrollTop = messagesListRef.current.scrollHeight;
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, peerTyping]);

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
      lastMessageText?: string;
      lastMessageType?: 'text' | 'image' | 'video';
      lastMessageAt?: string;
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
              ? { ...m, seenAt: payload.seenAt || new Date().toISOString(), deliveredAt: m.deliveredAt || payload.seenAt || new Date().toISOString() }
              : m
          )
        );
      }
    };

    const onPresence = (payload: { userId?: string; isOnline?: boolean }) => {
      if (!payload?.userId) return;
      setConversations((prev) =>
        prev.map((c) =>
          c.peer && c.peer.id === payload.userId
            ? { ...c, peer: { ...c.peer, isOnline: Boolean(payload.isOnline) } }
            : c
        )
      );
      setActiveConv((prev) =>
        prev && prev.peer && prev.peer.id === payload.userId
          ? { ...prev, peer: { ...prev.peer, isOnline: Boolean(payload.isOnline) } }
          : prev
      );
    };

    socket.on('dm:message', onDmMessage);
    socket.on('dm:typing', onDmTyping);
    socket.on('dm:seen', onDmSeen);
    socket.on('dm:presence', onPresence);

    return () => {
      if (conversationId) socket.emit('dm:leave', { conversationId });
      socket.off('dm:message', onDmMessage);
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

  function emitTyping(isTyping: boolean) {
    if (!conversationId) return;
    getSocketClient().emit('dm:typing', { conversationId, isTyping });
  }

  async function handleSendText(e: React.FormEvent) {
    e.preventDefault();
    if (!conversationId || !textInput.trim() || sending) return;
    const textToSend = textInput.trim();
    setTextInput('');
    emitTyping(false);
    setSending(true);
    setError(null);
    try {
      const msg = await communityService.sendDirectMessage(conversationId, {
        messageType: 'text',
        text: textToSend,
      });
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      loadConversations();
    } catch (err) {
      setError(extractApiError(err, 'Failed to send message.'));
      setTextInput(textToSend);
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
      });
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

  async function handleBlockPeer() {
    if (!activeConv?.peer) return;
    try {
      await communityService.toggleBlockUser(activeConv.peer.id);
      navigate('/messages', { replace: true });
      loadConversations();
    } catch (err) {
      setError(extractApiError(err, 'Failed to block user.'));
    }
  }

  const isMobileViewport = viewportMetrics.width < 768;
  const mobileThreadHeight = Math.max(300, Math.round(viewportMetrics.height - 56));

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

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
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
                  {tab === 'requests' ? 'No pending message requests' : 'No conversations yet'}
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
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => navigate(`/messages/${encodeURIComponent(conv.id)}`)}
                    className={`w-full text-left p-3.5 flex items-center gap-3 transition ${
                      isSelected ? 'bg-orange-50/70' : 'hover:bg-slate-50'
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
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {conv.peer?.name || 'Athlete'}
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatShortTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p
                          className={`text-xs truncate ${
                            conv.unreadCount > 0 ? 'font-bold text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {conv.lastMessageText ||
                            (conv.peer?.username ? `@${conv.peer.username}` : 'Tap to chat')}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Active Chat Thread */}
        <section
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
                Message players, captains, academies, and tournament organizers in real time. Share match photos and ≤ 15s short clips.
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
              {/* Thread Header (pinned cleanly above scrolling message list) */}
              <div className="shrink-0 px-4 py-2.5 sm:py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate('/messages')}
                    aria-label="Back to conversations"
                    className="md:hidden min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  {activeConv?.peer && (
                    <Link
                      to={
                        activeConv.peer.username
                          ? `/u/${encodeURIComponent(activeConv.peer.username)}`
                          : `/users/${activeConv.peer.id}`
                      }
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
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {activeConv.peer.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {peerTyping
                            ? 'Typing...'
                            : activeConv.peer.isOnline
                              ? 'Online'
                              : activeConv.peer.username
                                ? `@${activeConv.peer.username}`
                                : 'Offline'}
                        </p>
                      </div>
                    </Link>
                  )}
                </div>

                {activeConv?.peer && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          targetType: 'user',
                          targetId: activeConv.peer!.id,
                          label: 'User',
                        })
                      }
                      title="Report user"
                      className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Report</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleBlockPeer}
                      title="Block this user"
                      className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-red-600 hover:bg-red-50 inline-flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Block</span>
                    </button>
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
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] rounded-2xl overflow-hidden shadow-xs ${
                            isMine
                              ? 'bg-slate-900 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                          }`}
                        >
                          {m.messageType === 'image' && m.mediaUrl && (
                            <button
                              type="button"
                              onClick={() => setLightboxUrl(m.mediaUrl || null)}
                              aria-label="View full photo"
                              className="block w-full bg-black/10"
                            >
                              <img
                                src={resolveApiMediaUrl(m.mediaUrl)}
                                alt="Chat photo"
                                referrerPolicy="no-referrer"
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
                            {!isMine && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReportTarget({
                                    targetType: 'direct_message',
                                    targetId: m.id,
                                    label: 'Message',
                                  })
                                }
                                title="Report message"
                                aria-label="Report message"
                                className="hover:text-red-600 p-0.5 rounded"
                              >
                                <Flag className="w-3 h-3" />
                              </button>
                            )}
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
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer (locked cleanly above soft keyboard) */}
              <form
                onSubmit={handleSendText}
                className="shrink-0 px-3 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] bg-white border-t border-slate-200 flex items-center gap-2"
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
            </>
          )}
        </section>
      </div>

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
    </div>
  );
}

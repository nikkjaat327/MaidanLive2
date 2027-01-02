import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { useQueryClient } from '@tanstack/react-query';
import { scrollTabIntoSmartView } from '../../utils/smartTabScroll.ts';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  AtSign,
  BadgeCheck,
  Ban,
  Bell,
  BellOff,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  Copy,
  CopyPlus,
  Crown,
  Eraser,
  FileText,
  Film,
  Flag,
  Heart,
  Image as ImageIcon,
  Info,
  Link2,
  Loader2,
  LogOut,
  Mail,
  MailOpen,
  MapPin,
  MessageCircle,
  Mic,
  MoreVertical,
  Palette,
  Pause,
  Phone,
  Pin,
  PinOff,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Reply,
  RotateCcw,
  Search,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  SmilePlus,
  Trash2,
  Trophy,
  User,
  UserPlus,
  Users,
  Video as VideoIcon,
  X,
} from 'lucide-react';
import {
  communityService,
  type DirectConversationItem,
  type DirectMessageInfoResponse,
  type DirectMessageItem,
  type DirectMessageReactionItem,
  type FollowUserItem,
  type GroupInvitePayload,
  type HuddleGroup,
  type HuddleItem,
  type HuddleMentionPayload,
  type SharedAcademyPayload,
  type SharedHuddlePayload,
  type SharedMatchPayload,
  type SharedPlayerPayload,
  type SharedPostPayload,
  type SharedReelPayload,
  type SharedTournamentPayload,
} from '../../services/community/communityService.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useUndoToast } from '../../context/UndoToastContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAuth } from '../../hooks/useAuth.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { useHorizontalSwipe } from '../../hooks/useHorizontalSwipe.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { authService } from '../../services/auth/authService.ts';
import { getSocketClient, retainDmPresenceRoom } from '../../services/socket/socketClient.ts';
import {
  deriveVideoPosterUrl,
  extractVideoPosterBlob,
  getVideoDurationSeconds,
  normalizeImageFileForUpload,
  resolveVideoPosterUrl,
} from '../../utils/mediaProcessing.ts';
import { ShortVideoPlayer } from '../../components/community/ShortVideoPlayer.tsx';
import { ImageCropEditModal } from '../../components/community/ImageCropEditModal.tsx';
import { VideoTrimmerModal } from '../../components/community/VideoTrimmerModal.tsx';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
import { HuddleViewerModal } from '../../components/community/HuddleViewerModal.tsx';
import {
  CreateHuddleModal,
  type HuddleReshareSource,
} from '../../components/community/CreateHuddleModal.tsx';
import { PostViewerModal } from '../../components/community/PostViewerModal.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import { ChatQuickStrip } from '../../components/messages/ChatQuickStrip.tsx';
import {
  ChatInviteBanner,
  type ChatInviteBannerItem,
} from '../../components/messages/ChatInviteBanner.tsx';
import { ChatWaveformAudio } from '../../components/messages/ChatWaveformAudio.tsx';
import { ChatAttachmentTray } from '../../components/messages/ChatAttachmentTray.tsx';
import {
  ChatWallpaperModal,
  getChatWallpaperLayers,
  readChatWallpaperConfig,
  writeChatWallpaperConfig,
  type ChatWallpaperConfig,
} from '../../components/messages/ChatWallpaperModal.tsx';
import { MessageReactionsModal } from '../../components/messages/MessageReactionsModal.tsx';
import { MessageInfoModal } from '../../components/messages/MessageInfoModal.tsx';
import {
  preloadChatMessagesImages,
  preloadOptimizedImage,
} from '../../utils/chatImagePreloader.ts';
import { AppImage } from '../../components/common/AppImage.tsx';
import { VideoThumbnail } from '../../components/common/VideoThumbnail.tsx';
import { buildGroupInviteUrl } from '../../utils/shareUrl.ts';
import {
  ReportContentModal,
  type ReportTargetSpec,
} from '../../components/community/ReportContentModal.tsx';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import {
  useConversationMessagesQuery,
  useConversationsListQuery,
  useHuddlesQuery,
} from '../../hooks/queries/useCommunityQueries.ts';
import { useTournamentsListQuery } from '../../hooks/queries/useTournamentsQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { hapticLight } from '../../utils/haptics.ts';
import {
  markOwnHuddleSeenLocally,
  markOwnHuddleUnseenLocally,
} from '../../utils/huddleSeen.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import {
  isNativeAndroid,
  requestPermission,
} from '../../services/native/permissionService.ts';

function reconcileIncomingMessage(
  prev: DirectMessageItem[],
  incoming: DirectMessageItem
): DirectMessageItem[] {
  const existingRealIdx = prev.findIndex((m) => m.id === incoming.id);
  if (existingRealIdx !== -1) {
    const updated = [...prev];
    updated[existingRealIdx] = {
      ...prev[existingRealIdx],
      ...incoming,
      _optimisticStatus: undefined,
      _optimisticError: undefined,
    };
    return updated;
  }

  if (incoming.clientTempId) {
    const tempIdx = prev.findIndex(
      (m) => m.clientTempId === incoming.clientTempId || m.id === incoming.clientTempId
    );
    if (tempIdx !== -1) {
      const updated = [...prev];
      updated[tempIdx] = {
        ...incoming,
        _optimisticStatus: undefined,
        _optimisticError: undefined,
      };
      return updated;
    }
  }

  return [...prev, incoming];
}

function makeClientTempId(): string {
  return `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

type ConversationMessagesCache = Awaited<
  ReturnType<typeof communityService.getConversationMessages>
>;

const HUDDLE_CARD_BG_MAP: Record<string, string> = {
  ember: 'bg-gradient-to-br from-[#EA580C] via-orange-600 to-amber-500',
  navy: 'bg-gradient-to-br from-slate-950 via-slate-900 to-sky-900',
  turf: 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500',
  plum: 'bg-gradient-to-br from-rose-700 via-fuchsia-800 to-slate-900',
};

const QUICK_REACTIONS = ['❤️', '😂', '😮', '😢', '🙏', '👍'];

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatConversationListTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yestStart = todayStart - 86_400_000;
  const weekStart = todayStart - 6 * 86_400_000;
  const targetMs = d.getTime();
  if (targetMs >= todayStart) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  if (targetMs >= yestStart) {
    return 'Yesterday';
  }
  if (targetMs >= weekStart) {
    return d.toLocaleDateString(undefined, { weekday: 'short' });
  }
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function isTournamentConversation(conv: DirectConversationItem): boolean {
  if (conv.lastMessageType === 'shared_tournament' || conv.lastMessageType === 'shared_match') {
    return true;
  }
  const haystack = [
    conv.group?.name || '',
    conv.group?.description || '',
    conv.lastMessageText || '',
  ]
    .join(' ')
    .toLowerCase();
  return /\b(tournament|cup|league|trophy|championship|premier|series|knockout)\b/i.test(haystack);
}

function getLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function formatDateSeparator(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yestKey = `${yest.getFullYear()}-${yest.getMonth()}-${yest.getDate()}`;
  const targetKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  if (targetKey === todayKey) return 'Today';
  if (targetKey === yestKey) return 'Yesterday';
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

function formatDurationMmSs(seconds?: number | null): string {
  const total = Math.max(0, Math.round(Number(seconds || 0)));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const MAX_VOICE_SECONDS = 60;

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
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const { language } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';

  type ChatFilterPill = 'all' | 'direct' | 'teams' | 'tournaments' | 'requests' | 'archived';
  const [filterPill, setFilterPill] = useState<ChatFilterPill>('all');
  const tab: 'inbox' | 'groups' | 'requests' | 'archived' =
    filterPill === 'requests' ? 'requests' : filterPill === 'archived' ? 'archived' : 'inbox';

  const [searchTerm, setSearchTerm] = useState('');
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [sidebarMenuOpen, setSidebarMenuOpen] = useState(false);
  const [createHuddleOpen, setCreateHuddleOpen] = useState(false);
  const [reshareHuddleSource, setReshareHuddleSource] = useState<HuddleReshareSource | null>(null);
  const [loadingReshareHuddleId, setLoadingReshareHuddleId] = useState<string | null>(null);
  const [dismissedBannerIds, setDismissedBannerIds] = useState<string[]>([]);

  const conversationsQuery = useConversationsListQuery(
    tab,
    searchTerm,
    Boolean(customerUser)
  );
  const requestsPreviewQuery = useConversationsListQuery(
    'requests',
    '',
    Boolean(customerUser)
  );
  const huddlesQuery = useHuddlesQuery(Boolean(customerUser));
  const tournamentsPreviewQuery = useTournamentsListQuery(
    { publishedOnly: true },
    Boolean(customerUser)
  );
  const threadQuery = useConversationMessagesQuery(
    conversationId,
    Boolean(customerUser && conversationId)
  );

  const [conversations, setConversations] = useState<DirectConversationItem[]>(
    () => conversationsQuery.data?.conversations ?? []
  );
  const [groupCount, setGroupCount] = useState(
    () => conversationsQuery.data?.groupCount ?? 0
  );
  const [requestCount, setRequestCount] = useState(
    () => conversationsQuery.data?.requestCount ?? 0
  );
  const [archivedCount, setArchivedCount] = useState(
    () => conversationsQuery.data?.archivedCount ?? 0
  );
  const [loadingConvs, setLoadingConvs] = useState(
    () => Boolean(customerUser) && !conversationsQuery.data
  );

  const [activeConv, setActiveConv] = useState<DirectConversationItem | null>(
    () => threadQuery.data?.conversation ?? null
  );
  const [messages, setMessages] = useState<DirectMessageItem[]>(
    () => threadQuery.data?.messages ?? []
  );
  const [loadingMsgs, setLoadingMsgs] = useState(
    () => Boolean(conversationId && customerUser && !threadQuery.data)
  );
  const [peerTyping, setPeerTyping] = useState(false);
  const [typingUserName, setTypingUserName] = useState<string | null>(null);

  useScrollRestoration(`messages-list-${tab}`, {
    ready: !conversationId && !loadingConvs,
  });

  const [textInput, setTextInput] = useState('');
  const [replyingTo, setReplyingTo] = useState<DirectMessageItem | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [unreadNewMsgsCount, setUnreadNewMsgsCount] = useState(0);
  const [swipeReplyOffset, setSwipeReplyOffset] = useState<{ id: string; dx: number } | null>(null);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const pendingSendPayloadsRef = useRef<
    Map<string, Parameters<typeof communityService.sendDirectMessage>[1]>
  >(new Map());
  const bubbleSwipeRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    triggered: boolean;
    lockedAxis: 'x' | 'y' | null;
  } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);
  const sendRecordedAudioRef = useRef(false);

  const [pendingImageFile, setPendingImageFile] = useState<File | null>(null);
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [viewingHuddleGroup, setViewingHuddleGroup] = useState<HuddleGroup | null>(null);
  const [viewingHuddleItemId, setViewingHuddleItemId] = useState<string | null>(null);
  const [openingHuddleId, setOpeningHuddleId] = useState<string | null>(null);
  const [viewingPostId, setViewingPostId] = useState<string | null>(null);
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

  // Create Group & Group Info / Settings modals
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [groupNameInput, setGroupNameInput] = useState('');
  const [groupDescInput, setGroupDescInput] = useState('');
  const [groupAvatarUrl, setGroupAvatarUrl] = useState('');
  const [groupAvatarUploading, setGroupAvatarUploading] = useState(false);
  const [groupUserQuery, setGroupUserQuery] = useState('');
  const [groupUserResults, setGroupUserResults] = useState<FollowUserItem[]>([]);
  const [searchingGroupUsers, setSearchingGroupUsers] = useState(false);
  const [selectedInvitees, setSelectedInvitees] = useState<FollowUserItem[]>([]);
  const [newGroupRequireApproval, setNewGroupRequireApproval] = useState(false);
  const [newGroupAdminsOnlySend, setNewGroupAdminsOnlySend] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);

  const [groupInfoOpen, setGroupInfoOpen] = useState(false);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');
  const [editGroupAvatarUrl, setEditGroupAvatarUrl] = useState('');
  const [savingGroupInfo, setSavingGroupInfo] = useState(false);
  const [editingGroupAvatarUploading, setEditingGroupAvatarUploading] = useState(false);
  const [addGroupMembersOpen, setAddGroupMembersOpen] = useState(false);
  const [addMemberQuery, setAddMemberQuery] = useState('');
  const [addMemberResults, setAddMemberResults] = useState<FollowUserItem[]>([]);
  const [searchingAddMembers, setSearchingAddMembers] = useState(false);
  const [selectedAddUsers, setSelectedAddUsers] = useState<FollowUserItem[]>([]);
  const [addingMembersBusy, setAddingMembersBusy] = useState(false);
  const [groupInviteShareOpen, setGroupInviteShareOpen] = useState(false);
  const [groupActionBusy, setGroupActionBusy] = useState<Record<string, boolean>>({});
  const [copiedGroupLink, setCopiedGroupLink] = useState(false);

  // WhatsApp / Instagram tap-and-hold & 3-dot menus
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [convActionTarget, setConvActionTarget] = useState<DirectConversationItem | null>(null);
  const [mutePickerTarget, setMutePickerTarget] = useState<DirectConversationItem | null>(null);
  const [msgActionTarget, setMsgActionTarget] = useState<DirectMessageItem | null>(null);
  const [reactionDetailsMsgId, setReactionDetailsMsgId] = useState<string | null>(null);
  const [messageInfoTarget, setMessageInfoTarget] = useState<DirectMessageItem | null>(null);
  const [messageInfoData, setMessageInfoData] = useState<DirectMessageInfoResponse | null>(null);
  const [messageInfoLoading, setMessageInfoLoading] = useState(false);
  const [messageInfoError, setMessageInfoError] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [, setPresenceTick] = useState(0);
  const prefetchedConvIdsRef = useRef<Set<string>>(new Set());

  // WhatsApp-style wallpaper (custom photo + transparency), attachment tray, sticky scroll date & unread divider
  const [chatWallpaperConfig, setChatWallpaperConfig] = useState<ChatWallpaperConfig>(() =>
    readChatWallpaperConfig(customerUser?.id)
  );
  const [wallpaperModalOpen, setWallpaperModalOpen] = useState(false);
  const [attachTrayOpen, setAttachTrayOpen] = useState(false);
  const [activeStickyDate, setActiveStickyDate] = useState<string | null>(null);
  const [unreadDividerInfo, setUnreadDividerInfo] = useState<{
    firstUnreadId: string;
    count: number;
  } | null>(null);

  const headerMenuRef = useRef<HTMLDivElement>(null);
  const sidebarMenuRef = useRef<HTMLDivElement>(null);
  const sidebarSearchInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesListRef = useRef<HTMLDivElement>(null);
  const initialThreadScrollPendingRef = useRef(false);
  const stickToBottomRef = useRef(true);
  const textInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const stickyDateHideTimerRef = useRef<number | null>(null);
  const capturedUnreadForConvRef = useRef<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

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
  useOutsideClick(sidebarMenuRef, sidebarMenuOpen, () => setSidebarMenuOpen(false));

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2400);
  }

  // Keep chat wallpaper synced to active user scope
  useEffect(() => {
    setChatWallpaperConfig(readChatWallpaperConfig(customerUser?.id));
  }, [customerUser?.id]);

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
        createGroupOpen ||
        groupInfoOpen ||
        addGroupMembersOpen ||
        groupInviteShareOpen ||
        viewingPostId ||
        reportTarget ||
        lightboxUrl ||
        convActionTarget ||
        mutePickerTarget ||
        msgActionTarget ||
        confirmDialog ||
        headerMenuOpen ||
        sidebarMenuOpen ||
        createHuddleOpen ||
        wallpaperModalOpen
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
    createGroupOpen,
    groupInfoOpen,
    addGroupMembersOpen,
    groupInviteShareOpen,
    viewingPostId,
    reportTarget,
    lightboxUrl,
    convActionTarget,
    mutePickerTarget,
    msgActionTarget,
    confirmDialog,
    headerMenuOpen,
    sidebarMenuOpen,
    createHuddleOpen,
    wallpaperModalOpen,
  ]);

  useEffect(() => {
    const onCloseOverlay = () => {
      if (confirmDialog && !confirmBusy) setConfirmDialog(null);
      else if (reportTarget) setReportTarget(null);
      else if (wallpaperModalOpen) setWallpaperModalOpen(false);
      else if (groupInviteShareOpen) setGroupInviteShareOpen(false);
      else if (addGroupMembersOpen) setAddGroupMembersOpen(false);
      else if (groupInfoOpen) setGroupInfoOpen(false);
      else if (createGroupOpen) setCreateGroupOpen(false);
      else if (createHuddleOpen) {
        setCreateHuddleOpen(false);
        setReshareHuddleSource(null);
      }
      else if (viewingPostId) setViewingPostId(null);
      else if (lightboxUrl) setLightboxUrl(null);
      else if (mutePickerTarget) setMutePickerTarget(null);
      else if (msgActionTarget) setMsgActionTarget(null);
      else if (convActionTarget) setConvActionTarget(null);
      else if (headerMenuOpen) setHeaderMenuOpen(false);
      else if (sidebarMenuOpen) setSidebarMenuOpen(false);
      else if (newChatOpen) setNewChatOpen(false);
      else if (attachTrayOpen) setAttachTrayOpen(false);
    };
    window.addEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
    return () => window.removeEventListener('maidanlive:close-modal-overlay', onCloseOverlay);
  }, [
    confirmDialog,
    confirmBusy,
    reportTarget,
    wallpaperModalOpen,
    groupInviteShareOpen,
    addGroupMembersOpen,
    groupInfoOpen,
    createGroupOpen,
    createHuddleOpen,
    viewingPostId,
    lightboxUrl,
    mutePickerTarget,
    msgActionTarget,
    convActionTarget,
    headerMenuOpen,
    sidebarMenuOpen,
    newChatOpen,
    attachTrayOpen,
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

  useEffect(() => {
    if (conversationsQuery.data) {
      setConversations(conversationsQuery.data.conversations || []);
      setGroupCount(conversationsQuery.data.groupCount ?? 0);
      setRequestCount(conversationsQuery.data.requestCount || 0);
      setArchivedCount(conversationsQuery.data.archivedCount || 0);
      setLoadingConvs(false);
    } else if (!conversationsQuery.isLoading) {
      setLoadingConvs(false);
    }
  }, [conversationsQuery.data, conversationsQuery.isLoading]);

  const prefetchConversationAndMedia = useCallback(
    (targetConvId: string) => {
      if (!customerUser || !targetConvId) return;
      const cacheKey = queryKeys.conversationMessages(targetConvId, customerScope);
      const cached = queryClient.getQueryData<ConversationMessagesCache>(cacheKey);
      if (cached?.messages?.length) {
        preloadChatMessagesImages(cached.messages);
        return;
      }
      if (prefetchedConvIdsRef.current.has(targetConvId)) return;
      prefetchedConvIdsRef.current.add(targetConvId);
      queryClient
        .prefetchQuery({
          queryKey: cacheKey,
          queryFn: () => communityService.getConversationMessages(targetConvId),
          staleTime: 60_000,
        })
        .then(() => {
          const fresh = queryClient.getQueryData<ConversationMessagesCache>(cacheKey);
          if (fresh?.messages?.length) {
            preloadChatMessagesImages(fresh.messages);
          }
        })
        .catch(() => {
          prefetchedConvIdsRef.current.delete(targetConvId);
        });
    },
    [customerUser?.id, customerScope, queryClient]
  );

  const openMessageInfo = useCallback(
    (msg: DirectMessageItem) => {
      if (!activeConv || msg._optimisticStatus || msg.senderUserId !== customerUser?.id) return;
      setMsgActionTarget(null);
      setMessageInfoTarget(msg);
      setMessageInfoData(null);
      setMessageInfoError(null);
      setMessageInfoLoading(true);
      communityService
        .getDirectMessageInfo(activeConv.id, msg.id)
        .then((res) => {
          setMessageInfoData(res);
        })
        .catch((err) => {
          setMessageInfoError(extractApiError(err, 'Failed to load message info.'));
        })
        .finally(() => {
          setMessageInfoLoading(false);
        });
    },
    [activeConv, customerUser?.id]
  );

  // WhatsApp-style background preloading: warm avatars and recent thread images immediately
  useEffect(() => {
    if (!customerUser || conversations.length === 0) return;
    for (const conv of conversations.slice(0, 15)) {
      const avatar = conv.conversationType === 'group' ? conv.group?.avatarUrl : conv.peer?.avatarUrl;
      if (avatar) preloadOptimizedImage(avatar, 128);
    }
    for (const conv of conversations.slice(0, 6)) {
      if (!conv.isGroupInvitePending) {
        prefetchConversationAndMedia(conv.id);
      }
    }
  }, [customerUser?.id, conversations, prefetchConversationAndMedia]);

  // Immediately preload images whenever active thread messages update
  useEffect(() => {
    if (messages.length > 0) {
      preloadChatMessagesImages(messages);
    }
  }, [messages]);

  const loadConversations = useCallback(async () => {
    if (!customerUser) return;
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['chat', 'conversations', customerScope],
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.unreadDmCount(customerScope),
      }),
    ]);
  }, [customerUser?.id, customerScope, queryClient]);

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

  const refreshActiveConversation = useCallback(async () => {
    if (!conversationId || !customerUser) return;
    await queryClient.invalidateQueries({
      queryKey: queryKeys.conversationMessages(conversationId, customerScope),
    });
  }, [conversationId, customerUser?.id, customerScope, queryClient]);

  const stopVoiceRecorderStreams = useCallback(() => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    sendRecordedAudioRef.current = false;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    audioChunksRef.current = [];
    setRecordingVoice(false);
    setRecordingSeconds(0);
  }, []);

  useEffect(() => {
    return () => {
      stopVoiceRecorderStreams();
    };
  }, [stopVoiceRecorderStreams]);

  // Seed & sync selected conversation messages from React Query cache
  useEffect(() => {
    stopVoiceRecorderStreams();
    setShowScrollToBottom(false);
    setUnreadNewMsgsCount(0);
    setSwipeReplyOffset(null);
    bubbleSwipeRef.current = null;
    setAttachTrayOpen(false);
    setActiveStickyDate(null);
    capturedUnreadForConvRef.current = null;
    setUnreadDividerInfo(null);

    if (!conversationId || !customerUser) {
      initialThreadScrollPendingRef.current = false;
      stickToBottomRef.current = true;
      setActiveConv(null);
      setMessages([]);
      setLoadingMsgs(false);
      setReplyingTo(null);
      setTextInput('');
      setHeaderMenuOpen(false);
      setGroupInfoOpen(false);
      setTypingUserName(null);
      return;
    }
    initialThreadScrollPendingRef.current = true;
    stickToBottomRef.current = true;
    setError(null);
    setPeerTyping(false);
    setTypingUserName(null);
    setReplyingTo(null);
    setHeaderMenuOpen(false);
    setGroupInfoOpen(false);

    try {
      const savedDraft = localStorage.getItem(`maidanlive_chat_draft:${conversationId}`) || '';
      setTextInput(savedDraft);
    } catch {
      setTextInput('');
    }

    const cached = queryClient.getQueryData<ConversationMessagesCache>(
      queryKeys.conversationMessages(conversationId, customerScope)
    );
    if (cached) {
      setActiveConv(cached.conversation);
      setMessages(cached.messages || []);
      setLoadingMsgs(false);
    } else {
      setActiveConv(null);
      setMessages([]);
      setLoadingMsgs(true);
    }
  }, [conversationId, customerUser?.id, customerScope, queryClient, stopVoiceRecorderStreams]);

  useEffect(() => {
    if (!conversationId || !customerUser) return;
    if (threadQuery.data) {
      const serverList = threadQuery.data.messages || [];
      if (capturedUnreadForConvRef.current !== conversationId) {
        capturedUnreadForConvRef.current = conversationId;
        const listedConv = conversations.find((c) => c.id === conversationId);
        const initialUnread =
          listedConv?.unreadCount || threadQuery.data.conversation?.unreadCount || 0;
        if (initialUnread > 0) {
          const incomingMsgs = serverList.filter(
            (m) => m.senderUserId !== customerUser.id && m.messageType !== 'system'
          );
          if (incomingMsgs.length > 0) {
            const firstUnread =
              incomingMsgs[Math.max(0, incomingMsgs.length - initialUnread)];
            if (firstUnread) {
              setUnreadDividerInfo({
                firstUnreadId: firstUnread.id,
                count: Math.min(initialUnread, incomingMsgs.length),
              });
            }
          }
        }
      }

      setActiveConv(threadQuery.data.conversation);
      setMessages((prev) => {
        const pendingLocal = prev.filter(
          (m) =>
            m._optimisticStatus &&
            !serverList.some(
              (srv) =>
                srv.id === m.id || (m.clientTempId && srv.clientTempId === m.clientTempId)
            )
        );
        return pendingLocal.length > 0 ? [...serverList, ...pendingLocal] : serverList;
      });
      setLoadingMsgs(false);
      communityService.markConversationSeen(conversationId).catch(() => {});
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, unreadCount: 0, isMarkedUnread: false } : c
        )
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.unreadDmCount(customerScope),
      });
    } else if (threadQuery.isError) {
      setError(extractApiError(threadQuery.error, 'Unable to load conversation.'));
      setLoadingMsgs(false);
    }
  }, [
    conversationId,
    customerUser?.id,
    customerScope,
    queryClient,
    threadQuery.data,
    threadQuery.isError,
    threadQuery.error,
  ]);

  useEffect(() => {
    if (groupInfoOpen && activeConv?.group) {
      setEditGroupName(activeConv.group.name || '');
      setEditGroupDesc(activeConv.group.description || '');
      setEditGroupAvatarUrl(activeConv.group.avatarUrl || '');
    }
  }, [groupInfoOpen, activeConv?.id, activeConv?.group?.name, activeConv?.group?.description, activeConv?.group?.avatarUrl]);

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
    let releaseDmPresence: (() => void) | null = null;
    const syncDmPresence = () => {
      const visible = typeof document === 'undefined' || document.visibilityState === 'visible';
      if (visible && !releaseDmPresence) {
        releaseDmPresence = retainDmPresenceRoom();
      } else if (!visible && releaseDmPresence) {
        releaseDmPresence();
        releaseDmPresence = null;
      }
    };
    syncDmPresence();
    const onVisibilityForPresence = () => syncDmPresence();
    const onPageHideForPresence = () => {
      if (releaseDmPresence) {
        releaseDmPresence();
        releaseDmPresence = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityForPresence);
    window.addEventListener('pagehide', onPageHideForPresence);
    window.addEventListener('focus', onVisibilityForPresence);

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
      conversationStatus?: string;
      conversationType?: string;
      senderName?: string;
    }) => {
      if (!payload?.message || !payload.conversationId) return;
      const msg = payload.message;
      if (msg.conversationId === conversationId) {
        if (!stickToBottomRef.current && msg.senderUserId !== customerUser.id) {
          setUnreadNewMsgsCount((prevCount) => prevCount + 1);
        }
        setMessages((prev) => reconcileIncomingMessage(prev, msg));
        if (msg.senderUserId !== customerUser.id) {
          communityService.markConversationSeen(conversationId).catch(() => {});
        }
      } else if (
        payload.conversationStatus === 'REQUEST' &&
        msg.senderUserId !== customerUser.id
      ) {
        const who = payload.senderName || msg.sender?.name || 'Someone';
        showToast(`New message request from ${who}`);
        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted' &&
          document.hidden
        ) {
          try {
            new Notification(`Message request from ${who}`, {
              body: msg.text || 'Sent you a message request.',
              tag: `dm-req-${payload.conversationId}`,
            });
          } catch {
            // Ignore notification errors in restricted contexts
          }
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
      reactions?: DirectMessageReactionItem[];
    }) => {
      if (!payload?.messageId || payload.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === payload.messageId ? { ...m, reactions: payload.reactions || [] } : m
        )
      );
    };

    const onDmTyping = (payload: {
      conversationId?: string;
      userId?: string;
      userName?: string;
      isTyping?: boolean;
    }) => {
      if (payload?.conversationId === conversationId && payload.userId !== customerUser.id) {
        const nextTyping = Boolean(payload.isTyping);
        setPeerTyping(nextTyping);
        setTypingUserName(nextTyping ? payload.userName || null : null);
      }
    };

    const onDmSeen = (payload: { conversationId?: string; seenByUserId?: string; seenAt?: string }) => {
      if (payload?.conversationId === conversationId && payload.seenByUserId && payload.seenByUserId !== customerUser.id) {
        const seenIso = payload.seenAt || new Date().toISOString();
        const readerId = payload.seenByUserId;
        setMessages((prev) =>
          prev.map((m) =>
            m.senderUserId === customerUser.id
              ? {
                  ...m,
                  seenAt: m.seenAt || seenIso,
                  deliveredAt: m.deliveredAt || seenIso,
                  seenByUser: { ...(m.seenByUser || {}), [readerId]: seenIso },
                  deliveredByUser: { ...(m.deliveredByUser || {}), [readerId]: seenIso },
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

    const onGroupUpdated = (payload: { conversationId?: string }) => {
      if (payload?.conversationId && payload.conversationId === conversationId) {
        refreshActiveConversation();
      }
      loadConversations();
    };

    const onGroupInvite = (payload?: {
      conversationId?: string;
      groupName?: string;
      invitedByName?: string;
    }) => {
      const teamLabel = payload?.groupName || 'a team';
      const inviter = payload?.invitedByName || 'Someone';
      showToast(`${inviter} invited you to join ${teamLabel}`);
      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted' &&
        document.hidden
      ) {
        try {
          new Notification(`Team invite: ${teamLabel}`, {
            body: `${inviter} invited you to join "${teamLabel}".`,
            tag: `team-inv-${payload?.conversationId || Date.now()}`,
          });
        } catch {
          // Ignore notification errors
        }
      }
      loadConversations();
    };

    const onDmRequest = (payload?: {
      conversationId?: string;
      groupName?: string;
      fromName?: string;
      kind?: string;
    }) => {
      const from = payload?.fromName || 'Someone';
      const isTeamJoin = payload?.kind === 'team_join_request';
      const title = isTeamJoin
        ? `Team join request: ${payload?.groupName || 'Team'}`
        : `Message request from ${from}`;
      const body = isTeamJoin
        ? `${from} requested to join "${payload?.groupName || 'your team'}".`
        : `${from} sent you a message request.`;
      showToast(title);
      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted' &&
        document.hidden
      ) {
        try {
          new Notification(title, {
            body,
            tag: `dm-req-${payload?.conversationId || Date.now()}`,
          });
        } catch {
          // Ignore notification errors
        }
      }
      loadConversations();
    };

    const onGroupRemoved = (payload: { conversationId?: string }) => {
      if (payload?.conversationId && payload.conversationId === conversationId) {
        setGroupInfoOpen(false);
        showToast('You are no longer a member of this team.');
        navigate('/messages', { replace: true });
      }
      loadConversations();
    };

    const onAvailabilityChanged = (payload: {
      contentType?: 'story' | 'post';
      contentId?: string;
      status?: 'available' | 'expired' | 'deleted' | 'mention_removed' | 'restricted';
      removedMentionUserIds?: string[];
    }) => {
      if (!payload?.contentId || !payload?.status) return;
      const myId = customerUser?.id || '';
      setMessages((prev) =>
        prev.map((msg) => {
          const sp = msg.sharedPayload as Record<string, any> | null | undefined;
          if (!sp) return msg;
          if (
            payload.contentType === 'post' &&
            String(sp.postId || '') === payload.contentId &&
            (msg.messageType === 'post_mention' ||
              msg.messageType === 'shared_post' ||
              msg.messageType === 'post_share')
          ) {
            if (
              payload.status === 'mention_removed' &&
              msg.messageType === 'post_mention' &&
              Array.isArray(payload.removedMentionUserIds) &&
              !payload.removedMentionUserIds.includes(myId)
            ) {
              return msg;
            }
            const hideMedia = payload.status === 'deleted' || payload.status === 'restricted';
            return {
              ...msg,
              sharedPayload: {
                ...sp,
                contentStatus: payload.status,
                canReshare: false,
                unavailableReason:
                  payload.status === 'deleted'
                    ? 'This post is no longer available.'
                    : payload.status === 'mention_removed'
                      ? 'Mention was removed from this post.'
                      : 'This post is unavailable.',
                ...(hideMedia ? { mediaItems: [], thumbnailUrl: '', caption: '' } : {}),
              },
            };
          }
          if (
            payload.contentType === 'story' &&
            String(sp.huddleId || '') === payload.contentId &&
            (msg.messageType === 'huddle_mention' ||
              msg.messageType === 'shared_huddle' ||
              msg.messageType === 'story_reshare')
          ) {
            return {
              ...msg,
              sharedPayload: {
                ...sp,
                contentStatus: payload.status,
                canReshare: false,
                mediaUrl: '',
                thumbnailUrl: '',
                unavailableReason:
                  payload.status === 'expired'
                    ? 'This story has expired.'
                    : 'This story is no longer available.',
              },
            };
          }
          return msg;
        })
      );
    };

    socket.on('dm:message', onDmMessage);
    socket.on('dm:message-deleted', onDmDeleted);
    socket.on('dm:message-reacted', onDmReacted);
    socket.on('dm:typing', onDmTyping);
    socket.on('dm:seen', onDmSeen);
    socket.on('dm:presence', onPresence);
    socket.on('dm:group-updated', onGroupUpdated);
    socket.on('dm:group-invite', onGroupInvite);
    socket.on('dm:request', onDmRequest);
    socket.on('dm:group-removed', onGroupRemoved);
    socket.on('content:availability_changed', onAvailabilityChanged);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityForPresence);
      window.removeEventListener('pagehide', onPageHideForPresence);
      window.removeEventListener('focus', onVisibilityForPresence);
      if (releaseDmPresence) {
        releaseDmPresence();
        releaseDmPresence = null;
      }
      if (conversationId) socket.emit('dm:leave', { conversationId });
      socket.off('dm:message', onDmMessage);
      socket.off('dm:message-deleted', onDmDeleted);
      socket.off('dm:message-reacted', onDmReacted);
      socket.off('dm:typing', onDmTyping);
      socket.off('dm:seen', onDmSeen);
      socket.off('dm:presence', onPresence);
      socket.off('content:availability_changed', onAvailabilityChanged);
      socket.off('dm:group-updated', onGroupUpdated);
      socket.off('dm:group-invite', onGroupInvite);
      socket.off('dm:request', onDmRequest);
      socket.off('dm:group-removed', onGroupRemoved);
    };
  }, [customerUser?.id, conversationId, loadConversations, refreshActiveConversation, navigate]);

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

  // Search people for Create Group modal
  useEffect(() => {
    if (!createGroupOpen) return;
    const timer = window.setTimeout(() => {
      setSearchingGroupUsers(true);
      communityService
        .discover({ q: groupUserQuery, type: 'users' }, true)
        .then((res) => {
          setGroupUserResults((res.users || []).filter((u) => u.id !== customerUser?.id));
        })
        .catch(() => setGroupUserResults([]))
        .finally(() => setSearchingGroupUsers(false));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [createGroupOpen, groupUserQuery, customerUser?.id]);

  // Search people for Add Members to Group modal
  useEffect(() => {
    if (!addGroupMembersOpen || !activeConv?.group) return;
    const timer = window.setTimeout(() => {
      setSearchingAddMembers(true);
      communityService
        .discover({ q: addMemberQuery, type: 'users' }, true)
        .then((res) => {
          const existingIds = new Set<string>([
            customerUser?.id || '',
            ...(activeConv.group?.members || []).map((m) => m.id),
            ...(activeConv.group?.invitedUsers || []).map((m) => m.id),
          ]);
          setAddMemberResults((res.users || []).filter((u) => !existingIds.has(u.id)));
        })
        .catch(() => setAddMemberResults([]))
        .finally(() => setSearchingAddMembers(false));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [addGroupMembersOpen, addMemberQuery, customerUser?.id, activeConv]);

  // Horizontal swipe right inside an open thread returns to conversation list on mobile (tab-bar buttons are never cycled by swipe)

  const threadSwipeHandlers = useHorizontalSwipe({
    enabled:
      Boolean(conversationId) &&
      viewportMetrics.width < 768 &&
      !msgActionTarget &&
      !lightboxUrl &&
      !viewingHuddleGroup &&
      !viewingPostId &&
      !groupInfoOpen &&
      !addGroupMembersOpen &&
      !groupInviteShareOpen,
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

  function applyOptimisticConversationPreview(
    targetConvId: string,
    summaryText: string,
    messageType: DirectMessageItem['messageType'],
    createdAt: string
  ) {
    if (!customerUser) return;
    setConversations((prev) => {
      const idx = prev.findIndex((c) => c.id === targetConvId);
      if (idx === -1) return prev;
      const updatedConv: DirectConversationItem = {
        ...prev[idx],
        lastMessageText: summaryText.slice(0, 280),
        lastMessageType: messageType,
        lastMessageSenderId: customerUser.id,
        lastMessageAt: createdAt,
      };
      const rest = prev.filter((_, i) => i !== idx);
      if (updatedConv.isPinned) {
        return [updatedConv, ...rest];
      }
      const firstUnpinned = rest.findIndex((c) => !c.isPinned);
      if (firstUnpinned === -1) {
        return [...rest, updatedConv];
      }
      return [...rest.slice(0, firstUnpinned), updatedConv, ...rest.slice(firstUnpinned)];
    });
  }

  async function dispatchOptimisticText(
    targetConvId: string,
    clientTempId: string,
    payload: Parameters<typeof communityService.sendDirectMessage>[1]
  ) {
    try {
      const msg = await communityService.sendDirectMessage(targetConvId, payload);
      pendingSendPayloadsRef.current.delete(clientTempId);
      setMessages((prev) => reconcileIncomingMessage(prev, msg));
      queryClient.setQueryData<ConversationMessagesCache>(
        queryKeys.conversationMessages(targetConvId, customerScope),
        (curr) =>
          curr
            ? {
                ...curr,
                messages: reconcileIncomingMessage(curr.messages || [], msg),
              }
            : curr
      );
      loadConversations();
    } catch (err) {
      const errMsg = extractApiError(err, 'Failed to send message.');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === clientTempId || m.clientTempId === clientTempId
            ? { ...m, _optimisticStatus: 'failed', _optimisticError: errMsg }
            : m
        )
      );
    }
  }

  function handleSendText(e?: React.FormEvent, overrideText?: string) {
    if (e) e.preventDefault();
    const raw = typeof overrideText === 'string' ? overrideText : textInput;
    if (!conversationId || !customerUser || !raw.trim()) return;
    const textToSend = raw.trim();
    const replyTarget = replyingTo;
    const clientTempId = makeClientTempId();
    const nowIso = new Date().toISOString();

    const optimisticMsg: DirectMessageItem = {
      id: clientTempId,
      clientTempId,
      conversationId,
      senderUserId: customerUser.id,
      sender: {
        id: customerUser.id,
        name: customerUser.name,
        username: customerUser.username || '',
        avatarUrl: customerUser.avatarUrl || '',
      },
      recipientUserId: activeConv?.peer?.id || null,
      messageType: 'text',
      text: textToSend,
      mediaUrl: '',
      thumbnailUrl: '',
      durationSeconds: null,
      replyTo: replyTarget
        ? {
            id: replyTarget.id,
            senderUserId: replyTarget.senderUserId,
            senderName:
              replyTarget.senderUserId === customerUser.id
                ? customerUser.name
                : replyTarget.sender?.name || activeConv?.peer?.name || 'Member',
            messageType: replyTarget.messageType,
            text: replyTarget.text || replyTarget.messageType,
          }
        : null,
      reactions: [],
      deliveredAt: null,
      seenAt: null,
      createdAt: nowIso,
      _optimisticStatus: 'sending',
    };

    const payload: Parameters<typeof communityService.sendDirectMessage>[1] = {
      messageType: 'text',
      text: textToSend,
      replyToMessageId: replyTarget && !replyTarget._optimisticStatus ? replyTarget.id : null,
      clientTempId,
    };
    pendingSendPayloadsRef.current.set(clientTempId, payload);

    setTextInput('');
    try {
      localStorage.removeItem(`maidanlive_chat_draft:${conversationId}`);
    } catch {
      // ignore
    }
    setReplyingTo(null);
    emitTyping(false);
    setError(null);
    stickToBottomRef.current = true;
    setShowScrollToBottom(false);
    setUnreadNewMsgsCount(0);
    hapticLight();
    setMessages((prev) => [...prev, optimisticMsg]);
    applyOptimisticConversationPreview(conversationId, textToSend, 'text', nowIso);

    void dispatchOptimisticText(conversationId, clientTempId, payload);
  }

  function handleRetryOptimisticMessage(m: DirectMessageItem) {
    if (!conversationId) return;
    const key = m.clientTempId || m.id;
    const savedPayload = pendingSendPayloadsRef.current.get(key);
    if (!savedPayload) {
      setMessages((prev) => prev.filter((item) => item.id !== m.id));
      if (m.messageType === 'text' && m.text) {
        setTextInput(m.text);
        try {
          localStorage.setItem(`maidanlive_chat_draft:${conversationId}`, m.text);
        } catch {
          // ignore
        }
      }
      return;
    }
    hapticLight();
    setMessages((prev) =>
      prev.map((item) =>
        item.id === m.id
          ? { ...item, _optimisticStatus: 'sending', _optimisticError: undefined }
          : item
      )
    );
    void dispatchOptimisticText(conversationId, key, savedPayload);
  }

  function handleRemoveFailedMessage(m: DirectMessageItem) {
    const key = m.clientTempId || m.id;
    pendingSendPayloadsRef.current.delete(key);
    if (m.mediaUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(m.mediaUrl);
    }
    setMessages((prev) => prev.filter((item) => item.id !== m.id));
  }

  async function uploadAndSendChatMedia(file: File, expected: 'image' | 'video', duration?: number) {
    if (!conversationId || !customerUser) return;
    setError(null);
    setUploadingMedia(true);

    const targetConvId = conversationId;
    const replyTarget = replyingTo;
    setReplyingTo(null);
    const clientTempId = makeClientTempId();
    const nowIso = new Date().toISOString();
    const localBlobUrl = URL.createObjectURL(file);

    const optimisticMediaMsg: DirectMessageItem = {
      id: clientTempId,
      clientTempId,
      conversationId: targetConvId,
      senderUserId: customerUser.id,
      sender: {
        id: customerUser.id,
        name: customerUser.name,
        username: customerUser.username || '',
        avatarUrl: customerUser.avatarUrl || '',
      },
      recipientUserId: activeConv?.peer?.id || null,
      messageType: expected,
      text: '',
      mediaUrl: localBlobUrl,
      thumbnailUrl: expected === 'image' ? localBlobUrl : '',
      durationSeconds: expected === 'video' ? (duration ?? null) : null,
      replyTo: replyTarget
        ? {
            id: replyTarget.id,
            senderUserId: replyTarget.senderUserId,
            senderName:
              replyTarget.senderUserId === customerUser.id
                ? customerUser.name
                : replyTarget.sender?.name || activeConv?.peer?.name || 'Member',
            messageType: replyTarget.messageType,
            text: replyTarget.text || replyTarget.messageType,
          }
        : null,
      reactions: [],
      deliveredAt: null,
      seenAt: null,
      createdAt: nowIso,
      _optimisticStatus: 'sending',
      _uploadProgress: 1,
    };

    stickToBottomRef.current = true;
    setShowScrollToBottom(false);
    setUnreadNewMsgsCount(0);
    hapticLight();
    setMessages((prev) => [...prev, optimisticMediaMsg]);
    applyOptimisticConversationPreview(
      targetConvId,
      expected === 'image' ? 'Sent a photo' : 'Sent a short video',
      expected,
      nowIso
    );

    try {
      const finalFile =
        expected === 'image' ? await normalizeImageFileForUpload(file, 1440, 0.86) : file;
      const videoPosterBlob =
        expected === 'video' ? await extractVideoPosterBlob(finalFile).catch(() => null) : null;
      const uploaded = await communityService.uploadMedia(
        finalFile,
        'chat',
        duration,
        (pct) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === clientTempId || m.clientTempId === clientTempId
                ? { ...m, _uploadProgress: pct }
                : m
            )
          );
        },
        videoPosterBlob
      );
      const resolvedThumbnailUrl =
        expected === 'video'
          ? resolveVideoPosterUrl(uploaded.url, uploaded.thumbnailUrl)
          : uploaded.thumbnailUrl || '';
      const sendPayload: Parameters<typeof communityService.sendDirectMessage>[1] = {
        messageType: expected,
        mediaUrl: uploaded.url,
        mediaPublicId: uploaded.publicId || '',
        thumbnailUrl: resolvedThumbnailUrl,
        durationSeconds: expected === 'video' ? (uploaded.durationSeconds ?? duration ?? null) : null,
        replyToMessageId: replyTarget && !replyTarget._optimisticStatus ? replyTarget.id : null,
        clientTempId,
      };
      pendingSendPayloadsRef.current.set(clientTempId, sendPayload);
      const msg = await communityService.sendDirectMessage(targetConvId, sendPayload);
      pendingSendPayloadsRef.current.delete(clientTempId);
      setMessages((prev) => reconcileIncomingMessage(prev, msg));
      queryClient.setQueryData<ConversationMessagesCache>(
        queryKeys.conversationMessages(targetConvId, customerScope),
        (curr) =>
          curr
            ? {
                ...curr,
                messages: reconcileIncomingMessage(curr.messages || [], msg),
              }
            : curr
      );
      window.setTimeout(() => {
        URL.revokeObjectURL(localBlobUrl);
      }, 2000);
      loadConversations();
    } catch (err) {
      const errMsg = extractApiError(err, 'Failed to send media.');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === clientTempId || m.clientTempId === clientTempId
            ? { ...m, _optimisticStatus: 'failed', _optimisticError: errMsg }
            : m
        )
      );
      setError(errMsg);
    } finally {
      setUploadingMedia(false);
    }
  }

  async function sendSharedAttachmentCard(
    messageType: 'shared_match' | 'shared_tournament' | 'group_invite',
    sharedPayload: Record<string, string>,
    previewSummary: string
  ) {
    if (!conversationId || !customerUser) return;
    const targetConvId = conversationId;
    const clientTempId = makeClientTempId();
    const nowIso = new Date().toISOString();
    try {
      const msg = await communityService.sendDirectMessage(targetConvId, {
        messageType,
        sharedPayload,
        clientTempId,
      });
      setMessages((prev) => reconcileIncomingMessage(prev, msg));
      queryClient.setQueryData<ConversationMessagesCache>(
        queryKeys.conversationMessages(targetConvId, customerScope),
        (curr) =>
          curr
            ? {
                ...curr,
                messages: reconcileIncomingMessage(curr.messages || [], msg),
              }
            : curr
      );
      applyOptimisticConversationPreview(targetConvId, previewSummary, messageType, nowIso);
      loadConversations();
      stickToBottomRef.current = true;
      window.requestAnimationFrame(() => scrollToLatestMessage(false));
    } catch (err) {
      showToast(extractApiError(err, 'Could not send item to chat.'));
    }
  }

  async function uploadAndSendVoiceNote(audioFile: File, durationSec: number) {
    if (!conversationId || !customerUser) return;
    setError(null);
    setUploadingMedia(true);

    const targetConvId = conversationId;
    const replyTarget = replyingTo;
    setReplyingTo(null);
    const clientTempId = makeClientTempId();
    const nowIso = new Date().toISOString();
    const localBlobUrl = URL.createObjectURL(audioFile);

    const optimisticAudioMsg: DirectMessageItem = {
      id: clientTempId,
      clientTempId,
      conversationId: targetConvId,
      senderUserId: customerUser.id,
      sender: {
        id: customerUser.id,
        name: customerUser.name,
        username: customerUser.username || '',
        avatarUrl: customerUser.avatarUrl || '',
      },
      recipientUserId: activeConv?.peer?.id || null,
      messageType: 'audio',
      text: '',
      mediaUrl: localBlobUrl,
      thumbnailUrl: '',
      durationSeconds: durationSec,
      replyTo: replyTarget
        ? {
            id: replyTarget.id,
            senderUserId: replyTarget.senderUserId,
            senderName:
              replyTarget.senderUserId === customerUser.id
                ? customerUser.name
                : replyTarget.sender?.name || activeConv?.peer?.name || 'Member',
            messageType: replyTarget.messageType,
            text: replyTarget.text || replyTarget.messageType,
          }
        : null,
      reactions: [],
      deliveredAt: null,
      seenAt: null,
      createdAt: nowIso,
      _optimisticStatus: 'sending',
      _uploadProgress: 1,
    };

    stickToBottomRef.current = true;
    setShowScrollToBottom(false);
    setUnreadNewMsgsCount(0);
    hapticLight();
    setMessages((prev) => [...prev, optimisticAudioMsg]);
    applyOptimisticConversationPreview(targetConvId, 'Sent a voice note', 'audio', nowIso);

    try {
      const uploaded = await communityService.uploadMedia(
        audioFile,
        'chat_audio',
        durationSec,
        (pct) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === clientTempId || m.clientTempId === clientTempId
                ? { ...m, _uploadProgress: pct }
                : m
            )
          );
        }
      );
      const sendPayload: Parameters<typeof communityService.sendDirectMessage>[1] = {
        messageType: 'audio',
        mediaUrl: uploaded.url,
        mediaPublicId: uploaded.publicId || '',
        durationSeconds: uploaded.durationSeconds ?? durationSec,
        replyToMessageId: replyTarget && !replyTarget._optimisticStatus ? replyTarget.id : null,
        clientTempId,
      };
      pendingSendPayloadsRef.current.set(clientTempId, sendPayload);
      const msg = await communityService.sendDirectMessage(targetConvId, sendPayload);
      pendingSendPayloadsRef.current.delete(clientTempId);
      setMessages((prev) => reconcileIncomingMessage(prev, msg));
      queryClient.setQueryData<ConversationMessagesCache>(
        queryKeys.conversationMessages(targetConvId, customerScope),
        (curr) =>
          curr
            ? {
                ...curr,
                messages: reconcileIncomingMessage(curr.messages || [], msg),
              }
            : curr
      );
      window.setTimeout(() => {
        URL.revokeObjectURL(localBlobUrl);
      }, 2000);
      loadConversations();
    } catch (err) {
      const errMsg = extractApiError(err, 'Failed to send voice note.');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === clientTempId || m.clientTempId === clientTempId
            ? { ...m, _optimisticStatus: 'failed', _optimisticError: errMsg }
            : m
        )
      );
      setError(errMsg);
    } finally {
      setUploadingMedia(false);
    }
  }

  async function startVoiceRecording() {
    if (!conversationId || recordingVoice || uploadingMedia) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError('Voice recording is not supported on this device.');
      return;
    }
    try {
      setError(null);
      const micPerm = await requestPermission('microphone');
      if (micPerm.status === 'denied') {
        setError(
          isNativeAndroid()
            ? 'Microphone permission denied. Enable Microphone in Profile → App Permissions or Phone Settings to record voice messages.'
            : 'Microphone permission denied. Allow microphone access in browser settings to record voice messages.'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? candidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      sendRecordedAudioRef.current = false;
      recordStartMsRef.current = Date.now();
      setRecordingSeconds(0);
      setRecordingVoice(true);
      hapticLight();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const shouldSend = sendRecordedAudioRef.current;
        sendRecordedAudioRef.current = false;
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        stream.getTracks().forEach((t) => t.stop());
        if (mediaStreamRef.current === stream) mediaStreamRef.current = null;
        if (mediaRecorderRef.current === recorder) mediaRecorderRef.current = null;
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setRecordingVoice(false);
        const elapsedSec = Math.max(
          1,
          Math.min(MAX_VOICE_SECONDS, Math.round((Date.now() - recordStartMsRef.current) / 1000))
        );
        setRecordingSeconds(0);

        if (!shouldSend || chunks.length === 0) return;
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunks, { type: mime });
        if (blob.size < 250) return;
        const audioFile = new File([blob], `voice-${Date.now()}.${ext}`, { type: mime });
        void uploadAndSendVoiceNote(audioFile, Math.min(MAX_VOICE_SECONDS, elapsedSec));
      };

      recorder.start(250);
      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordStartMsRef.current) / 1000);
        setRecordingSeconds(Math.min(MAX_VOICE_SECONDS, secs));
        if (secs >= MAX_VOICE_SECONDS) {
          sendRecordedAudioRef.current = true;
          try {
            recorder.stop();
          } catch {
            // ignore
          }
        }
      }, 250);
    } catch {
      setError('Microphone permission is required to record a voice note.');
      stopVoiceRecorderStreams();
    }
  }

  function cancelVoiceRecording() {
    hapticLight();
    stopVoiceRecorderStreams();
  }

  function stopAndSendVoiceRecording() {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state === 'inactive') {
      stopVoiceRecorderStreams();
      return;
    }
    sendRecordedAudioRef.current = true;
    hapticLight();
    rec.stop();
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

  async function handleNativeChatPhoto(source: 'CAMERA' | 'PHOTOS' | 'PROMPT' = 'PROMPT') {
    if (!conversationId || uploadingMedia) return;
    setError(null);
    try {
      const file = await pickNativeImageAsFile({
        source,
        quality: 88,
        fileNamePrefix: 'chat-photo',
      });
      if (file) {
        setPendingImageFile(file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  async function handleAcceptRequest() {
    if (!activeConv) return;
    try {
      await communityService.acceptMessageRequest(activeConv.id);
      setActiveConv((prev) => (prev ? { ...prev, status: 'ACTIVE', isIncomingRequest: false } : prev));
      setFilterPill('all');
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
      if (patch.isArchived === true) {
        showUndoToast({
          message: isHi ? 'चैट आर्काइव हो गई।' : 'Chat archived.',
          onUndo: async () => {
            await handleToggleConvPref(
              conv,
              { isArchived: false },
              isHi ? 'चैट वापस आ गई।' : 'Chat restored.'
            );
          },
        });
      } else {
        showToast(successText);
      }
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
    const titleName = conv.conversationType === 'group' ? conv.group?.name || 'Group' : conv.peer?.name || 'User';
    setConfirmDialog({
      title: `Clear chat with ${titleName}?`,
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

  async function openSharedHuddle(huddleId: string) {
    if (!huddleId || openingHuddleId === huddleId) return;
    setOpeningHuddleId(huddleId);
    try {
      const res = await communityService.getHuddle(huddleId, true);
      setViewingHuddleItemId(huddleId);
      setViewingHuddleGroup(res.group);
    } catch (err) {
      showToast(extractApiError(err, 'This Huddle has expired or is no longer available.'));
    } finally {
      setOpeningHuddleId(null);
    }
  }

  async function handleAddMentionToHuddle(huddleId: string) {
    if (!huddleId || loadingReshareHuddleId === huddleId) return;
    setLoadingReshareHuddleId(huddleId);
    try {
      const res = await communityService.getHuddleReshareInfo(huddleId);
      setReshareHuddleSource({
        huddleId: res.huddle.id,
        mediaType: res.huddle.mediaType,
        mediaUrl: res.huddle.mediaUrl,
        thumbnailUrl: res.huddle.thumbnailUrl,
        durationSeconds: res.huddle.durationSeconds ?? null,
        mediaWidth: res.huddle.mediaWidth ?? null,
        mediaHeight: res.huddle.mediaHeight ?? null,
        aspectRatio: res.huddle.aspectRatio,
        textCard: res.huddle.textCard ?? null,
        sportType: res.huddle.sportType,
        creatorUserId: res.creator.id,
        creatorName: res.creator.name,
        creatorUsername: res.creator.username,
        creatorAvatarUrl: res.creator.avatarUrl,
      });
      setCreateHuddleOpen(true);
    } catch (err) {
      showToast(extractApiError(err, 'This Huddle has expired or is no longer available.'));
    } finally {
      setLoadingReshareHuddleId(null);
    }
  }

  async function handleAcceptGroupInvite(convId: string) {
    setGroupActionBusy((p) => ({ ...p, acceptInvite: true }));
    try {
      const updated = await communityService.acceptGroupInvite(convId);
      setActiveConv(updated);
      setFilterPill('all');
      await refreshActiveConversation();
      loadConversations();
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      showToast(`Joined "${updated.group?.name || 'team'}"!`);
    } catch (err) {
      showToast(extractApiError(err, 'Could not accept team invite.'));
    } finally {
      setGroupActionBusy((p) => ({ ...p, acceptInvite: false }));
    }
  }

  async function handleDeclineGroupInvite(convId: string) {
    setGroupActionBusy((p) => ({ ...p, declineInvite: true }));
    try {
      await communityService.declineGroupInvite(convId);
      navigate('/messages', { replace: true });
      loadConversations();
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      showToast('Team invite declined.');
    } catch (err) {
      showToast(extractApiError(err, 'Could not decline team invite.'));
    } finally {
      setGroupActionBusy((p) => ({ ...p, declineInvite: false }));
    }
  }

  async function handlePinMessageAction(msg: DirectMessageItem, unpin = false) {
    if (!activeConv) return;
    setMsgActionTarget(null);
    try {
      const res = await communityService.pinMessage(activeConv.id, msg.id, unpin);
      setActiveConv((prev) =>
        prev && prev.group
          ? { ...prev, group: { ...prev.group, pinnedMessage: res.pinnedMessage } }
          : prev
      );
      showToast(res.pinnedMessage ? 'Message pinned to team.' : 'Message unpinned.');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update pinned message.'));
    }
  }

  function promptLeaveGroup(conv: DirectConversationItem) {
    setConvActionTarget(null);
    setHeaderMenuOpen(false);
    setConfirmDialog({
      title: `Leave "${conv.group?.name || 'Team'}"?`,
      description: 'You will stop receiving messages from this team unless invited again.',
      confirmLabel: 'Leave Team',
      onConfirm: async () => {
        await communityService.leaveGroup(conv.id);
        setGroupInfoOpen(false);
        if (activeConv?.id === conv.id) {
          navigate('/messages', { replace: true });
        }
        loadConversations();
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        showToast('You left the team.');
      },
    });
  }

  function promptDisbandGroup(conv: DirectConversationItem) {
    setConvActionTarget(null);
    setHeaderMenuOpen(false);
    setConfirmDialog({
      title: `Disband "${conv.group?.name || 'Team'}"?`,
      description: 'This permanently deletes the team and all messages for every member.',
      confirmLabel: 'Disband Team',
      onConfirm: async () => {
        await communityService.disbandGroup(conv.id);
        setGroupInfoOpen(false);
        if (activeConv?.id === conv.id) {
          navigate('/messages', { replace: true });
        }
        loadConversations();
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        showToast('Team disbanded.');
      },
    });
  }

  async function handleCreateGroupSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!groupNameInput.trim() || creatingGroup) return;
    setCreatingGroup(true);
    try {
      const created = await communityService.createGroupConversation({
        name: groupNameInput.trim(),
        description: groupDescInput.trim(),
        avatarUrl: groupAvatarUrl,
        inviteUserIds: selectedInvitees.map((u) => u.id),
        settings: {
          requireAdminApproval: newGroupRequireApproval,
          sendMessagePermission: newGroupAdminsOnlySend ? 'admins' : 'all',
        },
      });
      setCreateGroupOpen(false);
      setGroupNameInput('');
      setGroupDescInput('');
      setGroupAvatarUrl('');
      setGroupUserQuery('');
      setSelectedInvitees([]);
      setNewGroupRequireApproval(false);
      setNewGroupAdminsOnlySend(false);
      loadConversations();
      navigate(`/messages/${encodeURIComponent(created.id)}`);
      showToast(
        selectedInvitees.length > 0
          ? 'Team created & invites sent!'
          : 'Team created!'
      );
    } catch (err) {
      showToast(extractApiError(err, 'Failed to create team.'));
    } finally {
      setCreatingGroup(false);
    }
  }

  const openCreateGroupModal = () => {
    setGroupNameInput('');
    setGroupDescInput('');
    setGroupAvatarUrl('');
    setGroupUserQuery('');
    setSelectedInvitees([]);
    setNewGroupRequireApproval(false);
    setNewGroupAdminsOnlySend(false);
    setCreateGroupOpen(true);
  };

  const displayedConversations =
    filterPill === 'direct'
      ? conversations.filter((c) => c.conversationType !== 'group')
      : filterPill === 'teams'
        ? conversations.filter((c) => c.conversationType === 'group')
        : filterPill === 'tournaments'
          ? conversations.filter((c) => isTournamentConversation(c))
          : conversations;

  const huddleGroups = huddlesQuery.data?.groups || [];
  const pendingRequests = requestsPreviewQuery.data?.conversations || [];
  const rawTournaments = Array.isArray(tournamentsPreviewQuery.data)
    ? tournamentsPreviewQuery.data
    : ((tournamentsPreviewQuery.data as { tournaments?: any[] } | undefined)?.tournaments ?? []);
  const activeTournaments = rawTournaments.filter((t: any) =>
    ['UPCOMING', 'REGISTRATION_OPEN', 'OPEN', 'LIVE'].includes(String(t?.status || '').toUpperCase())
  );

  let activeInviteBanner: ChatInviteBannerItem | null = null;
  const pendingGroupInv = pendingRequests.find(
    (c) => c.isGroupInvitePending && c.group && !dismissedBannerIds.includes(`group-invite:${c.id}`)
  );
  if (pendingGroupInv && pendingGroupInv.group) {
    activeInviteBanner = {
      id: `group-invite:${pendingGroupInv.id}`,
      title: isHi ? `टीम आमंत्रण: ${pendingGroupInv.group.name}` : `Team Invite: ${pendingGroupInv.group.name}`,
      subtitle: `${pendingGroupInv.group.invitedBy?.name || 'A member'} invited you (${pendingGroupInv.group.memberCount} members)`,
      ctaLabel: isHi ? 'जुड़ें' : 'Join',
      busy: Boolean(groupActionBusy.acceptInvite),
      onAction: () => {
        void handleAcceptGroupInvite(pendingGroupInv.id);
      },
    };
  } else {
    const pendingDmReq = pendingRequests.find(
      (c) => c.isIncomingRequest && c.peer && !dismissedBannerIds.includes(`dm-request:${c.id}`)
    );
    if (pendingDmReq && pendingDmReq.peer) {
      activeInviteBanner = {
        id: `dm-request:${pendingDmReq.id}`,
        title: isHi ? 'नया संदेश अनुरोध' : 'Message Request',
        subtitle: `${pendingDmReq.peer.name} ${isHi ? 'आपसे चैट करना चाहते हैं' : 'wants to message you'}`,
        ctaLabel: isHi ? 'देखें' : 'View',
        onAction: () => navigate(`/messages/${encodeURIComponent(pendingDmReq.id)}`),
      };
    } else {
      const openTournament = activeTournaments.find(
        (t: any) => !dismissedBannerIds.includes(`tournament:${t.id || t._id}`)
      );
      if (openTournament) {
        const tid = String(openTournament.id || openTournament._id);
        activeInviteBanner = {
          id: `tournament:${tid}`,
          title: isHi ? 'टूर्नामेंट टीम आमंत्रण' : 'Tournament Team Invite',
          subtitle: `${openTournament.name} ${
            isHi ? 'टीम रजिस्ट्रेशन के लिए खुला है!' : 'is open for team registration!'
          }`,
          ctaLabel: isHi ? 'जुड़ें' : 'Join',
          onAction: () => navigate(`/tournaments/${encodeURIComponent(tid)}`),
        };
      }
    }
  }

  const filterPillDefs: Array<{
    id: 'all' | 'direct' | 'teams' | 'tournaments';
    label: string;
    icon: typeof MessageCircle;
  }> = [
    { id: 'all', label: isHi ? 'सभी' : 'All', icon: MessageCircle },
    { id: 'direct', label: isHi ? 'डायरेक्ट' : 'Direct', icon: User },
    { id: 'teams', label: isHi ? 'टीम्स' : 'Teams', icon: Users },
    { id: 'tournaments', label: isHi ? 'टूर्नामेंट' : 'Tournaments', icon: Trophy },
  ];

  const reactionDetailsMsg = reactionDetailsMsgId
    ? messages.find((m) => m.id === reactionDetailsMsgId) || null
    : null;

  return (
    <div
      className={`w-full max-w-7xl mx-auto flex-1 min-h-0 flex flex-col px-0 md:px-5 py-0 md:py-5 overflow-hidden ${
        isDarkArena ? 'bg-[#090B0F] md:bg-transparent text-white' : ''
      }`}
    >
      <div
        className={`flex-1 min-h-0 h-full overflow-hidden grid grid-cols-1 grid-rows-[minmax(0,1fr)] md:grid-cols-[372px_minmax(0,1fr)] md:max-h-[860px] md:rounded-[28px] md:border shadow-xl md:shadow-2xl ${
          isDarkArena
            ? 'bg-[#080B11] md:border-white/[0.10] text-white'
            : 'bg-white md:border-slate-200 text-slate-900'
        }`}
      >
        {/* Left Conversation Sidebar (hidden on mobile when thread active) */}
        <aside
          className={`flex flex-col min-h-0 h-full overflow-hidden md:border-r ${
            isDarkArena ? 'bg-[#0B1018] border-white/[0.08]' : 'bg-white border-slate-200'
          } ${conversationId ? 'hidden md:flex' : 'flex'}`}
        >
          {/* Reference Chat Header: Title + Subtitle + Search / Add / More */}
          <div className="shrink-0 pt-3.5 pb-1">
            <div className="px-4 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h1
                  className={`font-display font-extrabold text-[28px] leading-tight tracking-tight ${
                    isDarkArena ? 'text-white' : 'text-[#0B162B]'
                  }`}
                >
                  {isHi ? 'चैट' : 'Chat'}
                </h1>
                <p
                  className={`text-[12.5px] leading-snug mt-0.5 ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {isHi
                    ? 'खिलाड़ियों, टीमों और टूर्नामेंट से जुड़ें।'
                    : 'Connect with players, teams & tournaments.'}
                </p>
              </div>
              <div className="flex items-center gap-0.5 pt-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (searchExpanded && !searchTerm) {
                      setSearchExpanded(false);
                    } else if (searchExpanded && searchTerm) {
                      setSearchTerm('');
                      setSearchExpanded(false);
                    } else {
                      setSearchExpanded(true);
                      window.setTimeout(() => sidebarSearchInputRef.current?.focus(), 40);
                    }
                  }}
                  aria-label={isHi ? 'चैट खोजें' : 'Search chats'}
                  className={`min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center transition cursor-pointer ${
                    searchExpanded || searchTerm
                      ? 'text-[#FF6B00] bg-[#FF6B00]/10'
                      : isDarkArena
                        ? 'text-slate-200 hover:bg-white/10'
                        : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Search className="w-[19px] h-[19px]" />
                </button>

                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  aria-label={isHi ? 'नई डायरेक्ट चैट' : 'New direct chat'}
                  className={`min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center transition cursor-pointer ${
                    isDarkArena
                      ? 'text-slate-200 hover:bg-white/10'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <UserPlus className="w-[19px] h-[19px]" />
                </button>

                <div ref={sidebarMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setSidebarMenuOpen((p) => !p)}
                    aria-label={isHi ? 'चैट विकल्प' : 'More chat options'}
                    className={`relative min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center transition cursor-pointer ${
                      isDarkArena
                        ? 'text-slate-200 hover:bg-white/10'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <MoreVertical className="w-[19px] h-[19px]" />
                    {requestCount > 0 && (
                      <span
                        aria-label={`${requestCount} pending requests`}
                        className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ${
                          isDarkArena ? 'ring-[#0B1018]' : 'ring-white'
                        }`}
                      />
                    )}
                  </button>

                  {sidebarMenuOpen && (
                    <div
                      className={`absolute right-0 mt-1 w-56 rounded-2xl border shadow-2xl py-1.5 z-30 text-xs font-semibold ${
                        isDarkArena
                          ? 'bg-[#151A24] border-white/10 text-slate-100'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarMenuOpen(false);
                          setNewChatOpen(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 ${
                          isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                        }`}
                      >
                        <UserPlus className="w-4 h-4 text-[#FF6B00]" />
                        <span>{isHi ? 'नई डायरेक्ट चैट' : 'New Direct Chat'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarMenuOpen(false);
                          openCreateGroupModal();
                        }}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 ${
                          isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                        }`}
                      >
                        <Users className="w-4 h-4 text-[#FF6B00]" />
                        <span>
                          {isHi ? 'टीम चैट बनाएं' : 'Create Team Chat'}
                          {groupCount > 0 ? ` (${groupCount})` : ''}
                        </span>
                      </button>
                      <div
                        className={`my-1 border-t ${
                          isDarkArena ? 'border-white/10' : 'border-slate-100'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarMenuOpen(false);
                          setFilterPill('requests');
                        }}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 ${
                          isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Mail className="w-4 h-4 text-slate-400" />
                          <span>{isHi ? 'संदेश व टीम अनुरोध' : 'Message & Team Requests'}</span>
                        </span>
                        {requestCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold tabular-nums">
                            {requestCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarMenuOpen(false);
                          setFilterPill('archived');
                        }}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 ${
                          isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Archive className="w-4 h-4 text-slate-400" />
                          <span>{isHi ? 'आर्काइव चैट्स' : 'Archived Chats'}</span>
                        </span>
                        {archivedCount > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                              isDarkArena
                                ? 'bg-white/10 text-slate-300'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {archivedCount}
                          </span>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Expandable Inline Search Bar */}
            {(searchExpanded || Boolean(searchTerm)) && (
              <div className="px-4 pt-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    ref={sidebarSearchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={isHi ? 'खिलाड़ी या टीम खोजें...' : 'Search players or teams...'}
                    className={`w-full min-h-[38px] pl-9 pr-8 text-xs rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40 ${
                      isDarkArena
                        ? 'bg-[#141821] border-white/10 text-white placeholder:text-slate-500'
                        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white'
                    }`}
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Filter Pills Row: All | Direct | Teams | Tournaments with icons */}
            <div className="px-4 pt-3 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x">
              {filterPillDefs.map((pill) => {
                const isActive = filterPill === pill.id;
                const PillIcon = pill.icon;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={(e) => {
                      setFilterPill(pill.id);
                      scrollTabIntoSmartView(e.currentTarget);
                    }}
                    className={`min-h-[38px] px-4 rounded-full border text-[13px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-[0_6px_16px_rgba(255,107,0,0.28)]'
                        : isDarkArena
                          ? 'bg-[#141A27] border-white/10 text-slate-200 hover:bg-[#1C2435]'
                          : 'bg-white border-slate-200/80 text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.06)] hover:bg-slate-50'
                    }`}
                  >
                    <PillIcon className="w-[15px] h-[15px] shrink-0" />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>

            {(filterPill === 'requests' || filterPill === 'archived') && (
              <div
                className={`mx-4 mt-1 mb-1 px-3 py-1.5 rounded-xl flex items-center justify-between text-xs border ${
                  isDarkArena
                    ? 'bg-[#141821] border-white/10 text-slate-200'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <span className="font-semibold">
                  {filterPill === 'requests'
                    ? isHi
                      ? `संदेश व टीम अनुरोध (${requestCount})`
                      : `Message & Team Requests (${requestCount})`
                    : isHi
                      ? `आर्काइव चैट्स (${archivedCount})`
                      : `Archived Chats (${archivedCount})`}
                </span>
                <button
                  type="button"
                  onClick={() => setFilterPill('all')}
                  className="text-[#FF6B00] font-bold hover:underline cursor-pointer"
                >
                  {isHi ? 'सभी पर वापस' : 'Back to All'}
                </button>
              </div>
            )}
          </div>

          {/* Scrollable List Body: Your Note Strip + Invite Banner + Conversations */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-thin">
            {filterPill !== 'requests' && filterPill !== 'archived' && (
              <ChatQuickStrip
                isDarkArena={isDarkArena}
                isHi={isHi}
                currentUser={{
                  id: customerUser.id,
                  name: customerUser.name,
                  avatarUrl: customerUser.avatarUrl,
                }}
                huddleGroups={huddleGroups}
                conversations={conversations}
                onOpenHuddle={(group) => {
                  if (customerUser?.id && group.isOwn) {
                    group.items?.forEach((it) => markOwnHuddleSeenLocally(customerUser.id, it.id));
                  }
                  setViewingHuddleItemId(group.items?.[0]?.id || null);
                  setViewingHuddleGroup(group);
                }}
                onAddNote={() => setCreateHuddleOpen(true)}
                onOpenConversation={(cid) => navigate(`/messages/${encodeURIComponent(cid)}`)}
                onOpenMore={() => setNewChatOpen(true)}
              />
            )}

            {filterPill !== 'requests' && filterPill !== 'archived' && (
              <ChatInviteBanner
                isDarkArena={isDarkArena}
                banner={activeInviteBanner}
                onDismiss={(bid) => setDismissedBannerIds((prev) => [...prev, bid])}
              />
            )}

            <div
              className={`mt-1 divide-y ${
                isDarkArena ? 'divide-white/[0.07]' : 'divide-slate-100'
              }`}
            >
              {loadingConvs ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-[#FF6B00]" />
                </div>
              ) : displayedConversations.length === 0 ? (
                <div className="p-8 text-center space-y-2.5">
                  <MessageCircle
                    className={`w-8 h-8 mx-auto ${
                      isDarkArena ? 'text-slate-600' : 'text-slate-300'
                    }`}
                  />
                  <p
                    className={`text-xs font-semibold ${
                      isDarkArena ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {filterPill === 'teams'
                      ? isHi
                        ? 'अभी कोई टीम चैट नहीं है'
                        : 'No team chats yet'
                      : filterPill === 'tournaments'
                        ? isHi
                          ? 'अभी कोई टूर्नामेंट चैट नहीं है'
                          : 'No tournament chats yet'
                        : filterPill === 'direct'
                          ? isHi
                            ? 'अभी कोई डायरेक्ट चैट नहीं है'
                            : 'No direct chats yet'
                          : filterPill === 'requests'
                            ? isHi
                              ? 'कोई लंबित संदेश या टीम अनुरोध नहीं'
                              : 'No pending message or team requests'
                            : filterPill === 'archived'
                              ? isHi
                                ? 'कोई आर्काइव चैट नहीं'
                                : 'No archived chats'
                              : isHi
                                ? 'अभी कोई बातचीत नहीं है'
                                : 'No conversations yet'}
                  </p>
                  {(filterPill === 'all' || filterPill === 'direct') && (
                    <button
                      type="button"
                      onClick={() => setNewChatOpen(true)}
                      className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                    >
                      {isHi ? 'नई चैट शुरू करें' : 'Start a conversation'}
                    </button>
                  )}
                  {filterPill === 'teams' && (
                    <button
                      type="button"
                      onClick={openCreateGroupModal}
                      className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                    >
                      {isHi ? 'टीम चैट बनाएं' : 'Create a Team'}
                    </button>
                  )}
                  {filterPill === 'tournaments' && (
                    <Link
                      to="/tournaments"
                      className="inline-block text-xs font-bold text-[#FF6B00] hover:underline"
                    >
                      {isHi ? 'टूर्नामेंट देखें' : 'Browse Tournaments'}
                    </Link>
                  )}
                </div>
              ) : (
                displayedConversations.map((conv) => {
                  const isSelected = conv.id === conversationId;
                  const isGroup = conv.conversationType === 'group';
                  const isTournamentGroup = isGroup && isTournamentConversation(conv);
                  const displayName = isGroup
                    ? conv.group?.name || 'Sports Team'
                    : conv.peer?.name || 'Athlete';
                  const avatarSrc = isGroup ? conv.group?.avatarUrl : conv.peer?.avatarUrl;
                  const hasUnread =
                    conv.unreadCount > 0 ||
                    conv.isMarkedUnread ||
                    Boolean(conv.isGroupInvitePending);

                  const senderPrefix =
                    isGroup &&
                    conv.lastMessageSenderName &&
                    conv.lastMessageType !== 'system' &&
                    conv.lastMessageText
                      ? conv.lastMessageSenderId === customerUser.id
                        ? 'You: '
                        : `${conv.lastMessageSenderName.trim().split(/\s+/)[0]}: `
                      : '';

                  const previewText = conv.isGroupInvitePending
                    ? `Invited by ${conv.group?.invitedBy?.name || 'a member'} · Tap to accept`
                    : conv.lastMessageType === 'huddle_mention' &&
                        conv.lastMessageSenderId === customerUser.id
                      ? `You mentioned @${conv.peer?.username || conv.peer?.name || 'user'} in your Huddle`
                      : conv.lastMessageText ||
                      (conv.lastMessageType === 'video'
                        ? 'Video'
                        : conv.lastMessageType === 'image'
                          ? 'Photo'
                          : conv.lastMessageType === 'audio'
                            ? 'Voice note'
                            : isGroup
                              ? `${conv.group?.memberCount || 0} members`
                              : formatPresenceStatus(conv.peer, false));

                  const isSentByMe =
                    !conv.isGroupInvitePending &&
                    conv.lastMessageSenderId === customerUser.id &&
                    Boolean(conv.lastMessageText || conv.lastMessageType !== 'text');

                  const metaLabel = isTournamentGroup
                    ? `Tournament • ${conv.group?.memberCount || 0} members`
                    : isGroup
                      ? `Team • ${conv.group?.memberCount || 0} members`
                      : 'Direct Message';

                  const verifiedKind: 'team' | 'tournament' | 'player' | null = isGroup
                    ? conv.group?.isVerified
                      ? conv.group?.verifiedType === 'tournament' || isTournamentGroup
                        ? 'tournament'
                        : 'team'
                      : null
                    : conv.peer?.isVerifiedPlayer
                      ? 'player'
                      : null;
                  const isPinnedHighlight = Boolean(conv.isPinned) && !isSelected;

                  return (
                    <div
                      key={conv.id}
                      role="button"
                      tabIndex={0}
                      onPointerEnter={() => prefetchConversationAndMedia(conv.id)}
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
                        prefetchConversationAndMedia(conv.id);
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
                      className={`w-full text-left px-4 py-3 flex items-center gap-3.5 transition-all duration-200 select-none cursor-pointer ${
                        isSelected
                          ? isDarkArena
                            ? 'bg-gradient-to-r from-[#FF6B00]/[0.14] to-white/[0.03] border-l-2 border-l-[#FF6B00]'
                            : 'bg-[#FFF5EC]'
                          : isPinnedHighlight
                            ? isDarkArena
                              ? 'bg-[#FF6B00]/[0.09] hover:bg-[#FF6B00]/[0.14]'
                              : 'bg-[#FFF5EC] hover:bg-[#FFEDE0]'
                            : isDarkArena
                              ? 'hover:bg-white/[0.045] active:bg-white/[0.08]'
                              : 'hover:bg-slate-50 active:bg-slate-100'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <div
                          className={`w-[56px] h-[56px] rounded-full p-[2.5px] flex items-center justify-center ${
                            conv.isPinned && isGroup
                              ? 'bg-gradient-to-tr from-[#FF6B00] via-[#F59E0B] to-[#06B6D4]'
                              : isGroup
                                ? isTournamentGroup
                                  ? 'bg-slate-200/90'
                                  : isDarkArena
                                    ? 'bg-white/15'
                                    : 'bg-slate-200/80'
                                : isDarkArena
                                  ? 'bg-white/10'
                                  : 'bg-slate-100'
                          }`}
                        >
                          <div
                            className={`w-full h-full rounded-full flex items-center justify-center overflow-hidden ${
                              isDarkArena
                                ? 'bg-[#141923] text-white border border-[#0B1018]'
                                : 'bg-slate-900 text-white border border-white'
                            }`}
                          >
                            <AppImage
                              src={avatarSrc}
                              alt={displayName}
                              name={displayName}
                              variant={isGroup ? 'team' : 'avatar'}
                              fallbackMode="initials"
                              singleInitial
                              maxWidth={128}
                              loading="eager"
                              showSkeleton={false}
                              className="w-full h-full rounded-full text-base font-extrabold"
                              fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                            />
                          </div>
                        </div>
                        {!isGroup && conv.peer?.isOnline && (
                          <span
                            aria-label="Online"
                            className={`absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 ${
                              isDarkArena ? 'border-[#0B1018]' : 'border-white'
                            }`}
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* Row 1: Name + Purple Verified Badge + Pin + Time */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex items-center gap-1">
                            <p
                              className={`text-[15.5px] leading-tight font-extrabold tracking-[-0.015em] truncate ${
                                isDarkArena ? 'text-white' : 'text-[#0B162B]'
                              }`}
                            >
                              {displayName}
                            </p>
                            {verifiedKind && (
                              <BadgeCheck
                                aria-label={
                                  verifiedKind === 'tournament'
                                    ? 'Verified Tournament'
                                    : verifiedKind === 'player'
                                      ? 'Verified Player'
                                      : 'Verified Team'
                                }
                                className={`w-[17px] h-[17px] stroke-white shrink-0 ${
                                  verifiedKind === 'tournament'
                                    ? 'text-[#2563EB] fill-[#2563EB]'
                                    : verifiedKind === 'player'
                                      ? 'text-[#16A34A] fill-[#16A34A]'
                                      : 'text-[#7C3AED] fill-[#7C3AED]'
                                }`}
                              />
                            )}
                            {conv.isGroupInvitePending && (
                              <span className="px-1.5 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00] text-[9px] font-bold uppercase shrink-0">
                                Invite
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {conv.isPinned && (
                              <Pin
                                aria-label="Pinned chat"
                                className="w-3.5 h-3.5 text-[#FF6B00] rotate-45 fill-[#FF6B00]/20"
                              />
                            )}
                            {conv.isMuted && (
                              <BellOff
                                aria-label="Muted"
                                className="w-3.5 h-3.5 text-slate-400"
                              />
                            )}
                            <span
                              className={`text-[11.5px] tabular-nums ${
                                hasUnread
                                  ? isDarkArena
                                    ? 'text-slate-200 font-semibold'
                                    : 'text-slate-600 font-semibold'
                                  : isDarkArena
                                    ? 'text-slate-400'
                                    : 'text-slate-500'
                              }`}
                            >
                              {formatConversationListTime(conv.lastMessageAt)}
                            </span>
                          </div>
                        </div>

                        {/* Row 2: Type • Member Count Metadata Subtitle */}
                        <p
                          className={`text-[12px] leading-snug truncate mt-0.5 ${
                            isDarkArena ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {metaLabel}
                        </p>

                        {/* Row 3: Last Message Preview + Unread Orange Circle */}
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <div
                            className={`min-w-0 flex items-center gap-1.5 text-[13px] ${
                              hasUnread
                                ? isDarkArena
                                  ? 'font-semibold text-slate-100'
                                  : 'font-semibold text-slate-800'
                                : isDarkArena
                                  ? 'text-slate-300'
                                  : 'text-slate-700'
                            }`}
                          >
                            {isSentByMe && (
                              <CheckCheck
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  conv.lastMessageSeen ? 'text-sky-500' : 'text-slate-400'
                                }`}
                              />
                            )}
                            {conv.lastMessageType === 'video' && (
                              <VideoIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            )}
                            {conv.lastMessageType === 'image' && (
                              <ImageIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            )}
                            {conv.lastMessageType === 'audio' && (
                              <Mic className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            )}
                            {conv.lastMessageType === 'shared_tournament' && (
                              <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            )}
                            {(conv.lastMessageType === 'shared_post' ||
                              conv.lastMessageType === 'shared_player') && (
                              <FileText className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            )}
                            <p className="truncate">
                              {senderPrefix && (
                                <span
                                  className={
                                    isDarkArena ? 'text-white font-semibold' : 'text-[#0B162B] font-semibold'
                                  }
                                >
                                  {senderPrefix}
                                </span>
                              )}
                              {previewText}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {conv.unreadCount > 0 ? (
                              <span
                                className={`min-w-[24px] h-[24px] px-1.5 rounded-full text-white text-[12px] font-extrabold tabular-nums flex items-center justify-center shadow-sm ${
                                  conv.isMuted ? 'bg-slate-600' : 'bg-[#FF6B00]'
                                }`}
                              >
                                {conv.unreadCount}
                              </span>
                            ) : conv.isMarkedUnread || conv.isGroupInvitePending ? (
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                  conv.isMuted ? 'bg-slate-600' : 'bg-[#FF6B00]'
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
          </div>
        </aside>

        {/* Right Active Chat Thread */}
        <section
          onTouchStart={threadSwipeHandlers.onTouchStart}
          onTouchEnd={threadSwipeHandlers.onTouchEnd}
          className={`flex flex-col min-h-0 h-full overflow-hidden ${
            isDarkArena ? 'bg-[#080C13]' : 'bg-slate-50/50'
          } ${conversationId ? 'flex' : 'hidden md:flex'}`}
        >
          {!conversationId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                  isDarkArena ? 'bg-[#FF6B00]/15 text-[#FF6B00]' : 'bg-orange-50 text-[#EA580C]'
                }`}
              >
                <MessageCircle className="w-7 h-7" />
              </div>
              <h2
                className={`font-display font-bold text-lg ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
              >
                Your Sports Inbox
              </h2>
              <p
                className={`text-xs max-w-sm ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Message players, captains, academies, and tournament organizers in real time. Tap &amp; hold any chat or message for Instagram &amp; WhatsApp controls.
              </p>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer"
              >
                New Message
              </button>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div
                className={`shrink-0 px-3 sm:px-5 py-3 border-b flex items-center justify-between gap-2.5 z-20 ${
                  isDarkArena
                    ? 'bg-[#0E141E] border-white/[0.09]'
                    : 'bg-white border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate('/messages')}
                    aria-label="Back to conversations"
                    className={`md:hidden min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                      isDarkArena
                        ? 'text-slate-200 hover:bg-white/10'
                        : 'text-[#0B162B] hover:bg-slate-100'
                    }`}
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  {activeConv?.conversationType === 'group' && activeConv.group ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (suppressNextClickRef.current) return;
                        setGroupInfoOpen(true);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setConvActionTarget(activeConv);
                      }}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-full bg-[#0F172A] text-white text-sm font-bold flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                        <AppImage
                          src={activeConv.group.avatarUrl}
                          alt={activeConv.group.name}
                          name={activeConv.group.name}
                          variant="team"
                          fallbackMode="initials"
                          singleInitial
                          maxWidth={120}
                          showSkeleton={false}
                          className="w-full h-full rounded-full text-base font-extrabold"
                          fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                        />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`text-[17px] leading-tight font-extrabold tracking-tight truncate flex items-center gap-1.5 ${
                            isDarkArena ? 'text-white' : 'text-[#0B162B]'
                          }`}
                        >
                          <span className="truncate">{activeConv.group.name}</span>
                          {activeConv.group.isVerified && (
                            <BadgeCheck
                              aria-label={
                                activeConv.group.verifiedType === 'tournament' ||
                                isTournamentConversation(activeConv)
                                  ? 'Verified Tournament'
                                  : 'Verified Team'
                              }
                              className={`w-[17px] h-[17px] stroke-white shrink-0 ${
                                activeConv.group.verifiedType === 'tournament' ||
                                isTournamentConversation(activeConv)
                                  ? 'text-[#2563EB] fill-[#2563EB]'
                                  : 'text-[#7C3AED] fill-[#7C3AED]'
                              }`}
                            />
                          )}
                          {activeConv.isMuted && (
                            <BellOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </p>
                        <p
                          className={`text-[12px] font-medium truncate mt-0.5 ${
                            isDarkArena ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {peerTyping
                            ? typingUserName
                              ? `${typingUserName} is typing...`
                              : 'Someone is typing...'
                            : `${activeConv.group.memberCount} members${
                                activeConv.isGroupInvitePending ? ' · Pending Invite' : ''
                              }`}
                        </p>
                      </div>
                    </button>
                  ) : activeConv?.peer ? (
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
                          <AppImage
                            src={activeConv.peer.avatarUrl}
                            alt={activeConv.peer.name}
                            name={activeConv.peer.name}
                            variant="avatar"
                            maxWidth={120}
                            className="w-10 h-10 rounded-full text-sm font-bold"
                          />
                          {activeConv.peer.isOnline && (
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 ${
                                isDarkArena ? 'border-[#0C1018]' : 'border-white'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-bold truncate flex items-center gap-1.5 ${
                              isDarkArena ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            <span className="truncate">{activeConv.peer.name}</span>
                            {activeConv.peer.isVerifiedPlayer && (
                              <BadgeCheck
                                aria-label="Verified Player"
                                className="w-4 h-4 text-[#16A34A] fill-[#16A34A] stroke-white shrink-0"
                              />
                            )}
                            {activeConv.isMuted && (
                              <BellOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                          </p>
                          <p
                            className={`text-[11px] truncate ${
                              isDarkArena ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {formatPresenceStatus(activeConv.peer, peerTyping)}
                          </p>
                        </div>
                      </Link>
                    </div>
                  ) : null}
                </div>

                {(activeConv?.peer || (activeConv?.conversationType === 'group' && activeConv.group)) && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => showToast(isHi ? 'वॉइस कॉलिंग जल्द आ रही है।' : 'Voice calling coming soon.')}
                      aria-label="Voice call"
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer ${
                        isDarkArena
                          ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                          : 'border-slate-200 bg-white text-[#0B162B] hover:bg-slate-50 shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
                      }`}
                    >
                      <Phone className="w-[17px] h-[17px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => showToast(isHi ? 'वीडियो कॉलिंग जल्द आ रही है।' : 'Video calling coming soon.')}
                      aria-label="Video call"
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer ${
                        isDarkArena
                          ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                          : 'border-slate-200 bg-white text-[#0B162B] hover:bg-slate-50 shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
                      }`}
                    >
                      <VideoIcon className="w-[17px] h-[17px]" />
                    </button>
                    <div ref={headerMenuRef} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setHeaderMenuOpen((p) => !p)}
                        aria-label="Chat options"
                        className={`w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer ${
                          isDarkArena
                            ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                            : 'border-slate-200 bg-white text-[#0B162B] hover:bg-slate-50 shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
                        }`}
                      >
                        <MoreVertical className="w-[17px] h-[17px]" />
                      </button>

                    {headerMenuOpen && (
                      <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-30 text-xs font-semibold">
                        {activeConv.conversationType === 'group' && activeConv.group && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setHeaderMenuOpen(false);
                                setGroupInfoOpen(true);
                              }}
                              className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                            >
                              <Users className="w-4 h-4 text-[#EA580C] shrink-0" />
                              <span>Team Info &amp; Settings</span>
                            </button>
                            {!activeConv.isGroupInvitePending &&
                              activeConv.group.inviteToken &&
                              (activeConv.group.myRole === 'ADMIN' ||
                                activeConv.group.settings?.addMemberPermission === 'all') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHeaderMenuOpen(false);
                                    setGroupInviteShareOpen(true);
                                  }}
                                  className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                                >
                                  <Share2 className="w-4 h-4 text-slate-500 shrink-0" />
                                  <span>Share Team Link</span>
                                </button>
                              )}
                          </>
                        )}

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

                        {activeConv.peer && (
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
                        )}

                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            setHeaderMenuOpen(false);
                            setWallpaperModalOpen(true);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          <Palette className="w-4 h-4 text-[#EA580C]" />
                          <span>Chat Wallpaper</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => promptClearChat(activeConv)}
                          className="w-full px-3.5 py-2.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          <Eraser className="w-4 h-4 text-slate-500" />
                          <span>Clear Chat</span>
                        </button>

                        {activeConv.conversationType === 'group' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => promptLeaveGroup(activeConv)}
                              className="w-full px-3.5 py-2.5 text-left text-red-600 hover:bg-red-50 flex items-center gap-2.5"
                            >
                              <LogOut className="w-4 h-4" />
                              <span>Leave Team</span>
                            </button>
                            {activeConv.group?.myRole === 'ADMIN' && (
                              <button
                                type="button"
                                onClick={() => promptDisbandGroup(activeConv)}
                                className="w-full px-3.5 py-2.5 text-left text-red-600 font-bold hover:bg-red-50 flex items-center gap-2.5"
                              >
                                <Trash2 className="w-4 h-4" />
                                <span>Disband Team</span>
                              </button>
                            )}
                          </>
                        ) : activeConv.peer ? (
                          <>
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
                          </>
                        ) : null}
                      </div>
                    )}
                    </div>
                  </div>
                )}
              </div>

              {/* Group Invite Accept / Decline Banner */}
              {activeConv?.isGroupInvitePending && activeConv.group && (
                <div className="px-4 py-3 bg-orange-50 border-b border-orange-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="text-xs text-slate-800">
                    <p className="font-bold">
                      {activeConv.group.invitedBy?.name || 'A team member'} invited you to join "{activeConv.group.name}"
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Accept the request to view messages and participate in this team.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={groupActionBusy.acceptInvite || groupActionBusy.declineInvite}
                      onClick={() => handleAcceptGroupInvite(activeConv.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 disabled:opacity-60 inline-flex items-center gap-1"
                    >
                      {groupActionBusy.acceptInvite && <Loader2 className="w-3 h-3 animate-spin" />}
                      <span>Accept &amp; Join</span>
                    </button>
                    <button
                      type="button"
                      disabled={groupActionBusy.acceptInvite || groupActionBusy.declineInvite}
                      onClick={() => handleDeclineGroupInvite(activeConv.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {/* Message Request Banner (1:1 DM) */}
              {!activeConv?.isGroupInvitePending && activeConv?.isIncomingRequest && (
                <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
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

              {/* Pinned Message Banner */}
              {activeConv?.group?.pinnedMessage && !activeConv.isGroupInvitePending && (
                <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 min-w-0 text-xs">
                    <Pin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                    <span className="font-bold text-slate-800 shrink-0">
                      {activeConv.group.pinnedMessage.senderName}:
                    </span>
                    <span className="text-slate-600 truncate">
                      {activeConv.group.pinnedMessage.text}
                    </span>
                  </div>
                  {activeConv.group.myRole === 'ADMIN' && (
                    <button
                      type="button"
                      aria-label="Unpin message"
                      onClick={() =>
                        handlePinMessageAction(
                          { id: activeConv.group!.pinnedMessage!.id } as DirectMessageItem,
                          true
                        )
                      }
                      className="p-1 rounded-lg text-slate-500 hover:bg-slate-200 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {error && (
                <div className="mx-4 mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              {/* Messages Feed with layered custom wallpaper & transparency */}
              {(() => {
                const wpLayers = getChatWallpaperLayers(chatWallpaperConfig, isDarkArena);
                return (
              <div
                style={wpLayers.baseStyle}
                className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
              >
                <div
                  aria-hidden="true"
                  style={wpLayers.patternStyle}
                  className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-150"
                />
                {activeStickyDate && !loadingMsgs && messages.length > 0 && (
                  <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20">
                    <span
                      className={`px-3.5 py-1 rounded-full text-[11px] font-bold shadow-[0_2px_8px_rgba(15,23,42,0.08)] backdrop-blur-md ${
                        isDarkArena
                          ? 'bg-[#141923]/90 text-slate-200 border border-white/10'
                          : 'bg-white/95 text-[#1E293B] border border-slate-100'
                      }`}
                    >
                      {activeStickyDate}
                    </span>
                  </div>
                )}

                <div
                  ref={messagesListRef}
                  onScroll={() => {
                    const el = messagesListRef.current;
                    if (!el) return;
                    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                    const nearBottom = distanceFromBottom < 120;
                    stickToBottomRef.current = nearBottom;
                    setShowScrollToBottom(!nearBottom);
                    if (nearBottom) {
                      setUnreadNewMsgsCount(0);
                    }

                    const dateEls = el.querySelectorAll<HTMLElement>('[data-msg-date]');
                    const containerTop = el.getBoundingClientRect().top + 16;
                    let topDate: string | null = null;
                    for (let i = 0; i < dateEls.length; i += 1) {
                      const node = dateEls[i];
                      const rect = node.getBoundingClientRect();
                      if (rect.top <= containerTop && rect.bottom >= containerTop - 48) {
                        topDate = node.dataset.msgDate || null;
                      } else if (rect.top > containerTop) {
                        if (!topDate) topDate = node.dataset.msgDate || null;
                        break;
                      }
                    }
                    if (topDate) {
                      setActiveStickyDate(topDate);
                      if (stickyDateHideTimerRef.current) {
                        window.clearTimeout(stickyDateHideTimerRef.current);
                      }
                      stickyDateHideTimerRef.current = window.setTimeout(() => {
                        setActiveStickyDate(null);
                      }, 1200);
                    }
                  }}
                  className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-thin px-3.5 sm:px-5 py-3.5"
                >
                  {loadingMsgs ? (
                    <div className="space-y-3 py-2 animate-pulse" aria-label="Loading messages">
                      {[
                        { mine: false, w: 'w-48' },
                        { mine: true, w: 'w-56' },
                        { mine: false, w: 'w-64' },
                        { mine: true, w: 'w-40' },
                        { mine: false, w: 'w-52' },
                        { mine: true, w: 'w-60' },
                      ].map((sk, idx) => (
                        <div
                          key={idx}
                          className={`flex ${sk.mine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`h-11 ${sk.w} rounded-2xl ${
                              sk.mine ? 'bg-slate-300/80 rounded-br-sm' : 'bg-slate-200/80 rounded-bl-sm'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-10">
                      Say hello to start chatting!
                    </p>
                  ) : (
                    messages.map((m, idx) => {
                      const prevMsg = idx > 0 ? messages[idx - 1] : null;
                      const prevDateKey = prevMsg ? getLocalDateKey(prevMsg.createdAt) : '';
                      const currDateKey = getLocalDateKey(m.createdAt);
                      const showDateSeparator =
                        Boolean(currDateKey) && (idx === 0 || prevDateKey !== currDateKey);
                      const datePillLabel = showDateSeparator ? formatDateSeparator(m.createdAt) : '';
                      const rowDateLabel = formatDateSeparator(m.createdAt);

                      const isSameSenderPrev =
                        Boolean(prevMsg) &&
                        prevMsg!.messageType !== 'system' &&
                        prevMsg!.senderUserId === m.senderUserId &&
                        prevDateKey === currDateKey &&
                        Math.abs(
                          new Date(m.createdAt).getTime() - new Date(prevMsg!.createdAt).getTime()
                        ) < 180_000;
                      const isFirstInGroup = !isSameSenderPrev;
                      const showUnreadDivider =
                        unreadDividerInfo?.firstUnreadId === m.id && unreadDividerInfo.count > 0;

                      if (m.messageType === 'system') {
                        return (
                          <React.Fragment key={m.id}>
                            {showDateSeparator && datePillLabel && (
                              <div className="flex justify-center py-2">
                                <span
                                  className={`px-3.5 py-1 rounded-full text-[12px] font-bold shadow-[0_2px_8px_rgba(15,23,42,0.08)] ${
                                    isDarkArena
                                      ? 'bg-[#141923] text-slate-300 border border-white/[0.08]'
                                      : 'bg-white text-[#1E293B]'
                                  }`}
                                >
                                  {datePillLabel}
                                </span>
                              </div>
                            )}
                            <div className="flex justify-center py-1.5">
                              <span
                                className={`px-4 py-1.5 rounded-full text-[12px] font-semibold text-center max-w-[85%] shadow-[0_1px_4px_rgba(15,23,42,0.06)] ${
                                  isDarkArena
                                    ? 'bg-[#182132]/90 text-slate-200 border border-white/[0.08]'
                                    : 'bg-[#EDF1F7]/95 text-[#1E293B]'
                                }`}
                              >
                                {m.text.replace(/\bthe group\b/gi, 'the team')}
                              </span>
                            </div>
                          </React.Fragment>
                        );
                      }

                      const isMine = m.senderUserId === customerUser.id;
                      const isGroupMsg = activeConv?.conversationType === 'group';
                      const reactions = m.reactions || [];
                      const swipeDx = swipeReplyOffset?.id === m.id ? swipeReplyOffset.dx : 0;
                      const huddlePayload =
                        (m.messageType === 'shared_huddle' || m.messageType === 'story_reshare') &&
                        m.sharedPayload
                          ? (m.sharedPayload as SharedHuddlePayload)
                          : null;
                      const huddleMentionPayload =
                        m.messageType === 'huddle_mention' && m.sharedPayload
                          ? (m.sharedPayload as HuddleMentionPayload)
                          : null;
                      const postMentionPayload =
                        m.messageType === 'post_mention' && m.sharedPayload
                          ? (m.sharedPayload as Record<string, any>)
                          : null;
                      const postPayload =
                        (m.messageType === 'shared_post' || m.messageType === 'post_share') &&
                        m.sharedPayload
                          ? (m.sharedPayload as SharedPostPayload)
                          : null;
                      const reelPayload =
                        m.messageType === 'shared_reel' && m.sharedPayload
                          ? (m.sharedPayload as SharedReelPayload)
                          : null;
                      const matchPayload =
                        m.messageType === 'shared_match' && m.sharedPayload
                          ? (m.sharedPayload as SharedMatchPayload)
                          : null;
                      const tournamentPayload =
                        m.messageType === 'shared_tournament' && m.sharedPayload
                          ? (m.sharedPayload as SharedTournamentPayload)
                          : null;
                      const academyPayload =
                        m.messageType === 'shared_academy' && m.sharedPayload
                          ? (m.sharedPayload as SharedAcademyPayload)
                          : null;
                      const playerPayload =
                        m.messageType === 'shared_player' && m.sharedPayload
                          ? (m.sharedPayload as SharedPlayerPayload)
                          : null;
                      const groupInvitePayload =
                        m.messageType === 'group_invite' && m.sharedPayload
                          ? (m.sharedPayload as GroupInvitePayload)
                          : null;

                      const huddleAspect = huddlePayload
                        ? huddlePayload.aspectRatio ||
                          (huddlePayload.mediaType === 'text'
                            ? '9:16'
                            : huddlePayload.mediaWidth && huddlePayload.mediaHeight
                              ? huddlePayload.mediaHeight > huddlePayload.mediaWidth * 1.35
                                ? '9:16'
                                : huddlePayload.mediaWidth > huddlePayload.mediaHeight * 1.35
                                  ? '16:9'
                                  : huddlePayload.mediaHeight > huddlePayload.mediaWidth
                                    ? '4:5'
                                    : '1:1'
                              : '9:16')
                        : '9:16';

                      const huddleSizeClass =
                        huddleAspect === '9:16'
                          ? 'w-[152px] sm:w-[172px] aspect-[9/16]'
                          : huddleAspect === '4:5'
                            ? 'w-[176px] sm:w-[196px] aspect-[4/5]'
                            : huddleAspect === '1:1'
                              ? 'w-[186px] sm:w-[208px] aspect-square'
                              : 'w-[228px] sm:w-[256px] aspect-video';

                      const postLeadMedia = postPayload?.mediaItems?.[0];

                      return (
                        <React.Fragment key={m.id}>
                          {showDateSeparator && datePillLabel && (
                            <div className="flex justify-center py-2.5">
                              <span
                                className={`px-3.5 py-1 rounded-full text-[12px] font-bold shadow-[0_2px_8px_rgba(15,23,42,0.08)] ${
                                  isDarkArena
                                    ? 'bg-[#141923]/90 text-slate-300 border border-white/[0.08]'
                                    : 'bg-white text-[#1E293B]'
                                }`}
                              >
                                {datePillLabel}
                              </span>
                            </div>
                          )}
                          {showUnreadDivider && unreadDividerInfo && (
                            <div className="my-2 flex items-center gap-2">
                              <div
                                className={`flex-1 h-px ${
                                  isDarkArena ? 'bg-orange-500/35' : 'bg-orange-400/50'
                                }`}
                              />
                              <span
                                className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  isDarkArena
                                    ? 'bg-[#EA580C]/20 text-orange-300 border border-[#EA580C]/35'
                                    : 'bg-orange-50 text-[#EA580C] border border-orange-200'
                                }`}
                              >
                                {unreadDividerInfo.count} Unread{' '}
                                {unreadDividerInfo.count === 1 ? 'Message' : 'Messages'}
                              </span>
                              <div
                                className={`flex-1 h-px ${
                                  isDarkArena ? 'bg-orange-500/35' : 'bg-orange-400/50'
                                }`}
                              />
                            </div>
                          )}
                          <div
                            data-msg-date={rowDateLabel || undefined}
                            className={`cv-chat-msg group/msg relative flex flex-col ${
                              isMine ? 'items-end' : 'items-start'
                            } ${idx === 0 ? '' : isFirstInGroup ? 'mt-3' : 'mt-0.5'}`}
                          >
                            {swipeDx > 8 && (
                              <span
                                aria-hidden="true"
                                style={{ opacity: Math.min(1, swipeDx / 48) }}
                                className={`pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition ${
                                  swipeDx >= 48
                                    ? 'bg-[#EA580C] text-white shadow-sm'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                <Reply className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <div
                              className={`flex items-start gap-2.5 ${
                                isGroupMsg && !isMine
                                  ? 'max-w-[88%] sm:max-w-[74%]'
                                  : 'max-w-[82%] sm:max-w-[70%]'
                              }`}
                            >
                              {isGroupMsg && !isMine && (
                                isFirstInGroup ? (
                                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 mt-0.5 shadow-sm">
                                    <AppImage
                                      src={m.sender?.avatarUrl}
                                      alt={m.sender?.name || 'Member'}
                                      name={m.sender?.name || 'Member'}
                                      variant="avatar"
                                      maxWidth={96}
                                      className="w-full h-full rounded-full text-[11px] font-extrabold"
                                      fallbackClassName="bg-[#FF6B00] text-white"
                                    />
                                  </div>
                                ) : (
                                  <div className="w-8 shrink-0" aria-hidden="true" />
                                )
                              )}
                              <div className={`relative flex flex-col min-w-0 max-w-full ${isMine ? 'items-end' : 'items-start'}`}>
                            <div
                              onContextMenu={(e) => {
                                e.preventDefault();
                                if (m._optimisticStatus) return;
                                setMsgActionTarget(m);
                              }}
                              onTouchStart={(e) => {
                                e.stopPropagation();
                                if (m._optimisticStatus) return;
                                if (e.touches.length === 1) {
                                  const t = e.touches[0];
                                  bubbleSwipeRef.current = {
                                    id: m.id,
                                    startX: t.clientX,
                                    startY: t.clientY,
                                    triggered: false,
                                    lockedAxis: null,
                                  };
                                  startLongPress(t.clientX, t.clientY, () => setMsgActionTarget(m));
                                }
                              }}
                              onTouchMove={(e) => {
                                e.stopPropagation();
                                if (e.touches.length !== 1) return;
                                const t = e.touches[0];
                                moveLongPress(t.clientX, t.clientY);
                                const bs = bubbleSwipeRef.current;
                                if (!bs || bs.id !== m.id || m._optimisticStatus) return;
                                const dx = t.clientX - bs.startX;
                                const dy = t.clientY - bs.startY;
                                if (!bs.lockedAxis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
                                  bs.lockedAxis =
                                    dx > 6 && Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
                                }
                                if (bs.lockedAxis === 'x') {
                                  clearLongPressTimer();
                                  const clamped = Math.min(72, Math.max(0, dx));
                                  setSwipeReplyOffset({ id: m.id, dx: clamped });
                                  if (clamped >= 48 && !bs.triggered) {
                                    bs.triggered = true;
                                    hapticLight();
                                  }
                                }
                              }}
                              onTouchEnd={(e) => {
                                e.stopPropagation();
                                clearLongPressTimer();
                                const bs = bubbleSwipeRef.current;
                                if (bs && bs.id === m.id && bs.triggered && !m._optimisticStatus) {
                                  setReplyingTo(m);
                                  window.setTimeout(() => textInputRef.current?.focus(), 60);
                                }
                                bubbleSwipeRef.current = null;
                                setSwipeReplyOffset(null);
                              }}
                              onTouchCancel={(e) => {
                                e.stopPropagation();
                                clearLongPressTimer();
                                bubbleSwipeRef.current = null;
                                setSwipeReplyOffset(null);
                              }}
                              style={
                                swipeDx > 0
                                  ? { transform: `translateX(${swipeDx}px)`, transition: 'none' }
                                  : undefined
                              }
                              className={`max-w-full min-w-[108px] rounded-[18px] overflow-hidden select-none transition ${
                                isMine
                                  ? isDarkArena
                                    ? 'bg-[#1D2433] text-white border border-white/[0.08] shadow-sm'
                                    : 'bg-[#111C2D] text-white shadow-[0_4px_12px_rgba(11,22,43,0.18)]'
                                  : isDarkArena
                                    ? 'bg-[#131822] border border-white/[0.08] text-slate-100 shadow-sm'
                                    : 'bg-white border border-slate-100/90 text-[#0B162B] shadow-[0_2px_10px_rgba(15,23,42,0.07)]'
                              } ${m._optimisticStatus === 'failed' ? 'ring-1 ring-red-400' : ''}`}
                            >
                          {isGroupMsg && !isMine && isFirstInGroup && m.sender?.name && (
                            <p className="px-3.5 pt-2.5 text-[12.5px] leading-tight font-bold text-[#FF6B00] truncate">
                              {m.sender.name}
                            </p>
                          )}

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

                          {/* Interactive Shared Huddle Card (exact Instagram-like aspect ratio, NO link below) */}
                          {huddlePayload && (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                openSharedHuddle(huddlePayload.huddleId);
                              }}
                              aria-label="Open shared Huddle"
                              className={`relative block overflow-hidden bg-slate-950 text-left group ${huddleSizeClass}`}
                            >
                              {huddlePayload.mediaType === 'text' ? (
                                <div
                                  className={`w-full h-full flex items-center justify-center p-4 text-center text-white ${
                                    HUDDLE_CARD_BG_MAP[huddlePayload.textCard?.bgStyle || 'ember'] ||
                                    HUDDLE_CARD_BG_MAP.ember
                                  }`}
                                >
                                  <p className="font-display text-sm font-bold leading-snug line-clamp-5 break-words">
                                    {huddlePayload.textCard?.text || huddlePayload.caption || 'Huddle'}
                                  </p>
                                </div>
                              ) : huddlePayload.mediaType === 'video' ? (
                                <>
                                  <VideoThumbnail
                                    videoUrl={huddlePayload.mediaUrl}
                                    thumbnailUrl={huddlePayload.thumbnailUrl}
                                    alt={huddlePayload.authorName || 'Huddle video'}
                                    maxWidth={480}
                                    className="w-full h-full"
                                    imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <span className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center border border-white/25">
                                      <Play className="w-4 h-4 fill-white ml-0.5" />
                                    </span>
                                  </div>
                                </>
                              ) : (
                                <AppImage
                                  src={huddlePayload.mediaUrl || huddlePayload.thumbnailUrl}
                                  alt={huddlePayload.authorName || 'Shared Huddle'}
                                  variant="post"
                                  maxWidth={540}
                                  showRetryButton
                                  onLoadSuccess={() => {
                                    if (stickToBottomRef.current) scrollToLatestMessage(true);
                                  }}
                                  className="w-full h-full"
                                  imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                                />
                              )}

                              {/* Top Author Overlay */}
                              <div className="absolute top-0 inset-x-0 p-2 bg-gradient-to-b from-black/75 via-black/35 to-transparent flex items-center gap-1.5 text-white">
                                <AppImage
                                  src={huddlePayload.authorAvatarUrl}
                                  alt={huddlePayload.authorName || 'User'}
                                  name={huddlePayload.authorName || 'User'}
                                  variant="avatar"
                                  maxWidth={80}
                                  className="w-5 h-5 rounded-full border border-white/40 text-[9px] font-bold shrink-0"
                                />
                                <span className="text-[10px] font-bold truncate flex-1">
                                  {huddlePayload.authorUsername
                                    ? `@${huddlePayload.authorUsername}`
                                    : huddlePayload.authorName}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-white/20 backdrop-blur-xs text-[8px] font-bold uppercase tracking-wider shrink-0">
                                  Huddle
                                </span>
                              </div>

                              {/* Bottom Caption Overlay */}
                              {huddlePayload.caption && huddlePayload.mediaType !== 'text' && (
                                <div className="absolute bottom-0 inset-x-0 p-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                                  <p className="text-[11px] leading-snug line-clamp-2">
                                    {huddlePayload.caption}
                                  </p>
                                </div>
                              )}

                              {openingHuddleId === huddlePayload.huddleId && (
                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                  <Loader2 className="w-5 h-5 animate-spin text-white" />
                                </div>
                              )}
                            </button>
                          )}

                          {/* Interactive Huddle Mention Card with Add to your Huddle CTA */}
                          {huddleMentionPayload && (() => {
                            const mentionHandle =
                              huddleMentionPayload.authorUsername || huddleMentionPayload.authorName || 'Someone';
                            const mentionAgeMin = huddleMentionPayload.createdAt
                              ? Math.floor((Date.now() - new Date(huddleMentionPayload.createdAt).getTime()) / 60000)
                              : null;
                            const mentionTimeLabel =
                              mentionAgeMin === null || !Number.isFinite(mentionAgeMin) || mentionAgeMin < 0
                                ? ''
                                : mentionAgeMin < 1
                                  ? 'now'
                                  : mentionAgeMin < 60
                                    ? `${mentionAgeMin}m`
                                    : `${Math.floor(mentionAgeMin / 60)}h`;
                            const mentionAspect =
                              huddleMentionPayload.aspectRatio ||
                              (huddleMentionPayload.mediaType === 'text'
                                ? '9:16'
                                : huddleMentionPayload.mediaWidth && huddleMentionPayload.mediaHeight
                                  ? huddleMentionPayload.mediaHeight > huddleMentionPayload.mediaWidth * 1.35
                                    ? '9:16'
                                    : huddleMentionPayload.mediaWidth > huddleMentionPayload.mediaHeight * 1.35
                                      ? '16:9'
                                      : huddleMentionPayload.mediaHeight > huddleMentionPayload.mediaWidth
                                        ? '4:5'
                                        : '1:1'
                                  : '9:16');
                            const mentionSizeClass =
                              mentionAspect === '9:16'
                                ? 'w-[180px] sm:w-[200px] aspect-[9/16]'
                                : mentionAspect === '4:5'
                                  ? 'w-[190px] sm:w-[210px] aspect-[4/5]'
                                  : mentionAspect === '1:1'
                                    ? 'w-[196px] sm:w-[216px] aspect-square'
                                    : 'w-[228px] sm:w-[252px] aspect-video';
                            const isExpiredMention = Boolean(
                              huddleMentionPayload.expiresAt &&
                                new Date(huddleMentionPayload.expiresAt).getTime() <= Date.now()
                            );
                            const isMentionSender =
                              isMine || huddleMentionPayload.authorUserId === customerUser?.id;
                            const targetMentionHandle =
                              huddleMentionPayload.mentionedUsername ||
                              huddleMentionPayload.mentionedName ||
                              activeConv?.peer?.username ||
                              activeConv?.peer?.name ||
                              'user';
                            const formattedMentionHandle = mentionHandle.startsWith('@')
                              ? mentionHandle
                              : `@${mentionHandle}`;
                            const formattedTargetHandle = targetMentionHandle.startsWith('@')
                              ? targetMentionHandle
                              : `@${targetMentionHandle}`;
                            const isLoadingReshare = loadingReshareHuddleId === huddleMentionPayload.huddleId;
                            const mentionUnavailable =
                              isExpiredMention ||
                              huddleMentionPayload.contentStatus === 'deleted' ||
                              huddleMentionPayload.contentStatus === 'expired' ||
                              huddleMentionPayload.contentStatus === 'restricted';
                            const canReshareStory =
                              !mentionUnavailable && huddleMentionPayload.canReshare !== false;
                            return (
                              <div className="p-3 w-[236px] sm:w-[260px] space-y-2.5 border-l-[3px] border-[#FF6B00] rounded-l-sm">
                                <div className="flex items-start gap-2.5">
                                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                                    <AtSign className="w-4 h-4 stroke-[2.6]" />
                                  </span>
                                  <p
                                    className={`text-[12.5px] leading-snug font-semibold ${
                                      isMine || isDarkArena ? 'text-slate-100' : 'text-slate-800'
                                    }`}
                                  >
                                    {isMentionSender ? (
                                      <>
                                        You mentioned{' '}
                                        <span className="font-extrabold text-[#FF6B00]">
                                          {formattedTargetHandle}
                                        </span>{' '}
                                        in your story
                                      </>
                                    ) : (
                                      <>
                                        <span className="font-extrabold text-[#FF6B00]">
                                          {formattedMentionHandle}
                                        </span>{' '}
                                        mentioned you in their story
                                      </>
                                    )}
                                  </p>
                                </div>

                                <div className="flex justify-center">
                                  <button
                                    type="button"
                                    disabled={mentionUnavailable}
                                    onClick={() => {
                                      if (mentionUnavailable || suppressNextClickRef.current) return;
                                      openSharedHuddle(huddleMentionPayload.huddleId);
                                    }}
                                    aria-label="Preview mentioned story"
                                    className={`relative block overflow-hidden rounded-2xl bg-slate-950 text-left group shadow-md ring-1 ring-white/15 ${
                                      mentionUnavailable ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                                    } ${mentionSizeClass}`}
                                  >
                                    {mentionUnavailable ? (
                                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-slate-900 text-slate-300 gap-1.5">
                                        <span className="text-[11px] font-bold text-white/90">
                                          {huddleMentionPayload.unavailableReason ||
                                            (isExpiredMention
                                              ? 'This story has expired.'
                                              : 'This story is no longer available.')}
                                        </span>
                                      </div>
                                    ) : huddleMentionPayload.mediaType === 'text' ? (
                                      <div
                                        className={`w-full h-full flex items-center justify-center p-4 text-center text-white ${
                                          HUDDLE_CARD_BG_MAP[huddleMentionPayload.textCard?.bgStyle || 'ember'] ||
                                          HUDDLE_CARD_BG_MAP.ember
                                        }`}
                                      >
                                        <p className="font-display text-sm font-bold leading-snug line-clamp-5 break-words">
                                          {huddleMentionPayload.textCard?.text || huddleMentionPayload.caption || 'Story'}
                                        </p>
                                      </div>
                                    ) : huddleMentionPayload.mediaType === 'video' ? (
                                      <>
                                        <VideoThumbnail
                                          videoUrl={huddleMentionPayload.mediaUrl}
                                          thumbnailUrl={huddleMentionPayload.thumbnailUrl}
                                          alt={huddleMentionPayload.authorName || 'Story video'}
                                          maxWidth={480}
                                          className="w-full h-full"
                                          imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                                        />
                                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                          <span className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center border border-white/25">
                                            <Play className="w-4 h-4 fill-white ml-0.5" />
                                          </span>
                                        </div>
                                      </>
                                    ) : (
                                      <AppImage
                                        src={huddleMentionPayload.mediaUrl || huddleMentionPayload.thumbnailUrl}
                                        alt={huddleMentionPayload.authorName || 'Mentioned story'}
                                        variant="post"
                                        maxWidth={540}
                                        showRetryButton
                                        onLoadSuccess={() => {
                                          if (stickToBottomRef.current) scrollToLatestMessage(true);
                                        }}
                                        className="w-full h-full"
                                        imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                                      />
                                    )}

                                    {!mentionUnavailable && (
                                      <div className="absolute top-0 inset-x-0 p-2 bg-gradient-to-b from-black/75 via-black/35 to-transparent flex items-center gap-1.5 text-white">
                                        <AppImage
                                          src={huddleMentionPayload.authorAvatarUrl}
                                          alt={huddleMentionPayload.authorName || 'User'}
                                          name={huddleMentionPayload.authorName || 'User'}
                                          variant="avatar"
                                          maxWidth={80}
                                          className="w-5 h-5 rounded-full border border-white/40 text-[9px] font-bold shrink-0"
                                        />
                                        <span className="text-[10px] font-bold truncate">
                                          {huddleMentionPayload.authorUsername || huddleMentionPayload.authorName}
                                        </span>
                                        {mentionTimeLabel && (
                                          <span className="text-[10px] text-white/75 font-medium shrink-0">
                                            {mentionTimeLabel}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    {!mentionUnavailable && !isMentionSender && (
                                      <div className="absolute inset-x-0 bottom-7 flex justify-center pointer-events-none px-2">
                                        <span className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold truncate max-w-full">
                                          {formattedTargetHandle}
                                        </span>
                                      </div>
                                    )}

                                    {openingHuddleId === huddleMentionPayload.huddleId && (
                                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                        <Loader2 className="w-5 h-5 animate-spin text-white" />
                                      </div>
                                    )}
                                  </button>
                                </div>

                                {!isMentionSender && (
                                  <button
                                    type="button"
                                    disabled={isLoadingReshare || !canReshareStory}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!canReshareStory || suppressNextClickRef.current) return;
                                      handleAddMentionToHuddle(huddleMentionPayload.huddleId);
                                    }}
                                    className="w-full py-2.5 px-4 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] active:scale-[0.98] disabled:bg-slate-700 disabled:text-slate-300 disabled:opacity-75 disabled:cursor-not-allowed text-white text-[12.5px] font-extrabold shadow-[0_6px_18px_rgba(255,107,0,0.28)] inline-flex items-center justify-center gap-2 transition cursor-pointer"
                                  >
                                    {isLoadingReshare ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <CopyPlus className="w-4 h-4" />
                                    )}
                                    <span>
                                      {canReshareStory
                                        ? 'Add to your story'
                                        : mentionUnavailable
                                          ? 'Story unavailable'
                                          : 'Resharing disabled'}
                                    </span>
                                  </button>
                                )}
                              </div>
                            );
                          })()}

                          {/* Interactive Post Mention Card (Instagram DM style, MAXVIU dark navy + orange) */}
                          {postMentionPayload && (() => {
                            const pmStatus = String(postMentionPayload.contentStatus || 'available');
                            const pmUnavailable =
                              pmStatus === 'deleted' || pmStatus === 'restricted';
                            const pmMentionRemoved = pmStatus === 'mention_removed';
                            const pmHandle = postMentionPayload.authorUsername
                              ? `@${postMentionPayload.authorUsername}`
                              : postMentionPayload.authorName || 'Someone';
                            const pmTargetHandle =
                              postMentionPayload.mentionedUsername ||
                              postMentionPayload.mentionedName ||
                              activeConv?.peer?.username ||
                              activeConv?.peer?.name ||
                              'you';
                            const pmLead =
                              Array.isArray(postMentionPayload.mediaItems) &&
                              postMentionPayload.mediaItems.length > 0
                                ? postMentionPayload.mediaItems[0]
                                : null;
                            const pmIsSender =
                              isMine || postMentionPayload.authorUserId === customerUser?.id;
                            const pmMediaCount =
                              Number(postMentionPayload.mediaCount || 0) ||
                              (Array.isArray(postMentionPayload.mediaItems)
                                ? postMentionPayload.mediaItems.length
                                : 0);

                            return (
                              <div className="p-3 w-[238px] sm:w-[264px] space-y-2.5 border-l-[3px] border-[#FF6B00] rounded-l-sm">
                                <div className="flex items-start gap-2.5">
                                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                                    <AtSign className="w-4 h-4 stroke-[2.6]" />
                                  </span>
                                  <p
                                    className={`text-[12.5px] leading-snug font-semibold ${
                                      isMine || isDarkArena ? 'text-slate-100' : 'text-slate-800'
                                    }`}
                                  >
                                    {pmIsSender ? (
                                      <>
                                        You mentioned{' '}
                                        <span className="font-extrabold text-[#FF6B00]">
                                          @{String(pmTargetHandle).replace(/^@/, '')}
                                        </span>{' '}
                                        in a post
                                      </>
                                    ) : (
                                      <>
                                        <span className="font-extrabold text-[#FF6B00]">
                                          {pmHandle}
                                        </span>{' '}
                                        mentioned you in a post
                                      </>
                                    )}
                                  </p>
                                </div>

                                {pmUnavailable ? (
                                  <div className="rounded-xl bg-slate-900/90 border border-white/10 p-4 text-center space-y-1">
                                    <p className="text-xs font-bold text-white">
                                      {postMentionPayload.unavailableReason ||
                                        'This post is no longer available.'}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                      Message history preserved.
                                    </p>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (suppressNextClickRef.current) return;
                                      if (postMentionPayload.postId) {
                                        setViewingPostId(postMentionPayload.postId);
                                      }
                                    }}
                                    className={`w-full text-left overflow-hidden rounded-2xl border transition ${
                                      isMine || isDarkArena
                                        ? 'bg-slate-900/90 border-white/10 text-white'
                                        : 'bg-slate-50 border-slate-200 text-slate-900'
                                    }`}
                                  >
                                    <div className="px-2.5 py-2 flex items-center gap-2 border-b border-white/10">
                                      <AppImage
                                        src={postMentionPayload.authorAvatarUrl}
                                        alt={postMentionPayload.authorName || 'Athlete'}
                                        name={postMentionPayload.authorName || 'Athlete'}
                                        variant="avatar"
                                        maxWidth={80}
                                        className="w-6 h-6 rounded-full text-[10px] font-bold shrink-0"
                                      />
                                      <span className="text-xs font-bold truncate">
                                        {pmHandle}
                                      </span>
                                    </div>

                                    {pmLead && (
                                      <div className="relative w-full aspect-[4/3] bg-slate-950 overflow-hidden">
                                        {pmLead.type === 'video' ? (
                                          <VideoThumbnail
                                            videoUrl={pmLead.url}
                                            thumbnailUrl={pmLead.thumbnailUrl}
                                            alt="Mentioned post video"
                                            maxWidth={480}
                                            className="w-full h-full"
                                            imgClassName="w-full h-full object-cover"
                                          />
                                        ) : (
                                          <AppImage
                                            src={pmLead.url || postMentionPayload.thumbnailUrl}
                                            alt="Mentioned post"
                                            variant="post"
                                            maxWidth={480}
                                            className="w-full h-full"
                                            imgClassName="w-full h-full object-cover"
                                          />
                                        )}
                                        {pmMediaCount > 1 && (
                                          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-bold">
                                            1/{pmMediaCount}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <div className="px-2.5 py-2 space-y-1">
                                      {postMentionPayload.caption && (
                                        <p className="text-xs leading-snug line-clamp-2">
                                          <span className="font-bold mr-1">
                                            {postMentionPayload.authorUsername || postMentionPayload.authorName}
                                          </span>
                                          {postMentionPayload.caption}
                                        </p>
                                      )}
                                      <p className="text-[11px] text-slate-400">
                                        {pmMentionRemoved
                                          ? 'Mention was removed from this post'
                                          : `With @${String(pmTargetHandle).replace(/^@/, '')}`}
                                      </p>
                                    </div>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  disabled={pmUnavailable}
                                  onClick={() => {
                                    if (pmUnavailable || suppressNextClickRef.current) return;
                                    if (postMentionPayload.postId) {
                                      navigate(`/updates/${encodeURIComponent(postMentionPayload.postId)}`);
                                    }
                                  }}
                                  className="w-full py-2 px-4 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] disabled:bg-slate-700 disabled:text-slate-300 disabled:opacity-75 disabled:cursor-not-allowed text-white text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                                >
                                  <span>{pmUnavailable ? 'Unavailable' : 'View Post'}</span>
                                </button>
                              </div>
                            );
                          })()}

                          {/* Interactive Shared Post Card (Instagram DM style, live unavailable fallback) */}
                          {postPayload && (
                            postPayload.contentStatus === 'deleted' ||
                            postPayload.contentStatus === 'restricted' ? (
                              <div className="w-[228px] sm:w-[254px] p-4 rounded-xl bg-slate-900/90 border border-white/10 text-center space-y-1">
                                <p className="text-xs font-bold text-white">
                                  {postPayload.unavailableReason || 'This post is no longer available.'}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Message history preserved.
                                </p>
                              </div>
                            ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                setViewingPostId(postPayload.postId);
                              }}
                              aria-label="Open shared post"
                              className={`w-[228px] sm:w-[254px] text-left block overflow-hidden ${
                                isMine ? 'bg-slate-800/80 text-white' : 'bg-slate-50 text-slate-900'
                              }`}
                            >
                              <div className="px-2.5 py-2 flex items-center justify-between gap-2 border-b border-black/10">
                                <div className="flex items-center gap-2 min-w-0">
                                  <AppImage
                                    src={postPayload.authorAvatarUrl}
                                    alt={postPayload.authorName || 'Athlete'}
                                    name={postPayload.authorName || 'Athlete'}
                                    variant="avatar"
                                    maxWidth={80}
                                    className="w-6 h-6 rounded-full text-[10px] font-bold shrink-0"
                                  />
                                  <span className="text-xs font-bold truncate">
                                    {postPayload.authorUsername
                                      ? `@${postPayload.authorUsername}`
                                      : postPayload.authorName}
                                  </span>
                                </div>
                                {(postPayload.linkedLabel || postPayload.sportType) && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold truncate max-w-[90px] shrink-0 ${
                                      isMine
                                        ? 'bg-white/15 text-orange-200'
                                        : 'bg-orange-100 text-[#EA580C]'
                                    }`}
                                  >
                                    {postPayload.linkedLabel || postPayload.sportType}
                                  </span>
                                )}
                              </div>

                              {postLeadMedia && (
                                <div className="relative w-full aspect-[4/5] bg-slate-950 overflow-hidden">
                                  {postLeadMedia.type === 'video' ? (
                                    <>
                                      <VideoThumbnail
                                        videoUrl={postLeadMedia.url}
                                        thumbnailUrl={postLeadMedia.thumbnailUrl}
                                        alt="Shared post video"
                                        maxWidth={540}
                                        className="w-full h-full"
                                        imgClassName="w-full h-full object-cover"
                                      />
                                      <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center">
                                        <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                                      </span>
                                    </>
                                  ) : (
                                    <AppImage
                                      src={postLeadMedia.url}
                                      alt="Shared post"
                                      variant="post"
                                      maxWidth={540}
                                      showRetryButton
                                      onLoadSuccess={() => {
                                        if (stickToBottomRef.current) scrollToLatestMessage(true);
                                      }}
                                      className="w-full h-full"
                                      imgClassName="w-full h-full object-cover"
                                    />
                                  )}
                                  {(postPayload.mediaItems?.length || 0) > 1 && (
                                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-bold">
                                      1/{postPayload.mediaItems.length}
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="px-2.5 py-2 space-y-1">
                                {postPayload.caption && (
                                  <p className="text-xs leading-snug line-clamp-2">
                                    {postPayload.caption}
                                  </p>
                                )}
                                <div
                                  className={`flex items-center justify-between text-[10px] ${
                                    isMine ? 'text-slate-300' : 'text-slate-500'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    <Heart className="w-3 h-3" />
                                    <span>{postPayload.likesCount}</span>
                                    <span>·</span>
                                    <span>{postPayload.commentsCount} comments</span>
                                  </span>
                                  <span className="font-bold text-[#EA580C]">View Post</span>
                                </div>
                              </div>
                            </button>
                            )
                          )}

                          {/* Interactive Shared Skill Card (9:16 Thumbnail Preview) */}
                          {reelPayload && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/skills/${encodeURIComponent(reelPayload.reelId)}`)
                              }
                              className="block text-left w-[200px] sm:w-[224px] overflow-hidden"
                            >
                              <div className="relative aspect-[9/16] max-h-[280px] w-full bg-slate-950 overflow-hidden">
                                <VideoThumbnail
                                  videoUrl={reelPayload.playbackUrl}
                                  thumbnailUrl={reelPayload.thumbnailUrl}
                                  alt={reelPayload.caption || `${reelPayload.sportType} Skill`}
                                  maxWidth={480}
                                  className="w-full h-full"
                                  imgClassName="w-full h-full object-cover"
                                  fallbackClassName="bg-slate-900"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35 flex flex-col justify-between p-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold inline-flex items-center gap-1">
                                      <Film className="w-3 h-3 text-[#EA580C]" />
                                      <span>Skill</span>
                                    </span>
                                    {reelPayload.durationSeconds ? (
                                      <span className="px-1.5 py-0.5 rounded bg-black/60 text-white font-mono text-[10px] font-bold">
                                        {Math.round(reelPayload.durationSeconds)}s
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="space-y-1">
                                    <p className="text-[11px] font-bold text-white truncate">
                                      {reelPayload.authorUsername
                                        ? `@${reelPayload.authorUsername}`
                                        : reelPayload.authorName || 'Athlete'}
                                    </p>
                                    {reelPayload.caption && (
                                      <p className="text-[11px] text-white/90 line-clamp-2">
                                        {reelPayload.caption}
                                      </p>
                                    )}
                                    <div className="flex items-center justify-between text-[10px] text-white/80 pt-0.5">
                                      <span className="inline-flex items-center gap-1">
                                        <Heart className="w-3 h-3" />
                                        <span>{reelPayload.likesCount || 0}</span>
                                      </span>
                                      <span className="font-bold text-[#EA580C]">Watch Skill</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                  <span className="w-11 h-11 rounded-full bg-black/55 border border-white/30 text-white flex items-center justify-center">
                                    <Play className="w-5 h-5 fill-white ml-0.5" />
                                  </span>
                                </div>
                              </div>
                            </button>
                          )}

                          {/* Interactive Group Invite Card */}
                          {groupInvitePayload && (
                            <div
                              className={`w-[232px] sm:w-[260px] p-3 space-y-2.5 ${
                                isMine ? 'bg-slate-800/80 text-white' : 'bg-slate-50 text-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center overflow-hidden shrink-0">
                                  {groupInvitePayload.groupAvatarUrl ? (
                                    <AppImage
                                      src={groupInvitePayload.groupAvatarUrl}
                                      alt={groupInvitePayload.groupName}
                                      name={groupInvitePayload.groupName}
                                      variant="team"
                                      maxWidth={120}
                                      className="w-full h-full rounded-full"
                                    />
                                  ) : (
                                    <Users className="w-4 h-4 text-orange-300" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold truncate">
                                    {groupInvitePayload.groupName}
                                  </p>
                                  <p
                                    className={`text-[11px] ${
                                      isMine ? 'text-slate-300' : 'text-slate-500'
                                    }`}
                                  >
                                    {groupInvitePayload.memberCount} members · Team Invite
                                  </p>
                                </div>
                              </div>
                              {groupInvitePayload.groupDescription && (
                                <p
                                  className={`text-[11px] line-clamp-2 ${
                                    isMine ? 'text-slate-200' : 'text-slate-600'
                                  }`}
                                >
                                  {groupInvitePayload.groupDescription}
                                </p>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (suppressNextClickRef.current) return;
                                  navigate(
                                    `/messages/group-invite/${encodeURIComponent(
                                      groupInvitePayload.inviteToken
                                    )}`
                                  );
                                }}
                                className="w-full min-h-[34px] px-3 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold"
                              >
                                View &amp; Join Group
                              </button>
                            </div>
                          )}

                          {/* Forwarded Match Card */}
                          {matchPayload && (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                navigate(`/live/${encodeURIComponent(matchPayload.matchId)}`);
                              }}
                              className={`w-[244px] sm:w-[276px] p-3 text-left block space-y-2 transition ${
                                isMine
                                  ? 'bg-slate-800/90 text-white hover:bg-slate-800'
                                  : 'bg-slate-50 text-slate-900 hover:bg-slate-100'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                                <span className="inline-flex items-center gap-1 text-[#EA580C]">
                                  <Radio className="w-3 h-3" />
                                  <span>{matchPayload.gameName || 'Match'}</span>
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded font-mono ${
                                    matchPayload.status === 'LIVE'
                                      ? 'bg-red-600 text-white'
                                      : isMine
                                        ? 'bg-white/15 text-slate-200'
                                        : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {matchPayload.status}
                                </span>
                              </div>
                              <p className="text-xs font-bold leading-snug line-clamp-2">
                                {matchPayload.teamAName} vs {matchPayload.teamBName}
                              </p>
                              {(typeof matchPayload.teamAScore === 'number' ||
                                typeof matchPayload.teamBScore === 'number') && (
                                <p className="font-mono text-sm font-extrabold tabular-nums text-[#EA580C]">
                                  {matchPayload.teamAScore ?? 0} — {matchPayload.teamBScore ?? 0}
                                </p>
                              )}
                              <div
                                className={`flex items-center justify-between gap-2 pt-1.5 border-t text-[11px] ${
                                  isMine
                                    ? 'border-white/10 text-slate-300'
                                    : 'border-slate-200 text-slate-500'
                                }`}
                              >
                                <span className="truncate">
                                  {matchPayload.location || matchPayload.matchTitle}
                                </span>
                                <span className="font-bold text-[#EA580C] shrink-0">
                                  {isHi ? 'मैच देखें' : 'Watch'}
                                </span>
                              </div>
                            </button>
                          )}

                          {/* Forwarded Tournament Card */}
                          {tournamentPayload && (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                navigate(
                                  `/tournaments/${encodeURIComponent(tournamentPayload.tournamentId)}`
                                );
                              }}
                              className={`w-[244px] sm:w-[276px] p-3 text-left block space-y-2 transition ${
                                isMine
                                  ? 'bg-slate-800/90 text-white hover:bg-slate-800'
                                  : 'bg-slate-50 text-slate-900 hover:bg-slate-100'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-[#EA580C] flex items-center justify-center overflow-hidden shrink-0">
                                  {tournamentPayload.logoUrl ? (
                                    <AppImage
                                      src={tournamentPayload.logoUrl}
                                      alt={tournamentPayload.name}
                                      name={tournamentPayload.name}
                                      variant="tournament"
                                      maxWidth={96}
                                      className="w-full h-full"
                                    />
                                  ) : (
                                    <Trophy className="w-4 h-4" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C] truncate">
                                    {tournamentPayload.sportType}
                                    {tournamentPayload.format ? ` · ${tournamentPayload.format}` : ''}
                                  </p>
                                  <p className="text-xs font-bold truncate">
                                    {tournamentPayload.name}
                                  </p>
                                </div>
                              </div>
                              <div
                                className={`flex items-center justify-between gap-2 pt-1.5 border-t text-[11px] ${
                                  isMine
                                    ? 'border-white/10 text-slate-300'
                                    : 'border-slate-200 text-slate-500'
                                }`}
                              >
                                <span className="truncate inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  {tournamentPayload.location || tournamentPayload.status}
                                </span>
                                <span className="font-bold text-[#EA580C] shrink-0">
                                  {isHi ? 'खोलें' : 'View'}
                                </span>
                              </div>
                            </button>
                          )}

                          {/* Forwarded Academy Card */}
                          {academyPayload && (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                navigate(
                                  `/academies/${encodeURIComponent(academyPayload.academyId)}`
                                );
                              }}
                              className={`w-[244px] sm:w-[276px] p-3 text-left block space-y-2 transition ${
                                isMine
                                  ? 'bg-slate-800/90 text-white hover:bg-slate-800'
                                  : 'bg-slate-50 text-slate-900 hover:bg-slate-100'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center overflow-hidden shrink-0">
                                  {academyPayload.logoUrl ? (
                                    <AppImage
                                      src={academyPayload.logoUrl}
                                      alt={academyPayload.name}
                                      name={academyPayload.name}
                                      variant="team"
                                      maxWidth={96}
                                      className="w-full h-full"
                                    />
                                  ) : (
                                    <Building2 className="w-4 h-4" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                                    {isHi ? 'स्पोर्ट्स अकादमी' : 'Sports Academy'}
                                  </p>
                                  <p className="text-xs font-bold truncate">{academyPayload.name}</p>
                                </div>
                              </div>
                              <div
                                className={`flex items-center justify-between gap-2 pt-1.5 border-t text-[11px] ${
                                  isMine
                                    ? 'border-white/10 text-slate-300'
                                    : 'border-slate-200 text-slate-500'
                                }`}
                              >
                                <span className="truncate">
                                  {[academyPayload.city, academyPayload.state].filter(Boolean).join(', ') ||
                                    'Verified Academy'}
                                </span>
                                <span className="font-bold text-[#EA580C] shrink-0">
                                  {isHi ? 'अकादमी देखें' : 'Explore'}
                                </span>
                              </div>
                            </button>
                          )}

                          {/* Forwarded Player ID Card */}
                          {playerPayload && (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                const ident = playerPayload.uniquePlayerId || playerPayload.playerProfileId;
                                navigate(`/players/id/${encodeURIComponent(ident)}`);
                              }}
                              className={`w-[244px] sm:w-[276px] p-3 text-left block space-y-2 transition ${
                                isMine
                                  ? 'bg-slate-800/90 text-white hover:bg-slate-800'
                                  : 'bg-slate-50 text-slate-900 hover:bg-slate-100'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <AppImage
                                  src={playerPayload.profilePhotoUrl}
                                  alt={playerPayload.fullName}
                                  name={playerPayload.fullName}
                                  variant="avatar"
                                  maxWidth={96}
                                  className="w-10 h-10 rounded-full shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-sky-500 inline-flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" />
                                    <span>{playerPayload.uniquePlayerId || 'Verified Player'}</span>
                                  </p>
                                  <p className="text-xs font-bold truncate">{playerPayload.fullName}</p>
                                </div>
                              </div>
                              <div
                                className={`flex items-center justify-between gap-2 pt-1.5 border-t text-[11px] ${
                                  isMine
                                    ? 'border-white/10 text-slate-300'
                                    : 'border-slate-200 text-slate-500'
                                }`}
                              >
                                <span className="truncate">
                                  {[playerPayload.primarySport, playerPayload.playingRole, playerPayload.city]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                                <span className="font-bold text-[#EA580C] shrink-0">
                                  {isHi ? 'प्रोफ़ाइल' : 'Profile'}
                                </span>
                              </div>
                            </button>
                          )}

                          {m.messageType === 'image' && m.mediaUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                if (suppressNextClickRef.current) return;
                                setLightboxUrl(m.mediaUrl || null);
                              }}
                              aria-label="View full photo"
                              className="relative block w-full bg-black/10"
                            >
                              <AppImage
                                src={m.mediaUrl}
                                alt="Chat photo"
                                variant="post"
                                maxWidth={640}
                                loading="eager"
                                fetchPriority="high"
                                allowTransientBlob={Boolean(m._optimisticStatus)}
                                showRetryButton={!m._optimisticStatus}
                                fallbackClassName="min-h-[120px] w-full"
                                onLoadSuccess={() => {
                                  if (stickToBottomRef.current) scrollToLatestMessage(true);
                                }}
                                className="w-full"
                                imgClassName="max-h-72 w-full object-cover"
                              />
                              {m._optimisticStatus === 'sending' && (
                                <>
                                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-semibold inline-flex items-center gap-1 tabular-nums">
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    <span>
                                      {typeof m._uploadProgress === 'number'
                                        ? `${m._uploadProgress}%`
                                        : 'Sending'}
                                    </span>
                                  </span>
                                  {typeof m._uploadProgress === 'number' && (
                                    <span className="absolute inset-x-0 bottom-0 h-1 bg-black/30">
                                      <span
                                        className="block h-full bg-[#EA580C] transition-[width] duration-150"
                                        style={{ width: `${m._uploadProgress}%` }}
                                      />
                                    </span>
                                  )}
                                </>
                              )}
                            </button>
                          )}
                          {m.messageType === 'video' && m.mediaUrl && (
                            <div className="relative">
                              {(() => {
                                const allowBlob = Boolean(m._optimisticStatus);
                                const directPoster = resolveVideoPosterUrl(
                                  m.mediaUrl,
                                  m.thumbnailUrl,
                                  { allowTransientBlob: allowBlob }
                                );
                                return (
                                  <ShortVideoPlayer
                                    src={resolveApiMediaUrl(m.mediaUrl, {
                                      allowTransientBlob: allowBlob,
                                    })}
                                    poster={directPoster || undefined}
                                    durationSeconds={m.durationSeconds}
                                    autoPlayWhenVisible={false}
                                    className="w-64 sm:w-72 aspect-video"
                                  />
                                );
                              })()}
                              {m._optimisticStatus === 'sending' && (
                                <>
                                  <span className="pointer-events-none absolute bottom-3 right-2 z-10 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-semibold inline-flex items-center gap-1 tabular-nums">
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    <span>
                                      {typeof m._uploadProgress === 'number'
                                        ? `${m._uploadProgress}%`
                                        : 'Sending'}
                                    </span>
                                  </span>
                                  {typeof m._uploadProgress === 'number' && (
                                    <span className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 bg-black/30">
                                      <span
                                        className="block h-full bg-[#EA580C] transition-[width] duration-150"
                                        style={{ width: `${m._uploadProgress}%` }}
                                      />
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                          {m.messageType === 'audio' && m.mediaUrl && (
                            <div className="relative">
                              <ChatWaveformAudio
                                src={m.mediaUrl}
                                durationSeconds={m.durationSeconds}
                                isMine={isMine}
                                isDarkArena={isDarkArena}
                                allowTransientBlob={Boolean(m._optimisticStatus)}
                              />
                              {m._optimisticStatus === 'sending' &&
                                typeof m._uploadProgress === 'number' && (
                                  <div className="px-3 pb-1 flex items-center gap-2 text-[10px] font-mono text-orange-300">
                                    <div className="flex-1 h-1 rounded-full bg-white/20 overflow-hidden">
                                      <div
                                        className="h-full bg-[#EA580C] transition-[width] duration-150"
                                        style={{ width: `${m._uploadProgress}%` }}
                                      />
                                    </div>
                                    <span>{m._uploadProgress}%</span>
                                  </div>
                                )}
                            </div>
                          )}
                          {m.text && !huddleMentionPayload && !postMentionPayload && (
                            <p className={`px-3.5 ${isGroupMsg && !isMine && isFirstInGroup ? 'pt-1 pb-1' : 'pt-2.5 pb-1'} text-[15px] leading-snug font-medium whitespace-pre-wrap break-words`}>
                              {m.text}
                            </p>
                          )}
                          <div
                            className={`px-3.5 pb-2 flex items-center gap-1.5 text-[11px] font-medium ${
                              isMine ? 'justify-end text-slate-300/85' : 'justify-start text-slate-400'
                            }`}
                          >
                            <span>{formatShortTime(m.createdAt)}</span>
                            {isMine &&
                              (m._optimisticStatus === 'sending' ? (
                                <Clock
                                  aria-label="Sending"
                                  className="w-3 h-3 text-slate-400"
                                />
                              ) : m._optimisticStatus === 'failed' ? (
                                <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRetryOptimisticMessage(m);
                                    }}
                                    className="inline-flex items-center gap-0.5 underline hover:text-red-300"
                                  >
                                    <RotateCcw className="w-2.5 h-2.5" />
                                    <span>Retry</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveFailedMessage(m);
                                    }}
                                    aria-label="Remove unsent message"
                                    className="hover:text-white"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ) : m.seenAt ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMessageInfo(m);
                                  }}
                                  aria-label="Message info"
                                  className="inline-flex items-center cursor-pointer hover:opacity-80"
                                >
                                  <CheckCheck className="w-3.5 h-3.5 text-sky-400" />
                                </button>
                              ) : m.deliveredAt ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMessageInfo(m);
                                  }}
                                  aria-label="Message info"
                                  className="inline-flex items-center cursor-pointer hover:opacity-80"
                                >
                                  <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMessageInfo(m);
                                  }}
                                  aria-label="Message info"
                                  className="inline-flex items-center cursor-pointer hover:opacity-80"
                                >
                                  <Check className="w-3.5 h-3.5 text-slate-400" />
                                </button>
                              ))}
                          </div>
                        </div>

                          {reactions.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setReactionDetailsMsgId(m.id);
                              }}
                              aria-label="View reactions"
                              className={`-mt-2 mx-2 px-2 py-0.5 rounded-full border shadow-xs text-xs flex items-center gap-1 z-10 cursor-pointer transition active:scale-95 ${
                                isDarkArena
                                  ? 'bg-[#1B2232] border-white/15 text-white hover:bg-[#232D42]'
                                  : 'bg-white border-slate-200 text-slate-900 hover:bg-slate-50'
                              }`}
                            >
                              {Array.from(new Set(reactions.map((r) => r.emoji))).map((em) => (
                                <span key={em}>{em}</span>
                              ))}
                              {reactions.length > 1 && (
                                <span
                                  className={`text-[10px] font-bold ${
                                    isDarkArena ? 'text-slate-300' : 'text-slate-600'
                                  }`}
                                >
                                  {reactions.length}
                                </span>
                              )}
                            </button>
                          )}

                          {!m._optimisticStatus && (
                            <button
                              type="button"
                              onClick={() => setMsgActionTarget(m)}
                              aria-label="React or reply"
                              className={`hidden md:group-hover/msg:flex absolute top-1/2 -translate-y-1/2 ${
                                isMine ? '-left-8' : '-right-8'
                              } w-7 h-7 rounded-full items-center justify-center border shadow-xs transition cursor-pointer ${
                                isDarkArena
                                  ? 'bg-[#141923] border-white/15 text-slate-300 hover:text-white'
                                  : 'bg-white border-slate-200 text-slate-500 hover:text-[#EA580C]'
                              }`}
                            >
                              <SmilePlus className="w-3.5 h-3.5" />
                            </button>
                          )}
                              </div>
                            </div>
                        </div>
                        </React.Fragment>
                      );
                    })
                  )}
                  {peerTyping && (
                    <div className="mt-3 flex flex-col items-start">
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl rounded-tl-sm border shadow-xs inline-flex flex-col gap-1 ${
                          isDarkArena
                            ? 'bg-[#131822] border-white/[0.08] text-slate-200'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {typingUserName && (
                          <span className="text-[10px] font-bold text-[#EA580C]">
                            {typingUserName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 h-3" aria-label="Typing">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                            style={{ animationDelay: '0ms' }}
                          />
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                            style={{ animationDelay: '150ms' }}
                          />
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                            style={{ animationDelay: '300ms' }}
                          />
                        </span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {showScrollToBottom && !loadingMsgs && (
                  <button
                    type="button"
                    onClick={() => {
                      stickToBottomRef.current = true;
                      setUnreadNewMsgsCount(0);
                      setShowScrollToBottom(false);
                      scrollToLatestMessage(false);
                    }}
                    aria-label="Scroll to latest messages"
                    className="absolute bottom-3 right-3 z-20 min-h-[40px] px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-lg border border-slate-700 inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4 text-[#EA580C]" />
                    {unreadNewMsgsCount > 0 && (
                      <span className="font-mono tabular-nums">{unreadNewMsgsCount} new</span>
                    )}
                  </button>
                )}
              </div>
                );
              })()}

              {/* Composer (blocked while group invite pending or admins-only for non-admin) */}
              {activeConv?.isGroupInvitePending ? (
                <div
                  className={`shrink-0 px-4 py-3.5 border-t text-center text-xs pb-[max(14px,env(safe-area-inset-bottom))] ${
                    isDarkArena
                      ? 'bg-[#0E141E] border-white/[0.09] text-slate-400'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  Accept the team invitation above to reply in this team.
                </div>
              ) : activeConv?.conversationType === 'group' &&
                activeConv.group?.settings?.sendMessagePermission === 'admins' &&
                activeConv.group?.myRole !== 'ADMIN' ? (
                <div
                  className={`shrink-0 px-4 py-3.5 border-t text-center text-xs font-medium pb-[max(14px,env(safe-area-inset-bottom))] ${
                    isDarkArena
                      ? 'bg-[#0E141E] border-white/[0.09] text-slate-400'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  Only team admins can send messages in this team.
                </div>
              ) : (
                <div
                  className={`shrink-0 border-t pb-[max(12px,env(safe-area-inset-bottom))] ${
                    isDarkArena
                      ? 'bg-[#0E141E] border-white/[0.09]'
                      : 'bg-white border-slate-100 shadow-[0_-4px_20px_rgba(15,23,42,0.05)]'
                  }`}
                >
                  {replyingTo && (
                    <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                      <div className="min-w-0 border-l-2 border-[#EA580C] pl-2.5">
                        <p className="text-[11px] font-bold text-[#EA580C]">
                          Replying to{' '}
                          {replyingTo.senderUserId === customerUser.id
                            ? 'yourself'
                            : replyingTo.sender?.name || activeConv?.peer?.name || 'Member'}
                        </p>
                        <p className="text-xs text-slate-600 truncate">
                          {replyingTo.text ||
                            (replyingTo.messageType === 'shared_huddle'
                              ? 'Shared Huddle'
                              : replyingTo.messageType === 'huddle_mention'
                                ? 'Huddle Mention'
                                : replyingTo.messageType === 'shared_post'
                                ? 'Shared Post'
                                : replyingTo.messageType === 'shared_reel'
                                  ? 'Shared Skill'
                                  : replyingTo.messageType === 'shared_match'
                                  ? 'Shared Match'
                                  : replyingTo.messageType === 'shared_tournament'
                                    ? 'Shared Tournament'
                                    : replyingTo.messageType === 'shared_academy'
                                      ? 'Shared Academy'
                                      : replyingTo.messageType === 'shared_player'
                                        ? 'Shared Player ID'
                                        : replyingTo.messageType === 'group_invite'
                                          ? 'Team Invite'
                                          : replyingTo.messageType === 'image'
                                            ? 'Photo'
                                            : replyingTo.messageType === 'audio'
                                              ? 'Voice note'
                                              : 'Short video')}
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

                  {recordingVoice ? (
                    <div className="px-3 pt-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={cancelVoiceRecording}
                        aria-label="Cancel voice recording"
                        className="min-h-[42px] min-w-[42px] rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-red-50/70 border border-red-200 flex items-center justify-between text-xs font-semibold text-red-700">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                          <span>
                            {isHi ? 'वॉइस नोट रिकॉर्ड हो रहा है...' : 'Recording voice note...'}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums font-bold">
                          {formatDurationMmSs(recordingSeconds)} / 1:00
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={stopAndSendVoiceRecording}
                        aria-label="Send voice note"
                        className="min-h-[42px] min-w-[44px] px-3.5 rounded-xl bg-[#EA580C] text-white font-bold inline-flex items-center justify-center hover:bg-orange-700 active:scale-95 transition cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <ChatAttachmentTray
                        open={attachTrayOpen}
                        isDarkArena={isDarkArena}
                        isGroup={activeConv?.conversationType === 'group'}
                        canShareGroupInvite={Boolean(
                          activeConv?.conversationType === 'group' &&
                            !activeConv.isGroupInvitePending &&
                            activeConv.group?.inviteToken &&
                            (activeConv.group.myRole === 'ADMIN' ||
                              activeConv.group.settings?.addMemberPermission === 'all')
                        )}
                        tournaments={rawTournaments}
                        uploadingMedia={uploadingMedia}
                        onClose={() => setAttachTrayOpen(false)}
                        onPickPhoto={() => {
                          if (Capacitor.isNativePlatform()) {
                            void handleNativeChatPhoto('PHOTOS');
                          } else {
                            photoInputRef.current?.click();
                          }
                        }}
                        onPickCamera={() => {
                          if (Capacitor.isNativePlatform()) {
                            void handleNativeChatPhoto('CAMERA');
                          } else {
                            cameraInputRef.current?.click();
                          }
                        }}
                        onPickVideo={() => videoInputRef.current?.click()}
                        onSendMatch={async (matchId) => {
                          await sendSharedAttachmentCard(
                            'shared_match',
                            { matchId },
                            'Shared live match'
                          );
                        }}
                        onSendTournament={async (tournamentId) => {
                          await sendSharedAttachmentCard(
                            'shared_tournament',
                            { tournamentId },
                            'Shared tournament'
                          );
                        }}
                        onSendGroupInvite={
                          activeConv?.group?.inviteToken
                            ? async () => {
                                await sendSharedAttachmentCard(
                                  'group_invite',
                                  { inviteToken: activeConv.group!.inviteToken! },
                                  `Group invite · ${activeConv.group!.name}`
                                );
                              }
                            : undefined
                        }
                        onOpenCreateHuddle={() => setCreateHuddleOpen(true)}
                      />

                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        disabled={uploadingMedia}
                        onChange={(e) => handleSendMedia(e, 'image')}
                        className="hidden"
                      />
                      <input
                        ref={cameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        disabled={uploadingMedia}
                        onChange={(e) => handleSendMedia(e, 'image')}
                        className="hidden"
                      />
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv"
                        disabled={uploadingMedia}
                        onChange={(e) => handleSendMedia(e, 'video')}
                        className="hidden"
                      />

                      {!textInput.trim() && !uploadingMedia && activeConv && (
                        <div className="px-3 sm:px-4 pt-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
                          {['On my way', "What's the score?", 'Need 1 player', 'Reached ground'].map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => handleSendText(undefined, chip)}
                              className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                isDarkArena
                                  ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200'
                                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      )}
                      <form
                        onSubmit={handleSendText}
                        className="px-3 sm:px-4 pt-2.5 flex items-center gap-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => setAttachTrayOpen((p) => !p)}
                          disabled={uploadingMedia}
                          aria-label={attachTrayOpen ? 'Close attachment tray' : 'Open attachment tray'}
                          aria-expanded={attachTrayOpen}
                          title="Share photos, camera, videos, matches & more"
                          className={`w-11 h-11 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 disabled:opacity-50 cursor-pointer ${
                            attachTrayOpen
                              ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                              : isDarkArena
                                ? 'border-white/15 bg-[#141923] hover:bg-white/10 text-slate-200'
                                : 'border-slate-200 bg-white hover:bg-slate-50 text-[#0B162B] shadow-[0_2px_8px_rgba(15,23,42,0.06)]'
                          }`}
                        >
                          <Plus
                            className={`w-5 h-5 transition-transform duration-200 ${
                              attachTrayOpen ? 'rotate-45' : ''
                            }`}
                          />
                        </button>

                        <input
                          ref={textInputRef}
                          type="text"
                          value={textInput}
                          onFocus={() => setAttachTrayOpen(false)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTextInput(val);
                            if (conversationId) {
                              try {
                                if (val.trim()) {
                                  localStorage.setItem(`maidanlive_chat_draft:${conversationId}`, val);
                                } else {
                                  localStorage.removeItem(`maidanlive_chat_draft:${conversationId}`);
                                }
                              } catch {
                                // ignore
                              }
                            }
                            emitTyping(true);
                            if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
                            typingTimerRef.current = window.setTimeout(() => emitTyping(false), 1600);
                          }}
                          maxLength={2000}
                          placeholder="Message..."
                          className={`flex-1 min-h-[44px] px-5 py-2.5 text-[14.5px] border-[1.5px] rounded-full focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 transition ${
                            isDarkArena
                              ? 'bg-[#141923] border-[#FF6B00]/70 text-white placeholder:text-slate-400'
                              : 'bg-white border-[#FF7A18] text-[#0B162B] placeholder:text-slate-400'
                          }`}
                        />

                        {textInput.trim() || typeof MediaRecorder === 'undefined' ? (
                          <button
                            type="submit"
                            disabled={!textInput.trim()}
                            aria-label="Send message"
                            className="w-11 h-11 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white inline-flex items-center justify-center shadow-md shadow-orange-500/25 active:scale-95 transition disabled:opacity-50 cursor-pointer shrink-0"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={uploadingMedia}
                            onClick={() => {
                              setAttachTrayOpen(false);
                              startVoiceRecording();
                            }}
                            aria-label="Record voice note"
                            title="Record voice note"
                            className={`w-11 h-11 rounded-full inline-flex items-center justify-center active:scale-95 transition disabled:opacity-50 cursor-pointer shrink-0 ${
                              isDarkArena
                                ? 'bg-[#FF6B00]/20 hover:bg-[#FF6B00]/30 text-[#FF8A3D]'
                                : 'bg-[#FFF2E8] hover:bg-[#FFE4CE] text-[#FF6B00]'
                            }`}
                          >
                            <Mic className="w-5 h-5" />
                          </button>
                        )}
                      </form>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <>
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

              {!msgActionTarget._optimisticStatus &&
                msgActionTarget.messageType !== 'system' &&
                msgActionTarget.senderUserId === customerUser.id && (
                  <button
                    type="button"
                    onClick={() => openMessageInfo(msgActionTarget)}
                    className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3 cursor-pointer"
                  >
                    <Info className="w-4 h-4 text-sky-500" />
                    <span>{isHi ? 'मैसेज जानकारी (Seen / Pending)' : 'Message Info'}</span>
                  </button>
                )}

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

              {activeConv?.conversationType === 'group' &&
                activeConv.group?.myRole === 'ADMIN' &&
                msgActionTarget.messageType !== 'system' && (
                  <button
                    type="button"
                    onClick={() => {
                      const isCurrentlyPinned =
                        activeConv.group?.pinnedMessage?.id === msgActionTarget.id;
                      handlePinMessageAction(msgActionTarget, isCurrentlyPinned);
                    }}
                    className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
                  >
                    {activeConv.group?.pinnedMessage?.id === msgActionTarget.id ? (
                      <PinOff className="w-4 h-4 text-slate-500" />
                    ) : (
                      <Pin className="w-4 h-4 text-[#EA580C]" />
                    )}
                    <span>
                      {activeConv.group?.pinnedMessage?.id === msgActionTarget.id
                        ? 'Unpin Message'
                        : 'Pin Message to Team'}
                    </span>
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
                <AppImage
                  src={
                    convActionTarget.conversationType === 'group'
                      ? convActionTarget.group?.avatarUrl
                      : convActionTarget.peer?.avatarUrl
                  }
                  alt={convActionTarget.group?.name || convActionTarget.peer?.name || 'Chat'}
                  name={convActionTarget.group?.name || convActionTarget.peer?.name || 'U'}
                  variant={convActionTarget.conversationType === 'group' ? 'team' : 'avatar'}
                  fallbackMode="initials"
                  singleInitial
                  maxWidth={120}
                  showSkeleton={false}
                  className="w-full h-full rounded-full text-sm font-extrabold"
                  fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">
                  {convActionTarget.conversationType === 'group'
                    ? convActionTarget.group?.name || 'Sports Team'
                    : convActionTarget.peer?.name || 'Athlete'}
                </p>
                {convActionTarget.conversationType === 'group' ? (
                  <p className="text-xs text-slate-500 truncate">
                    {convActionTarget.group?.memberCount || 0} members · Team
                  </p>
                ) : convActionTarget.peer?.username ? (
                  <p className="text-xs font-mono text-slate-500 truncate">
                    @{convActionTarget.peer.username}
                  </p>
                ) : null}
              </div>
            </div>

            {convActionTarget.conversationType === 'group' && (
              <button
                type="button"
                onClick={() => {
                  const targetId = convActionTarget.id;
                  setConvActionTarget(null);
                  navigate(`/messages/${encodeURIComponent(targetId)}`);
                  setGroupInfoOpen(true);
                }}
                className="w-full min-h-[46px] px-4 text-left text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center gap-3"
              >
                <Users className="w-4 h-4 text-[#EA580C]" />
                <span>Team Info &amp; Members</span>
              </button>
            )}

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

            {convActionTarget.conversationType === 'group' ? (
              <button
                type="button"
                onClick={() => promptLeaveGroup(convActionTarget)}
                className="w-full min-h-[46px] px-4 text-left text-red-600 font-bold hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
              >
                <LogOut className="w-4 h-4" />
                <span>Leave Team</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => promptDeleteChat(convActionTarget)}
                className="w-full min-h-[46px] px-4 text-left text-red-600 font-bold hover:bg-red-50 border-b border-slate-100 flex items-center gap-3"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Chat</span>
              </button>
            )}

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
                Mute {mutePickerTarget.group?.name || mutePickerTarget.peer?.name || 'Chat'}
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
          className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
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
                      <AppImage
                        src={u.avatarUrl}
                        alt={u.name}
                        name={u.name}
                        variant="avatar"
                        maxWidth={96}
                        className="w-9 h-9 rounded-full text-xs font-bold shrink-0"
                      />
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

      {/* Create Group Modal */}
      {createGroupOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !creatingGroup) setCreateGroupOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        >
          <form
            onSubmit={handleCreateGroupSubmit}
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#EA580C]" />
                <span>Create Team Chat</span>
              </h3>
              <button
                type="button"
                disabled={creatingGroup}
                onClick={() => setCreateGroupOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center gap-3">
                <label className="relative w-16 h-16 rounded-full bg-slate-900 text-white flex items-center justify-center overflow-hidden cursor-pointer shrink-0 border-2 border-orange-200">
                  {groupAvatarUrl ? (
                    <AppImage
                      src={groupAvatarUrl}
                      alt="Group avatar"
                      name={groupNameInput || 'Group'}
                      variant="team"
                      maxWidth={160}
                      className="w-full h-full rounded-full"
                    />
                  ) : (
                    <Users className="w-6 h-6 text-orange-300" />
                  )}
                  <span
                    onClick={(e) => {
                      if (!Capacitor.isNativePlatform()) return;
                      e.preventDefault();
                      if (groupAvatarUploading || creatingGroup) return;
                      void (async () => {
                        setGroupAvatarUploading(true);
                        try {
                          const f = await pickNativeImageAsFile({
                            source: 'PROMPT',
                            quality: 86,
                            fileNamePrefix: 'group-avatar',
                          });
                          if (!f) return;
                          const norm = await normalizeImageFileForUpload(f, 512, 0.85);
                          const up = await communityService.uploadMedia(norm, 'avatar');
                          setGroupAvatarUrl(up.url);
                        } catch (err) {
                          showToast(extractApiError(err, 'Failed to upload team photo.'));
                        } finally {
                          setGroupAvatarUploading(false);
                        }
                      })();
                    }}
                    className="absolute inset-x-0 bottom-0 py-0.5 bg-black/60 text-[9px] font-bold text-center flex items-center justify-center"
                  >
                    {groupAvatarUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
                  </span>
                  {!Capacitor.isNativePlatform() && (
                    <input
                      type="file"
                      accept="image/*"
                      disabled={groupAvatarUploading || creatingGroup}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        setGroupAvatarUploading(true);
                        try {
                          const norm = await normalizeImageFileForUpload(f, 512, 0.85);
                          const up = await communityService.uploadMedia(norm, 'avatar');
                          setGroupAvatarUrl(up.url);
                        } catch (err) {
                          showToast(extractApiError(err, 'Failed to upload team photo.'));
                        } finally {
                          setGroupAvatarUploading(false);
                        }
                      }}
                      className="hidden"
                    />
                  )}
                </label>
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={groupNameInput}
                    onChange={(e) => setGroupNameInput(e.target.value)}
                    placeholder="Team name (e.g. Sunday Turf XI)"
                    className="w-full min-h-[40px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                  <input
                    type="text"
                    maxLength={240}
                    value={groupDescInput}
                    onChange={(e) => setGroupDescInput(e.target.value)}
                    placeholder="Description (optional)"
                    className="w-full min-h-[36px] px-3 py-1.5 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="flex items-center justify-between gap-3 text-xs text-slate-700">
                  <span>Require admin approval for invite-link joins</span>
                  <input
                    type="checkbox"
                    checked={newGroupRequireApproval}
                    onChange={(e) => setNewGroupRequireApproval(e.target.checked)}
                    className="w-4 h-4 accent-[#EA580C]"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-xs text-slate-700">
                  <span>Only admins can send messages</span>
                  <input
                    type="checkbox"
                    checked={newGroupAdminsOnlySend}
                    onChange={(e) => setNewGroupAdminsOnlySend(e.target.checked)}
                    className="w-4 h-4 accent-[#EA580C]"
                  />
                </label>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-800">
                  Invite Members ({selectedInvitees.length} selected)
                </p>
                <p className="text-[11px] text-slate-500">
                  Invited users receive a team request and join after accepting.
                </p>
                {selectedInvitees.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedInvitees.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() =>
                          setSelectedInvitees((prev) => prev.filter((item) => item.id !== u.id))
                        }
                        className="px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1"
                      >
                        <span>{u.name}</span>
                        <X className="w-3 h-3 text-slate-500" />
                      </button>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  value={groupUserQuery}
                  onChange={(e) => setGroupUserQuery(e.target.value)}
                  placeholder="Search people by name or @username..."
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                />

                <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                  {searchingGroupUsers ? (
                    <div className="flex justify-center py-5">
                      <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                    </div>
                  ) : groupUserResults.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No users matched.</p>
                  ) : (
                    groupUserResults.map((u) => {
                      const isPicked = selectedInvitees.some((item) => item.id === u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            setSelectedInvitees((prev) =>
                              isPicked ? prev.filter((x) => x.id !== u.id) : [...prev, u]
                            )
                          }
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AppImage
                              src={u.avatarUrl}
                              alt={u.name}
                              name={u.name}
                              variant="avatar"
                              maxWidth={96}
                              className="w-8 h-8 rounded-full text-xs font-bold shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">{u.name}</p>
                              {u.username && (
                                <p className="text-[11px] font-mono text-slate-500 truncate">
                                  @{u.username}
                                </p>
                              )}
                            </div>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                              isPicked
                                ? 'bg-[#EA580C] border-[#EA580C] text-white'
                                : 'border-slate-300'
                            }`}
                          >
                            {isPicked && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={creatingGroup}
                onClick={() => setCreateGroupOpen(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingGroup || !groupNameInput.trim()}
                className="min-h-[40px] px-4 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {creatingGroup && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Create Team</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Group Info & Full IG/WhatsApp Settings Modal */}
      {groupInfoOpen && activeConv?.conversationType === 'group' && activeConv.group && (() => {
        const grp = activeConv.group;
        const isAdmin = grp.myRole === 'ADMIN';
        const canEditInfo =
          !activeConv.isGroupInvitePending &&
          (isAdmin || grp.settings?.editInfoPermission === 'all');
        const canInviteOrShare =
          !activeConv.isGroupInvitePending &&
          (isAdmin || grp.settings?.addMemberPermission === 'all');
        const inviteUrl = grp.inviteToken ? buildGroupInviteUrl(grp.inviteToken) : '';

        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setGroupInfoOpen(false);
            }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          >
            <div className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
                <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#EA580C]" />
                  <span>Team Info &amp; Settings</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setGroupInfoOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {/* Identity / Edit Info */}
                <div className="flex items-start gap-3">
                  <label
                    className={`relative w-16 h-16 rounded-full bg-slate-900 text-white flex items-center justify-center overflow-hidden shrink-0 border-2 border-orange-200 ${
                      canEditInfo ? 'cursor-pointer' : ''
                    }`}
                  >
                    {editGroupAvatarUrl ? (
                      <AppImage
                        src={editGroupAvatarUrl}
                        alt={grp.name}
                        name={grp.name}
                        variant="team"
                        maxWidth={160}
                        className="w-full h-full rounded-full"
                      />
                    ) : (
                      <Users className="w-6 h-6 text-orange-300" />
                    )}
                    {canEditInfo && (
                      <>
                        <span
                          onClick={(e) => {
                            if (!Capacitor.isNativePlatform()) return;
                            e.preventDefault();
                            if (editingGroupAvatarUploading) return;
                            void (async () => {
                              setEditingGroupAvatarUploading(true);
                              try {
                                const f = await pickNativeImageAsFile({
                                  source: 'PROMPT',
                                  quality: 86,
                                  fileNamePrefix: 'group-avatar',
                                });
                                if (!f) return;
                                const norm = await normalizeImageFileForUpload(f, 512, 0.85);
                                const up = await communityService.uploadMedia(norm, 'avatar');
                                setEditGroupAvatarUrl(up.url);
                                const updated = await communityService.updateGroupConversation(
                                  activeConv.id,
                                  { avatarUrl: up.url }
                                );
                                setActiveConv(updated);
                                loadConversations();
                                showToast('Team photo updated.');
                              } catch (err) {
                                showToast(extractApiError(err, 'Failed to update team photo.'));
                              } finally {
                                setEditingGroupAvatarUploading(false);
                              }
                            })();
                          }}
                          className="absolute inset-x-0 bottom-0 py-0.5 bg-black/60 text-white flex items-center justify-center"
                        >
                          {editingGroupAvatarUploading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Camera className="w-3 h-3" />
                          )}
                        </span>
                        {!Capacitor.isNativePlatform() && (
                          <input
                            type="file"
                            accept="image/*"
                            disabled={editingGroupAvatarUploading}
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              setEditingGroupAvatarUploading(true);
                              try {
                                const norm = await normalizeImageFileForUpload(f, 512, 0.85);
                                const up = await communityService.uploadMedia(norm, 'avatar');
                                setEditGroupAvatarUrl(up.url);
                                const updated = await communityService.updateGroupConversation(
                                  activeConv.id,
                                  { avatarUrl: up.url }
                                );
                                setActiveConv(updated);
                                loadConversations();
                                showToast('Team photo updated.');
                              } catch (err) {
                              showToast(extractApiError(err, 'Failed to update photo.'));
                            } finally {
                              setEditingGroupAvatarUploading(false);
                            }
                          }}
                          className="hidden"
                        />
                        )}
                      </>
                    )}
                  </label>

                  <div className="flex-1 space-y-2 min-w-0">
                    {canEditInfo ? (
                      <>
                        <input
                          type="text"
                          maxLength={80}
                          value={editGroupName}
                          onChange={(e) => setEditGroupName(e.target.value)}
                          placeholder="Team name"
                          className="w-full min-h-[38px] px-3 py-1.5 text-sm font-bold border border-slate-300 rounded-xl"
                        />
                        <textarea
                          rows={2}
                          maxLength={240}
                          value={editGroupDesc}
                          onChange={(e) => setEditGroupDesc(e.target.value)}
                          placeholder="Team description..."
                          className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-xl resize-none"
                        />
                        {(editGroupName.trim() !== grp.name ||
                          editGroupDesc.trim() !== (grp.description || '')) && (
                          <button
                            type="button"
                            disabled={savingGroupInfo || !editGroupName.trim()}
                            onClick={async () => {
                              setSavingGroupInfo(true);
                              try {
                                const updated = await communityService.updateGroupConversation(
                                  activeConv.id,
                                  {
                                    name: editGroupName.trim(),
                                    description: editGroupDesc.trim(),
                                  }
                                );
                                setActiveConv(updated);
                                loadConversations();
                                showToast('Team details saved.');
                              } catch (err) {
                                showToast(extractApiError(err, 'Could not save changes.'));
                              } finally {
                                setSavingGroupInfo(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            {savingGroupInfo && <Loader2 className="w-3 h-3 animate-spin" />}
                            <span>Save Info</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <div>
                        <p className="font-display font-bold text-base text-slate-900">{grp.name}</p>
                        {grp.description && (
                          <p className="text-xs text-slate-600 mt-0.5">{grp.description}</p>
                        )}
                        <p className="text-[11px] text-slate-500 mt-1">{grp.memberCount} members</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Invite Link Sharing */}
                {canInviteOrShare && inviteUrl && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>Team Invite Link</span>
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          disabled={groupActionBusy.resetLink}
                          onClick={async () => {
                            setGroupActionBusy((p) => ({ ...p, resetLink: true }));
                            try {
                              const nextTok = await communityService.resetGroupInviteLink(
                                activeConv.id
                              );
                              setActiveConv((prev) =>
                                prev && prev.group
                                  ? { ...prev, group: { ...prev.group, inviteToken: nextTok } }
                                  : prev
                              );
                              showToast('Previous invite link revoked. New link active.');
                            } catch (err) {
                              showToast(extractApiError(err, 'Could not reset link.'));
                            } finally {
                              setGroupActionBusy((p) => ({ ...p, resetLink: false }));
                            }
                          }}
                          className="text-[11px] font-bold text-slate-600 hover:text-red-600 inline-flex items-center gap-1"
                        >
                          <RefreshCw className={`w-3 h-3 ${groupActionBusy.resetLink ? 'animate-spin' : ''}`} />
                          <span>Reset Link</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-600 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 truncate">
                      {inviteUrl}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard?.writeText(inviteUrl).catch(() => {});
                          setCopiedGroupLink(true);
                          window.setTimeout(() => setCopiedGroupLink(false), 1800);
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5"
                      >
                        {copiedGroupLink ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedGroupLink ? 'Copied' : 'Copy Link'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGroupInviteShareOpen(true)}
                        className="min-h-[36px] px-3 rounded-lg bg-[#EA580C] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share in Chats &amp; Apps</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Pending Link Join Requests (Admins only) */}
                {isAdmin && (grp.joinRequests?.length || 0) > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                      Join Requests ({grp.joinRequests!.length})
                    </p>
                    <div className="divide-y divide-amber-100 border border-amber-200 bg-amber-50/60 rounded-xl">
                      {grp.joinRequests!.map((reqUser) => (
                        <div
                          key={reqUser.id}
                          className="p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <AppImage
                              src={reqUser.avatarUrl}
                              alt={reqUser.name}
                              name={reqUser.name}
                              variant="avatar"
                              maxWidth={96}
                              className="w-8 h-8 rounded-full text-xs font-bold shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {reqUser.name}
                              </p>
                              {reqUser.username && (
                                <p className="text-[11px] font-mono text-slate-500 truncate">
                                  @{reqUser.username}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const updated = await communityService.respondGroupJoinRequest(
                                    activeConv.id,
                                    reqUser.id,
                                    'APPROVE'
                                  );
                                  setActiveConv(updated);
                                  loadConversations();
                                  showToast(`${reqUser.name} added to team.`);
                                } catch (err) {
                                  showToast(extractApiError(err, 'Failed to approve.'));
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const updated = await communityService.respondGroupJoinRequest(
                                    activeConv.id,
                                    reqUser.id,
                                    'REJECT'
                                  );
                                  setActiveConv(updated);
                                  showToast('Request declined.');
                                } catch (err) {
                                  showToast(extractApiError(err, 'Failed to reject.'));
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 text-[11px] font-semibold"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Members List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Members ({grp.memberCount})
                    </p>
                    {canInviteOrShare && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddMemberQuery('');
                          setSelectedAddUsers([]);
                          setAddGroupMembersOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-orange-50 text-[#EA580C] text-xs font-bold hover:bg-orange-100 inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Invite Members</span>
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {(grp.members || []).map((mem) => {
                      const isMe = mem.id === customerUser.id;
                      return (
                        <div
                          key={mem.id}
                          className="p-2.5 flex items-center justify-between gap-2"
                        >
                          <Link
                            to={
                              mem.username
                                ? `/u/${encodeURIComponent(mem.username)}`
                                : `/users/${mem.id}`
                            }
                            onClick={() => setGroupInfoOpen(false)}
                            className="flex items-center gap-2.5 min-w-0 flex-1"
                          >
                            <div className="relative w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                              <AppImage
                                src={mem.avatarUrl}
                                alt={mem.name}
                                name={mem.name}
                                variant="avatar"
                                maxWidth={96}
                                className="w-full h-full rounded-full"
                              />
                              {mem.isOnline && (
                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                                <span className="truncate">
                                  {mem.name} {isMe ? '(You)' : ''}
                                </span>
                                {mem.isCreator ? (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold inline-flex items-center gap-0.5 shrink-0">
                                    <Crown className="w-2.5 h-2.5" /> Creator
                                  </span>
                                ) : mem.role === 'ADMIN' ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold shrink-0">
                                    Admin
                                  </span>
                                ) : null}
                              </p>
                              {mem.username && (
                                <p className="text-[11px] font-mono text-slate-500 truncate">
                                  @{mem.username}
                                </p>
                              )}
                            </div>
                          </Link>

                          {isAdmin && !isMe && !mem.isCreator && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  const nextRole = mem.role === 'ADMIN' ? 'MEMBER' : 'ADMIN';
                                  try {
                                    const updated = await communityService.setGroupMemberRole(
                                      activeConv.id,
                                      mem.id,
                                      nextRole
                                    );
                                    setActiveConv(updated);
                                    showToast(
                                      nextRole === 'ADMIN'
                                        ? `${mem.name} is now a group admin.`
                                        : `${mem.name} dismissed as admin.`
                                    );
                                  } catch (err) {
                                    showToast(extractApiError(err, 'Failed to update role.'));
                                  }
                                }}
                                className="px-2 py-1 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                              >
                                {mem.role === 'ADMIN' ? 'Dismiss Admin' : 'Make Admin'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const updated = await communityService.removeGroupMember(
                                      activeConv.id,
                                      mem.id
                                    );
                                    setActiveConv(updated);
                                    loadConversations();
                                    showToast(`${mem.name} removed.`);
                                  } catch (err) {
                                    showToast(extractApiError(err, 'Failed to remove member.'));
                                  }
                                }}
                                className="px-2 py-1 rounded-lg bg-red-50 text-red-600 text-[10px] font-bold hover:bg-red-100"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Pending Invited Users */}
                {(grp.invitedUsers?.length || 0) > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Pending Invites ({grp.invitedUsers!.length})
                    </p>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                      {grp.invitedUsers!.map((inv) => (
                        <div key={inv.id} className="p-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <AppImage
                              src={inv.avatarUrl}
                              alt={inv.name}
                              name={inv.name}
                              variant="avatar"
                              maxWidth={96}
                              className="w-8 h-8 rounded-full text-xs font-bold shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">{inv.name}</p>
                              <p className="text-[11px] text-slate-500 truncate">
                                Invited · Waiting to accept
                              </p>
                            </div>
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const updated = await communityService.cancelGroupInvite(
                                    activeConv.id,
                                    inv.id
                                  );
                                  setActiveConv(updated);
                                  showToast('Invite cancelled.');
                                } catch (err) {
                                  showToast(extractApiError(err, 'Failed to cancel invite.'));
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Group Permissions (Admins only) */}
                {isAdmin && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>Group Permissions</span>
                    </p>
                    {(
                      [
                        {
                          key: 'editInfoPermission' as const,
                          label: 'Only admins can edit group info',
                          checked: grp.settings?.editInfoPermission === 'admins',
                          onToggle: () => ({
                            editInfoPermission:
                              grp.settings?.editInfoPermission === 'admins' ? 'all' : 'admins',
                          }),
                        },
                        {
                          key: 'sendMessagePermission' as const,
                          label: 'Only admins can send messages',
                          checked: grp.settings?.sendMessagePermission === 'admins',
                          onToggle: () => ({
                            sendMessagePermission:
                              grp.settings?.sendMessagePermission === 'admins' ? 'all' : 'admins',
                          }),
                        },
                        {
                          key: 'addMemberPermission' as const,
                          label: 'Only admins can invite & share team link',
                          checked: grp.settings?.addMemberPermission === 'admins',
                          onToggle: () => ({
                            addMemberPermission:
                              grp.settings?.addMemberPermission === 'admins' ? 'all' : 'admins',
                          }),
                        },
                        {
                          key: 'requireAdminApproval' as const,
                          label: 'Approve new members joining via link',
                          checked: Boolean(grp.settings?.requireAdminApproval),
                          onToggle: () => ({
                            requireAdminApproval: !grp.settings?.requireAdminApproval,
                          }),
                        },
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center justify-between gap-3 text-xs text-slate-700 cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={async () => {
                            try {
                              const updated = await communityService.updateGroupConversation(
                                activeConv.id,
                                { settings: item.onToggle() as any }
                              );
                              setActiveConv(updated);
                              showToast('Group permissions updated.');
                            } catch (err) {
                              showToast(extractApiError(err, 'Failed to update permissions.'));
                            }
                          }}
                          className="w-4 h-4 accent-[#EA580C]"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0 pb-[max(12px,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={() => promptLeaveGroup(activeConv)}
                  className="min-h-[38px] px-3.5 rounded-xl border border-red-200 bg-white text-xs font-bold text-red-600 hover:bg-red-50 inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Leave Team</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => promptDisbandGroup(activeConv)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Disband Team</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Add / Invite Members to Existing Group Modal */}
      {addGroupMembersOpen && activeConv?.conversationType === 'group' && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !addingMembersBusy) setAddGroupMembersOpen(false);
          }}
          className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[82dvh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-display font-bold text-base text-slate-900">
                Invite Members to Group
              </h3>
              <button
                type="button"
                disabled={addingMembersBusy}
                onClick={() => setAddGroupMembersOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-100 space-y-2">
              {selectedAddUsers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedAddUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() =>
                        setSelectedAddUsers((prev) => prev.filter((item) => item.id !== u.id))
                      }
                      className="px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1"
                    >
                      <span>{u.name}</span>
                      <X className="w-3 h-3 text-slate-500" />
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                autoFocus
                value={addMemberQuery}
                onChange={(e) => setAddMemberQuery(e.target.value)}
                placeholder="Search by name or @username..."
                className="w-full min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {searchingAddMembers ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
                </div>
              ) : addMemberResults.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No matching users found.</p>
              ) : (
                addMemberResults.map((u) => {
                  const picked = selectedAddUsers.some((x) => x.id === u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() =>
                        setSelectedAddUsers((prev) =>
                          picked ? prev.filter((x) => x.id !== u.id) : [...prev, u]
                        )
                      }
                      className="w-full text-left flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AppImage
                          src={u.avatarUrl}
                          alt={u.name}
                          name={u.name}
                          variant="avatar"
                          maxWidth={96}
                          className="w-9 h-9 rounded-full text-xs font-bold shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{u.name}</p>
                          {u.username && (
                            <p className="text-[11px] font-mono text-slate-500 truncate">
                              @{u.username}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                          picked ? 'bg-[#EA580C] border-[#EA580C] text-white' : 'border-slate-300'
                        }`}
                      >
                        {picked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 pb-[max(12px,env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={addingMembersBusy}
                onClick={() => setAddGroupMembersOpen(false)}
                className="min-h-[38px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={addingMembersBusy || selectedAddUsers.length === 0}
                onClick={async () => {
                  setAddingMembersBusy(true);
                  try {
                    const res = await communityService.inviteUsersToGroup(
                      activeConv.id,
                      selectedAddUsers.map((u) => u.id)
                    );
                    setActiveConv(res.conversation);
                    setAddGroupMembersOpen(false);
                    setSelectedAddUsers([]);
                    showToast(`Sent ${res.invitedCount} team invite(s)!`);
                  } catch (err) {
                    showToast(extractApiError(err, 'Failed to send team invites.'));
                  } finally {
                    setAddingMembersBusy(false);
                  }
                }}
                className="min-h-[38px] px-4 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {addingMembersBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Send Invites ({selectedAddUsers.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Group Invite Link to MaidanLive Chats / External Platforms */}
      <ShareContentModal
        open={groupInviteShareOpen}
        manageOverlayAttr={false}
        zIndexClass="z-[70]"
        payload={
          activeConv?.conversationType === 'group' && activeConv.group?.inviteToken
            ? {
                mode: 'group_invite',
                inviteToken: activeConv.group.inviteToken,
                groupName: activeConv.group.name,
                groupDescription: activeConv.group.description,
                groupAvatarUrl: activeConv.group.avatarUrl,
                memberCount: activeConv.group.memberCount,
              }
            : null
        }
        onClose={() => setGroupInviteShareOpen(false)}
        onShared={(info) => {
          if (info?.kind === 'chat') {
            loadConversations();
            showToast('Group invite sent!');
          }
        }}
      />

      {/* Interactive Shared Huddle Viewer (counts unique view like Instagram!) */}
      <HuddleViewerModal
        groups={viewingHuddleGroup ? [viewingHuddleGroup] : []}
        initialGroupIndex={0}
        initialItemId={viewingHuddleItemId}
        open={Boolean(viewingHuddleGroup)}
        onClose={() => {
          setViewingHuddleGroup(null);
          setViewingHuddleItemId(null);
        }}
        onHuddleViewed={(hid, viewsCount) => {
          if (customerUser?.id && viewingHuddleGroup?.isOwn) {
            markOwnHuddleSeenLocally(customerUser.id, hid);
          }
          setViewingHuddleGroup((prev) =>
            prev
              ? {
                  ...prev,
                  items: prev.items.map((it) =>
                    it.id === hid ? { ...it, viewedByMe: true, viewsCount } : it
                  ),
                  hasUnseen: false,
                }
              : prev
          );
          queryClient.setQueryData<{ groups: HuddleGroup[]; totalHuddles: number }>(
            queryKeys.huddles(customerScope),
            (curr) => {
              if (!curr?.groups) return curr;
              return {
                ...curr,
                groups: curr.groups.map((g) => {
                  const items = g.items.map((it) =>
                    it.id === hid ? { ...it, viewedByMe: true, viewsCount } : it
                  );
                  return {
                    ...g,
                    items,
                    hasUnseen: items.some((it) => !it.viewedByMe),
                  };
                }),
              };
            }
          );
        }}
        onHuddleDeleted={(hid) => {
          queryClient.setQueryData<{ groups: HuddleGroup[]; totalHuddles: number }>(
            queryKeys.huddles(customerScope),
            (curr) => {
              if (!curr?.groups) return curr;
              const nextGroups = curr.groups
                .map((g) => ({
                  ...g,
                  items: g.items.filter((it) => it.id !== hid),
                }))
                .filter((g) => g.items.length > 0);
              return {
                groups: nextGroups,
                totalHuddles: nextGroups.reduce((acc, g) => acc + g.items.length, 0),
              };
            }
          );
          setViewingHuddleGroup(null);
          setViewingHuddleItemId(null);
        }}
      />

      {/* Interactive Shared Post Viewer (Instagram-like) */}
      <PostViewerModal
        open={Boolean(viewingPostId)}
        postId={viewingPostId}
        manageOverlayAttr={false}
        onClose={() => setViewingPostId(null)}
      />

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
        title={activeConv?.group?.name || activeConv?.peer?.name || 'Chat Photo'}
        onClose={() => setLightboxUrl(null)}
      />

      <CreateHuddleModal
        open={createHuddleOpen}
        reshareSource={reshareHuddleSource}
        onClose={() => {
          setCreateHuddleOpen(false);
          setReshareHuddleSource(null);
        }}
        onCreated={(created: HuddleItem) => {
          setCreateHuddleOpen(false);
          setReshareHuddleSource(null);
          if (customerUser?.id && created?.id) {
            markOwnHuddleUnseenLocally(customerUser.id, created.id);
            queryClient.setQueryData<{ groups: HuddleGroup[]; totalHuddles: number }>(
              queryKeys.huddles(customerScope),
              (curr) => {
                const prevGroups = curr?.groups ?? [];
                const ownIdx = prevGroups.findIndex(
                  (g) => g.isOwn || g.author?.id === customerUser.id
                );
                let nextGroups: HuddleGroup[];
                if (ownIdx >= 0) {
                  const ownGroup = prevGroups[ownIdx];
                  const deduped = ownGroup.items.filter((it) => it.id !== created.id);
                  const updated: HuddleGroup = {
                    ...ownGroup,
                    isOwn: true,
                    hasUnseen: true,
                    latestAt: created.createdAt,
                    items: [...deduped, created],
                  };
                  nextGroups = [updated, ...prevGroups.filter((_, i) => i !== ownIdx)];
                } else {
                  const newGroup: HuddleGroup = {
                    author: {
                      id: customerUser.id,
                      name: customerUser.name || 'You',
                      username: customerUser.username || '',
                      avatarUrl: customerUser.avatarUrl || '',
                    },
                    isOwn: true,
                    hasUnseen: true,
                    latestAt: created.createdAt,
                    items: [created],
                  };
                  nextGroups = [newGroup, ...prevGroups];
                }
                return {
                  groups: nextGroups,
                  totalHuddles: nextGroups.reduce((acc, g) => acc + g.items.length, 0),
                };
              }
            );
          }
          void queryClient.invalidateQueries({ queryKey: queryKeys.huddles(customerScope) });
          showToast(isHi ? 'आपकी स्टोरी साझा की गई!' : 'Your story is live!');
        }}
      />

      <ChatWallpaperModal
        open={wallpaperModalOpen}
        config={chatWallpaperConfig}
        isDarkArena={isDarkArena}
        onSave={(nextCfg) => {
          const ok = writeChatWallpaperConfig(customerUser?.id, nextCfg);
          if (ok) {
            setChatWallpaperConfig(nextCfg);
            showToast('Chat wallpaper updated.');
          }
          return ok;
        }}
        onClose={() => setWallpaperModalOpen(false)}
      />

      <MessageReactionsModal
        isOpen={Boolean(reactionDetailsMsg)}
        isDarkArena={isDarkArena}
        isHi={isHi}
        currentUserId={customerUser.id}
        reactions={reactionDetailsMsg?.reactions || []}
        onClose={() => setReactionDetailsMsgId(null)}
        onRemoveMine={(emoji) => {
          if (reactionDetailsMsg) {
            void handleReactMessage(reactionDetailsMsg, emoji);
          }
        }}
      />

      <MessageInfoModal
        isOpen={Boolean(messageInfoTarget)}
        isDarkArena={isDarkArena}
        isHi={isHi}
        message={messageInfoTarget}
        info={messageInfoData}
        loading={messageInfoLoading}
        error={messageInfoError}
        onClose={() => {
          setMessageInfoTarget(null);
          setMessageInfoData(null);
          setMessageInfoError(null);
        }}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[85] px-4 py-3 rounded-2xl bg-slate-900/95 text-white text-xs font-semibold shadow-2xl ring-1 ring-white/10 backdrop-blur-xl flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
          </>,
          document.body
        )}
    </div>
  );
}

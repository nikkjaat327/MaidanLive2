import { type ComponentRef, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Audio } from 'expo-av';
import { IndependentHorizontalScroll } from '../src/components/common/IndependentHorizontalScroll';
import {
  AlarmClock,
  Archive,
  ArrowDown,
  ArrowLeft,
  Ban,
  Camera,
  Check,
  CheckCheck,
  ChevronRight,
  CornerUpLeft,
  Eraser,
  FileText,
  Flag,
  Forward,
  Heart,
  Image as ImageIcon,
  ImagePlus,
  Info,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Mic,
  MoreVertical,
  Palette,
  Pin,
  Play,
  Plus,
  Search,
  Send,
  Square,
  StickyNote,
  Tag,
  Trash2,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useToast } from '../src/context/ToastContext';
import { useChatShortcuts } from '../src/context/ChatShortcutsContext';
import {
  AddShortcutModal,
  ChatConfirmModal,
  ChatLongPressSheet,
  ChatNicknameModal,
} from '../src/components/chat/ChatActionModals';
import { NotesRemindersModal } from '../src/components/chat/NotesRemindersModal';
import { TeamAlarmRequestsModal } from '../src/components/chat/TeamAlarmRequestsModal';
import { notesApi } from '../src/services/notesApi';
import { SwipeTabWrapper } from '../src/components/layout/SwipeTabWrapper';
import { useIsInsidePagerSlot, usePrimaryPager } from '../src/context/PrimaryPagerContext';
import { ChatInfoModal } from '../src/components/chat/ChatInfoModal';
import {
  ChatWallpaperModal,
  ChatWallpaperBackdrop,
  loadChatWallpaperKey,
  resolveChatWallpaperColor,
} from '../src/components/chat/ChatWallpaperModal';
import { CreateTeamChatSheet } from '../src/components/chat/CreateTeamChatSheet';
import {
  MuteDurationModal,
  type MuteDurationOption,
} from '../src/components/chat/MuteDurationModal';
import { ForwardMessageModal } from '../src/components/chat/ForwardMessageModal';
import { VoiceMessageBubble } from '../src/components/chat/VoiceMessageBubble';
import { SwipeToReplyBubble } from '../src/components/chat/SwipeToReplyBubble';
import { triggerLightHaptic, triggerMediumHaptic } from '../src/utils/haptics';
import {
  FullscreenMediaViewer,
  MediaComposerModal,
  type StagedChatMedia,
} from '../src/components/chat/MediaPreviewModal';
import {
  extractApiError,
  getStoredToken,
  resolveApiMediaUrl,
} from '../src/api/client';
import {
  messagesApi,
  type DirectConversationItem,
  type DirectMessageItem,
  type DirectMessageReactionItem,
  type DiscoverUserItem,
  type MessagesTab,
} from '../src/services/messagesApi';
import { communityApi } from '../src/services/communityApi';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
} from '../src/utils/mediaPicker';
import {
  getSocketClient,
  retainDmPresenceRoom,
} from '../src/socket/client';
import { TeamAvatar } from '../src/components/home/TeamAvatar';
import { MentionDmCard } from '../src/components/chat/MentionDmCard';
import {
  HuddleStudioModal,
  type HuddleReshareSource,
} from '../src/components/community/HuddleStudioModal';

const REACTION_EMOJIS = ['👍', '❤️', '😂', '🔥', '🏏', '🙏'];
const BLUE_TICK = '#38BDF8';

function formatClockTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function formatListTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return formatClockTime(iso).toLowerCase();
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatDateDivider(iso: string, tr: (en: string, hi: string) => string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return tr('Today', 'आज');
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return tr('Yesterday', 'कल');
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatLastSeen(
  isOnline: boolean | undefined,
  lastSeenAt: string | null | undefined,
  tr: (en: string, hi: string) => string
): string {
  if (isOnline) return tr('Online', 'ऑनलाइन');
  if (!lastSeenAt) return tr('Tap for info', 'जानकारी के लिए टैप करें');
  const d = new Date(lastSeenAt);
  if (Number.isNaN(d.getTime())) return tr('Tap for info', 'जानकारी के लिए टैप करें');
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return tr('Last seen just now', 'अभी देखा गया');
  if (diffMin < 60) return tr(`Last seen ${diffMin}m ago`, `${diffMin} मि पहले देखा गया`);
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return tr(`Last seen ${diffHr}h ago`, `${diffHr} घं पहले देखा गया`);
  return tr(
    `Last seen ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
    `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} को देखा गया`
  );
}

function getConversationTitle(conv: DirectConversationItem): string {
  if (conv.conversationType === 'group') {
    return conv.group?.name || 'Team Chat';
  }
  return conv.peer?.name || 'Member';
}

function getConversationAvatar(conv: DirectConversationItem): string | undefined {
  if (conv.conversationType === 'group') return conv.group?.avatarUrl;
  return conv.peer?.avatarUrl;
}

function getSharedRoute(msg: DirectMessageItem): string | null {
  const sp = msg.sharedPayload || {};
  const status = String(sp.contentStatus || 'available');
  if (status === 'deleted' || status === 'expired' || status === 'restricted') {
    return null;
  }
  if (
    (msg.messageType === 'shared_post' ||
      msg.messageType === 'post_mention' ||
      msg.messageType === 'post_share') &&
    typeof sp.postId === 'string'
  ) {
    return `/updates/${encodeURIComponent(sp.postId)}`;
  }
  if (msg.messageType === 'shared_match' && typeof sp.matchId === 'string') {
    return `/match/${encodeURIComponent(sp.matchId)}`;
  }
  if (msg.messageType === 'shared_tournament' && typeof sp.tournamentId === 'string') {
    return `/tournament/${encodeURIComponent(sp.tournamentId)}`;
  }
  if (msg.messageType === 'shared_academy' && typeof sp.academyId === 'string') {
    return `/academies/${encodeURIComponent(sp.academyId)}`;
  }
  if (msg.messageType === 'shared_player' && typeof sp.uniquePlayerId === 'string') {
    return `/verified-player/${encodeURIComponent(sp.uniquePlayerId)}`;
  }
  if (msg.messageType === 'group_invite' && typeof sp.inviteToken === 'string') {
    return `/groups/invite/${encodeURIComponent(sp.inviteToken)}`;
  }
  if (
    (msg.messageType === 'shared_huddle' ||
      msg.messageType === 'huddle_mention' ||
      msg.messageType === 'story_reshare') &&
    typeof sp.huddleId === 'string'
  ) {
    return `/updates?huddle=${encodeURIComponent(sp.huddleId)}`;
  }
  return null;
}

function getSharedLabel(msg: DirectMessageItem): string {
  const sp = msg.sharedPayload || {};
  const status = String(sp.contentStatus || 'available');
  if (
    msg.messageType === 'post_mention' ||
    msg.messageType === 'shared_post' ||
    msg.messageType === 'post_share'
  ) {
    if (status === 'deleted' || status === 'restricted') {
      return 'This post is no longer available.';
    }
    return msg.messageType === 'post_mention'
      ? 'Mentioned you in a post'
      : msg.messageType === 'post_share'
        ? 'Shared a post to story'
        : 'Shared Update';
  }
  if (msg.messageType === 'shared_match') return String(sp.title || 'Shared Match');
  if (msg.messageType === 'shared_tournament') {
    return String(sp.name || 'Shared Tournament');
  }
  if (msg.messageType === 'shared_academy') return String(sp.name || 'Shared Academy');
  if (msg.messageType === 'shared_player') {
    return String(sp.fullName || 'Shared Player');
  }
  if (msg.messageType === 'group_invite') {
    return String(sp.groupName || 'Team Invite Link');
  }
  if (
    msg.messageType === 'shared_huddle' ||
    msg.messageType === 'huddle_mention' ||
    msg.messageType === 'story_reshare'
  ) {
    if (status === 'deleted' || status === 'expired' || status === 'restricted') {
      return 'This story is no longer available.';
    }
    return msg.messageType === 'huddle_mention'
      ? 'Mentioned you in their story'
      : msg.messageType === 'story_reshare'
        ? 'Reshared a story'
        : 'Shared 24h Huddle';
  }
  return msg.text || 'Shared file';
}

function ChatInlineImage({ uri, style }: { uri: string; style: any }) {
  const [imgLoading, setImgLoading] = useState(true);
  return (
    <View style={[styles.msgImageWrap, style]}>
      <Image
        source={{ uri }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: 10 }]}
        resizeMode="cover"
        onLoadStart={() => setImgLoading(true)}
        onLoadEnd={() => setImgLoading(false)}
        onError={() => setImgLoading(false)}
      />
      {imgLoading ? (
        <View style={styles.msgImageLoader}>
          <ActivityIndicator size="small" color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
}

export function MessagesScreenContent() {
  const { user, loading: authLoading } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const {
    inAppShortcuts,
    getNickname,
    getDisplayName,
    setNickname,
    removeNickname,
    isChatLocked,
    toggleLockChat,
    unlockChatWithAuth,
    isPeerBlocked,
    setPeerBlocked,
    getShortcutForConversation,
    addOrUpdateShortcut,
    removeShortcut,
    syncShortcutsFromConversations,
    setupHomeScreenShortcut,
  } = useChatShortcuts();
  const pager = usePrimaryPager();
  const params = useLocalSearchParams<{
    conversationId?: string;
    userId?: string;
    openNotes?: string;
    notesTab?: string;
    notesSub?: string;
  }>();

  const [tab, setTab] = useState<MessagesTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<DirectConversationItem[]>([]);
  const [allUnreadCount, setAllUnreadCount] = useState(0);
  const [inboxUnreadCount, setInboxUnreadCount] = useState(0);
  const [groupUnreadCount, setGroupUnreadCount] = useState(0);
  const [requestUnreadCount, setRequestUnreadCount] = useState(0);
  const [archivedUnreadCount, setArchivedUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active chat modal state
  const [activeConv, setActiveConv] = useState<DirectConversationItem | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTarget, setReplyTarget] = useState<DirectMessageItem | null>(null);
  const [peerTypingName, setPeerTypingName] = useState<string | null>(null);

  // In-chat search
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');

  // Media attach & WhatsApp preview composer + fullscreen viewer
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [stagedMedia, setStagedMedia] = useState<StagedChatMedia | null>(null);
  const [mediaCaption, setMediaCaption] = useState('');
  const [chatUploading, setChatUploading] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    url: string;
    type: 'image' | 'video' | 'file';
    caption?: string;
    senderName?: string;
  } | null>(null);

  // Info / Actions / Menus
  const [infoOpen, setInfoOpen] = useState(false);
  const [selectedMsg, setSelectedMsg] = useState<DirectMessageItem | null>(null);
  const [msgInfoTarget, setMsgInfoTarget] = useState<DirectMessageItem | null>(null);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [wallpaperKey, setWallpaperKey] = useState('default');
  const [muteModalOpen, setMuteModalOpen] = useState(false);
  const [muteTargetConv, setMuteTargetConv] = useState<DirectConversationItem | null>(null);
  const [forwardMsg, setForwardMsg] = useState<DirectMessageItem | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const [voiceSending, setVoiceSending] = useState(false);
  const [loadingReshareId, setLoadingReshareId] = useState<string | null>(null);
  const [reshareSource, setReshareSource] = useState<HuddleReshareSource | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Instagram-style long-press menu, multi-select, shortcut, nickname & confirm modals
  const [longPressConv, setLongPressConv] = useState<DirectConversationItem | null>(null);
  const [shortcutTargetConv, setShortcutTargetConv] = useState<DirectConversationItem | null>(null);
  const [nicknameTargetConv, setNicknameTargetConv] = useState<DirectConversationItem | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [teamAlarmNoteId, setTeamAlarmNoteId] = useState<string | null>(null);
  const [pendingNotesCount, setPendingNotesCount] = useState(0);
  const [selectedConvIds, setSelectedConvIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (recordingRef.current) {
        void recordingRef.current.stopAndUnloadAsync().catch(() => {});
        recordingRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    void loadChatWallpaperKey().then((k) => setWallpaperKey(k));
  }, []);

  // Double-tap heart flash per message
  const [heartFlashId, setHeartFlashId] = useState<string | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const heartAnim = useRef(new Animated.Value(0)).current;

  // New DM / Create Team Sheet
  const [newDmOpen, setNewDmOpen] = useState(false);
  const [newTeamOpen, setNewTeamOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<DiscoverUserItem[]>([]);
  const [userSearching, setUserSearching] = useState(false);
  const [dmSearchedQuery, setDmSearchedQuery] = useState('');

  const tabScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});
  const tabViewportRef = useRef(0);
  const pendingInitialScrollRef = useRef(false);
  const initialRevealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [chatBottomReady, setChatBottomReady] = useState(true);

  const chatScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const composerInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const inChatSearchInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeConvIdRef = useRef<string>('');
  const openReqSeqRef = useRef(0);
  const msgOffsetsRef = useRef<Record<string, number>>({});
  const skipAutoScrollRef = useRef(false);
  const isNearBottomRef = useRef(true);
  const [scrolledUp, setScrolledUp] = useState(false);
  const [unreadWhileUp, setUnreadWhileUp] = useState(0);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightAnim = useRef(new Animated.Value(0)).current;
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const conversationCacheRef = useRef<
    Map<string, { conversation: DirectConversationItem; messages: DirectMessageItem[]; updatedAt: number }>
  >(new Map());
  activeConvIdRef.current = chatOpen && activeConv ? activeConv.id : '';

  const focusComposer = useCallback(() => {
    setTimeout(() => {
      if (activeConvIdRef.current) {
        composerInputRef.current?.focus();
      }
    }, 60);
  }, []);

  // Controlled focus for in-chat search bar (prevents autoFocus leaking to Home after app resume)
  useEffect(() => {
    if (!chatOpen || !inChatSearchOpen) return;
    const t = setTimeout(() => {
      if (activeConvIdRef.current) {
        inChatSearchInputRef.current?.focus();
      }
    }, 80);
    return () => clearTimeout(t);
  }, [chatOpen, inChatSearchOpen]);

  const triggerReply = useCallback(
    (msg: DirectMessageItem) => {
      setReplyTarget(msg);
      focusComposer();
    },
    [focusComposer]
  );

  const scrollToReferencedMessage = useCallback(
    (targetId?: string | null) => {
      if (!targetId) return;
      const targetExists = messages.some((m) => m.id === targetId);
      if (!targetExists) {
        showToast(
          tr('Original message is not loaded in this view.', 'मूल मैसेज यहाँ लोड नहीं है।'),
          'info',
          2600
        );
        return;
      }
      const hadFilter = Boolean(inChatQuery.trim());
      if (hadFilter) {
        setInChatQuery('');
      }
      skipAutoScrollRef.current = true;
      const performJump = () => {
        const y = msgOffsetsRef.current[targetId];
        if (typeof y !== 'number') {
          skipAutoScrollRef.current = false;
          showToast(
            tr('Original message is not loaded in this view.', 'मूल मैसेज यहाँ लोड नहीं है।'),
            'info',
            2600
          );
          return;
        }
        triggerLightHaptic();
        chatScrollRef.current?.scrollTo({
          y: Math.max(0, y - 96),
          animated: true,
        });
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        setHighlightedMsgId(targetId);
        highlightAnim.setValue(0);
        Animated.sequence([
          Animated.timing(highlightAnim, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.delay(900),
          Animated.timing(highlightAnim, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setHighlightedMsgId((curr) => (curr === targetId ? null : curr));
        });
        highlightTimerRef.current = setTimeout(() => {
          skipAutoScrollRef.current = false;
        }, 2200);
      };

      if (hadFilter) {
        setTimeout(performJump, 120);
      } else {
        performJump();
      }
    },
    [messages, inChatQuery, highlightAnim, tr, showToast]
  );

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const closeChatModal = useCallback(() => {
    composerInputRef.current?.blur();
    inChatSearchInputRef.current?.blur();
    Keyboard.dismiss();
    openReqSeqRef.current += 1;
    activeConvIdRef.current = '';
    msgOffsetsRef.current = {};
    skipAutoScrollRef.current = false;
    pendingInitialScrollRef.current = false;
    if (initialRevealTimerRef.current) {
      clearTimeout(initialRevealTimerRef.current);
      initialRevealTimerRef.current = null;
    }
    setChatBottomReady(true);
    setHighlightedMsgId(null);
    setChatOpen(false);
    setActiveConv(null);
    setMessages([]);
    setReplyTarget(null);
    setPeerTypingName(null);
    setChatLoading(false);
    setInChatSearchOpen(false);
    setInChatQuery('');
    isNearBottomRef.current = true;
    setScrolledUp(false);
    setUnreadWhileUp(0);
  }, []);

  const revealChatAtBottom = useCallback(() => {
    chatScrollRef.current?.scrollToEnd({ animated: false });
    pendingInitialScrollRef.current = false;
    if (initialRevealTimerRef.current) {
      clearTimeout(initialRevealTimerRef.current);
      initialRevealTimerRef.current = null;
    }
    requestAnimationFrame(() => {
      chatScrollRef.current?.scrollToEnd({ animated: false });
      setChatBottomReady(true);
    });
  }, []);

  const scrollToLatest = useCallback((animated = false) => {
    skipAutoScrollRef.current = false;
    isNearBottomRef.current = true;
    setScrolledUp(false);
    setUnreadWhileUp(0);
    if (!animated) {
      chatScrollRef.current?.scrollToEnd({ animated: false });
      return;
    }
    setTimeout(() => {
      chatScrollRef.current?.scrollToEnd({ animated: true });
    }, 30);
  }, []);

  const scrollTabIntoView = useCallback((key: MessagesTab) => {
    const layout = tabLayoutsRef.current[key];
    const vp = tabViewportRef.current;
    if (!layout || !vp || !tabScrollRef.current) return;
    const targetX = Math.max(0, layout.x - vp / 2 + layout.width / 2);
    tabScrollRef.current.scrollTo({ x: targetX, animated: true });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => scrollTabIntoView(tab), 60);
    return () => clearTimeout(t);
  }, [tab, scrollTabIntoView]);

  const loadConversations = useCallback(
    async (quiet = false) => {
      if (!user) return;
      if (!quiet) setLoading(true);
      try {
        const res = await messagesApi.listConversations(tab, searchQuery.trim());
        setConversations(res.conversations);
        syncShortcutsFromConversations(res.conversations);
        setAllUnreadCount(res.allUnreadCount);
        setInboxUnreadCount(res.inboxUnreadCount);
        setGroupUnreadCount(res.groupUnreadCount);
        setRequestUnreadCount(res.requestUnreadCount);
        setArchivedUnreadCount(res.archivedUnreadCount);
        // Quietly warm the cache for the top recent threads so opening feels WhatsApp-instant
        if (!searchQuery.trim()) {
          res.conversations.slice(0, 6).forEach((conv) => {
            const cached = conversationCacheRef.current.get(conv.id);
            if (!cached || Date.now() - cached.updatedAt > 45_000) {
              void messagesApi
                .getConversationMessages(conv.id)
                .then((thread) => {
                  conversationCacheRef.current.set(conv.id, {
                    conversation: thread.conversation,
                    messages: thread.messages,
                    updatedAt: Date.now(),
                  });
                })
                .catch(() => {});
            }
          });
        }
      } catch (err) {
        if (!quiet) {
          showToast(extractApiError(err, 'Unable to load messages.'), 'err', 3800);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, tab, searchQuery, showToast, syncShortcutsFromConversations]
  );

  useEffect(() => {
    if (authLoading || !user) return;
    const t = setTimeout(() => {
      void loadConversations();
    }, searchQuery ? 250 : 0);
    return () => clearTimeout(t);
  }, [authLoading, user, tab, searchQuery, loadConversations]);

  const openConversation = useCallback(
    async (convId: string, seedConv?: DirectConversationItem | null) => {
      if (isChatLocked(convId)) {
        const verified = await unlockChatWithAuth(tr('Unlock Chat', 'चैट अनलॉक करें'));
        if (!verified) {
          showToast(tr('Authentication required to open locked chat.', 'लॉक की गई चैट खोलने के लिए सत्यापन ज़रूरी है।'), 'info', 2500);
          return;
        }
      }
      const reqSeq = ++openReqSeqRef.current;
      activeConvIdRef.current = convId;
      const cached = conversationCacheRef.current.get(convId);
      const fallbackConv =
        cached?.conversation ||
        seedConv ||
        conversations.find((c) => c.id === convId) ||
        null;

      setActiveConv(fallbackConv);
      setMessages(cached ? cached.messages : []);
      msgOffsetsRef.current = {};
      skipAutoScrollRef.current = false;
      isNearBottomRef.current = true;
      setScrolledUp(false);
      setUnreadWhileUp(0);
      pendingInitialScrollRef.current = true;
      setChatBottomReady(Boolean(cached && cached.messages.length === 0));
      if (initialRevealTimerRef.current) clearTimeout(initialRevealTimerRef.current);
      initialRevealTimerRef.current = setTimeout(() => {
        revealChatAtBottom();
      }, 220);
      setHighlightedMsgId(null);
      setChatLoading(!cached);
      setReplyTarget(null);
      setPeerTypingName(null);
      setInChatSearchOpen(false);
      setInChatQuery('');
      setChatOpen(true);

      // Optimistically clear unread badge & marked-unread flag in inbox list
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId ? { ...c, unreadCount: 0, isMarkedUnread: false } : c
        )
      );

      try {
        const res = await messagesApi.getConversationMessages(convId);
        conversationCacheRef.current.set(convId, {
          conversation: res.conversation,
          messages: res.messages,
          updatedAt: Date.now(),
        });
        // Guard against stale responses after closing or switching to another chat
        if (reqSeq !== openReqSeqRef.current || activeConvIdRef.current !== convId) {
          return;
        }
        setActiveConv(res.conversation);
        setMessages(res.messages);
        if (!cached) {
          pendingInitialScrollRef.current = true;
          setChatBottomReady(res.messages.length === 0);
          if (initialRevealTimerRef.current) clearTimeout(initialRevealTimerRef.current);
          initialRevealTimerRef.current = setTimeout(() => {
            revealChatAtBottom();
          }, 220);
        }
        setChatLoading(false);
        void messagesApi.markConversationSeen(convId).catch(() => {});
        void loadConversations(true);
      } catch (err) {
        if (reqSeq !== openReqSeqRef.current || activeConvIdRef.current !== convId) {
          return;
        }
        setChatLoading(false);
        showToast(extractApiError(err, 'Unable to open chat.'), 'err', 3800);
        if (!cached && !fallbackConv) {
          closeChatModal();
        }
      }
    },
    [conversations, scrollToLatest, showToast, closeChatModal, isChatLocked, unlockChatWithAuth, tr, revealChatAtBottom, loadConversations]
  );

  // Handle explicit chat launch requests from Player ID / User Profile / Notifications / Invites
  const lastLaunchSeqRef = useRef(0);
  const chatLaunchTarget = pager?.chatLaunchTarget ?? null;
  const clearChatLaunchTarget = pager?.clearChatLaunchTarget;
  useEffect(() => {
    if (!chatLaunchTarget || authLoading || !user) return;
    if (chatLaunchTarget.seq === lastLaunchSeqRef.current) return;
    lastLaunchSeqRef.current = chatLaunchTarget.seq;
    const { seq, conversationId, userId, initialConversation } = chatLaunchTarget;
    clearChatLaunchTarget?.(seq);

    if (conversationId) {
      void openConversation(
        conversationId,
        (initialConversation as DirectConversationItem | undefined) ?? null
      );
    } else if (userId && userId !== user.id) {
      void messagesApi
        .openDirectConversation(userId)
        .then((conv) => openConversation(conv.id, conv))
        .catch((err) =>
          showToast(extractApiError(err, 'Unable to start direct chat.'), 'err', 3800)
        );
    }
  }, [chatLaunchTarget, authLoading, user, clearChatLaunchTarget, openConversation, showToast]);

  // Handle URL deep links (?conversationId= or ?userId=) when already mounted
  const lastDeepLinkKeyRef = useRef('');
  useEffect(() => {
    if (authLoading || !user) return;
    const convParam = Array.isArray(params.conversationId)
      ? params.conversationId[0]
      : params.conversationId;
    const userParam = Array.isArray(params.userId) ? params.userId[0] : params.userId;
    const key = `${convParam || ''}|${userParam || ''}`;
    if (!convParam && !userParam) {
      lastDeepLinkKeyRef.current = '';
      return;
    }
    if (key === lastDeepLinkKeyRef.current) return;
    lastDeepLinkKeyRef.current = key;

    if (convParam) {
      void openConversation(convParam);
    } else if (userParam && userParam !== user.id) {
      void messagesApi
        .openDirectConversation(userParam)
        .then((conv) => openConversation(conv.id, conv))
        .catch((err) =>
          showToast(extractApiError(err, 'Unable to start direct chat.'), 'err', 3800)
        );
    }
  }, [authLoading, user, params.conversationId, params.userId, openConversation, showToast]);

  // Real-time Socket.IO events
  useEffect(() => {
    if (!user) return;
    const releasePresence = retainDmPresenceRoom();
    const socket = getSocketClient();
    const convId = chatOpen && activeConv ? activeConv.id : '';
    let disposed = false;

    const joinRooms = () => {
      void getStoredToken().then((token) => {
        if (disposed || !token) return;
        socket.emit('user:join', { token });
        if (convId) {
          socket.emit('dm:join', { token, conversationId: convId });
        }
      });
    };

    const onDmMessage = (payload: {
      conversationId?: string;
      message?: DirectMessageItem;
    }) => {
      if (disposed || !payload?.message || !payload.conversationId) return;
      const msg = payload.message;
      const cached = conversationCacheRef.current.get(payload.conversationId);
      if (cached && !cached.messages.some((m) => m.id === msg.id)) {
        conversationCacheRef.current.set(payload.conversationId, {
          ...cached,
          messages: [...cached.messages, msg],
          updatedAt: Date.now(),
        });
      }
      if (payload.conversationId === activeConvIdRef.current) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        if (msg.senderUserId !== user.id) {
          void messagesApi.markConversationSeen(payload.conversationId).catch(() => {});
        }
        if (isNearBottomRef.current) {
          scrollToLatest(true);
        } else if (msg.senderUserId !== user.id) {
          setUnreadWhileUp((c) => c + 1);
        }
      }
      void loadConversations(true);
    };

    const onDmDeleted = (payload: { conversationId?: string; messageId?: string }) => {
      if (disposed || !payload?.messageId || !payload.conversationId) return;
      const cached = conversationCacheRef.current.get(payload.conversationId);
      if (cached) {
        conversationCacheRef.current.set(payload.conversationId, {
          ...cached,
          messages: cached.messages.filter((m) => m.id !== payload.messageId),
          updatedAt: Date.now(),
        });
      }
      if (payload.conversationId === activeConvIdRef.current) {
        setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
      }
      void loadConversations(true);
    };

    const onDmReacted = (payload: {
      conversationId?: string;
      messageId?: string;
      reactions?: DirectMessageReactionItem[];
    }) => {
      if (disposed || !payload?.messageId || !payload.conversationId) return;
      const cached = conversationCacheRef.current.get(payload.conversationId);
      if (cached) {
        conversationCacheRef.current.set(payload.conversationId, {
          ...cached,
          messages: cached.messages.map((m) =>
            m.id === payload.messageId ? { ...m, reactions: payload.reactions || [] } : m
          ),
          updatedAt: Date.now(),
        });
      }
      if (payload.conversationId !== activeConvIdRef.current) {
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === payload.messageId
            ? { ...m, reactions: payload.reactions || [] }
            : m
        )
      );
    };

    const onDmTyping = (payload: {
      conversationId?: string;
      userId?: string;
      userName?: string;
      isTyping?: boolean;
    }) => {
      if (
        disposed ||
        payload?.conversationId !== activeConvIdRef.current ||
        payload.userId === user.id
      ) {
        return;
      }
      setPeerTypingName(payload.isTyping ? payload.userName || tr('typing', 'टाइप कर रहे हैं') : null);
    };

    const onDmSeen = (payload: {
      conversationId?: string;
      seenByUserId?: string;
      seenAt?: string;
    }) => {
      if (
        disposed ||
        payload?.conversationId !== activeConvIdRef.current ||
        payload.seenByUserId === user.id
      ) {
        return;
      }
      const iso = payload.seenAt || new Date().toISOString();
      setMessages((prev) =>
        prev.map((m) =>
          m.senderUserId === user.id ? { ...m, seenAt: m.seenAt || iso } : m
        )
      );
      void loadConversations(true);
    };

    const onRefreshOnly = () => {
      if (!disposed) void loadConversations(true);
    };

    const onTeamRemoved = (payload: { conversationId?: string }) => {
      if (payload?.conversationId === activeConvIdRef.current) {
        setChatOpen(false);
        setActiveConv(null);
      }
      void loadConversations(true);
    };

    const onAvailabilityChanged = (payload: {
      postId?: string;
      huddleId?: string;
      status?: string;
      removedMentionUserIds?: string[];
    }) => {
      if (!payload || !payload.status) return;
      setMessages((prev) =>
        prev.map((m) => {
          const sp = (m.sharedPayload || {}) as Record<string, any>;
          if (
            payload.postId &&
            (m.messageType === 'post_mention' ||
              m.messageType === 'shared_post' ||
              m.messageType === 'post_share') &&
            String(sp.postId || '') === String(payload.postId)
          ) {
            const removedForMe =
              m.messageType === 'post_mention' &&
              Array.isArray(payload.removedMentionUserIds) &&
              payload.removedMentionUserIds.includes(user.id);
            const nextStatus = removedForMe ? 'mention_removed' : payload.status;
            return {
              ...m,
              sharedPayload: {
                ...sp,
                contentStatus: nextStatus,
                ...(nextStatus === 'deleted'
                  ? { unavailableReason: 'This post is no longer available.' }
                  : {}),
              },
            };
          }
          if (
            payload.huddleId &&
            (m.messageType === 'huddle_mention' ||
              m.messageType === 'shared_huddle' ||
              m.messageType === 'story_reshare') &&
            String(sp.huddleId || '') === String(payload.huddleId)
          ) {
            return {
              ...m,
              sharedPayload: {
                ...sp,
                contentStatus: payload.status,
                canReshare: false,
                unavailableReason:
                  payload.status === 'expired'
                    ? 'This story has expired.'
                    : 'This story is no longer available.',
              },
            };
          }
          return m;
        })
      );
    };

    joinRooms();
    socket.on('connect', joinRooms);
    socket.on('dm:message', onDmMessage);
    socket.on('dm:message-deleted', onDmDeleted);
    socket.on('dm:message-reacted', onDmReacted);
    socket.on('dm:typing', onDmTyping);
    socket.on('dm:seen', onDmSeen);
    socket.on('dm:presence', onRefreshOnly);
    socket.on('dm:group-updated', onRefreshOnly);
    socket.on('dm:group-invite', onRefreshOnly);
    socket.on('dm:request', onRefreshOnly);
    socket.on('dm:group-removed', onTeamRemoved);
    socket.on('content:availability_changed', onAvailabilityChanged);

    return () => {
      disposed = true;
      releasePresence();
      if (convId) socket.emit('dm:leave', { conversationId: convId });
      socket.off('connect', joinRooms);
      socket.off('dm:message', onDmMessage);
      socket.off('dm:message-deleted', onDmDeleted);
      socket.off('dm:message-reacted', onDmReacted);
      socket.off('dm:typing', onDmTyping);
      socket.off('dm:seen', onDmSeen);
      socket.off('dm:presence', onRefreshOnly);
      socket.off('dm:group-updated', onRefreshOnly);
      socket.off('dm:group-invite', onRefreshOnly);
      socket.off('dm:request', onRefreshOnly);
      socket.off('dm:group-removed', onTeamRemoved);
      socket.off('content:availability_changed', onAvailabilityChanged);
    };
  }, [user, chatOpen, activeConv?.id, loadConversations, scrollToLatest, tr]);

  const handleAddStoryFromDm = useCallback(
    async (huddleId: string) => {
      if (!huddleId || loadingReshareId) return;
      setLoadingReshareId(huddleId);
      try {
        const res = await communityApi.fetchHuddleReshareInfo(huddleId);
        const h = res?.huddle;
        if (!h) {
          showToast(tr('This story is no longer available.', 'यह स्टोरी उपलब्ध नहीं है।'), 'err');
          return;
        }
        setReshareSource({
          huddleId: h.id,
          mediaType: h.mediaType,
          mediaUrl: h.mediaUrl || '',
          thumbnailUrl: h.thumbnailUrl || '',
          durationSeconds: h.durationSeconds ?? null,
          textCard: h.textCard || null,
          sportType: h.sportType || '',
          creatorUserId: h.rootCreator.id,
          creatorName: h.rootCreator.name,
          creatorUsername: h.rootCreator.username,
          creatorAvatarUrl: h.rootCreator.avatarUrl,
        });
      } catch (err) {
        showToast(
          extractApiError(
            err,
            tr('Cannot reshare this story right now.', 'इस स्टोरी को अभी रीशेयर नहीं किया जा सकता।')
          ),
          'err'
        );
      } finally {
        setLoadingReshareId(null);
      }
    },
    [loadingReshareId, showToast, tr]
  );

  const emitTyping = (isTyping: boolean) => {
    if (!activeConv) return;
    getSocketClient().emit('dm:typing', {
      conversationId: activeConv.id,
      isTyping,
    });
  };

  const handleDraftChange = (val: string) => {
    setDraft(val);
    emitTyping(Boolean(val.trim()));
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => emitTyping(false), 1500);
  };

  // Optimistic text send with revert on failure
  const handleSendText = async (overrideText?: string) => {
    const raw = typeof overrideText === 'string' ? overrideText : draft;
    if (!activeConv || !raw.trim() || sending || !user) return;
    const text = raw.trim();
    const tempId = `temp-${Date.now()}`;
    const replyRef = replyTarget;
    const optimisticMsg: DirectMessageItem = {
      id: tempId,
      conversationId: activeConv.id,
      senderUserId: user.id,
      sender: {
        id: user.id,
        name: user.name,
        username: user.username || '',
        avatarUrl: user.avatarUrl || '',
      },
      recipientUserId: activeConv.peer?.id || null,
      messageType: 'text',
      text,
      mediaUrl: '',
      thumbnailUrl: '',
      replyTo: replyRef
        ? {
            id: replyRef.id,
            senderUserId: replyRef.senderUserId,
            senderName: replyRef.sender?.name || 'Member',
            messageType: replyRef.messageType,
            text: replyRef.text,
          }
        : null,
      reactions: [],
      deliveredAt: null,
      seenAt: null,
      createdAt: new Date().toISOString(),
    };

    setDraft('');
    setReplyTarget(null);
    emitTyping(false);
    setSending(true);
    setMessages((prev) => [...prev, optimisticMsg]);
    scrollToLatest(true);

    try {
      const targetConvId = activeConv.id;
      const msg = await messagesApi.sendDirectMessage(targetConvId, {
        messageType: 'text',
        text,
        replyToMessageId: replyRef?.id || null,
        clientTempId: tempId,
      });
      setMessages((prev) => {
        const replaced = prev.map((m) => (m.id === tempId ? msg : m));
        const seen = new Set<string>();
        const deduped = replaced.filter((m) => {
          if (seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        });
        const cached = conversationCacheRef.current.get(targetConvId);
        if (cached) {
          conversationCacheRef.current.set(targetConvId, {
            ...cached,
            messages: deduped,
            updatedAt: Date.now(),
          });
        }
        return deduped;
      });
      scrollToLatest(true);
      void loadConversations(true);
    } catch (err) {
      // Revert optimistic message
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft(text);
      showToast(extractApiError(err, 'Could not send message.'), 'err', 3800);
    } finally {
      setSending(false);
    }
  };

  // Pick image/video -> open WhatsApp-style preview composer!
  const handlePickForPreview = async (source: 'library' | 'camera') => {
    setAttachMenuOpen(false);
    const picked =
      source === 'camera'
        ? await captureMediaWithCamera({ allowVideos: true }).then((r) => ({
            assets: r.asset ? [r.asset] : [],
            error: r.error,
            cancelled: r.cancelled,
          }))
        : await pickMediaFromLibrary({ allowVideos: true, allowsMultiple: false });

    if (picked.error) {
      showToast(picked.error, 'err', 3800);
      return;
    }
    const asset = picked.assets[0];
    if (picked.cancelled || !asset) return;
    setMediaCaption('');
    setStagedMedia({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType,
      type: asset.type,
      durationSeconds: asset.durationSeconds,
    });
  };

  const handleConfirmSendStagedMedia = async () => {
    if (!activeConv || !stagedMedia || chatUploading) return;
    const targetMedia = stagedMedia;
    const caption = mediaCaption.trim();
    setChatUploading(true);
    try {
      const uploaded = await communityApi.uploadMedia({
        uri: targetMedia.uri,
        name: targetMedia.name,
        mimeType: targetMedia.mimeType,
        context: 'chat',
        durationSeconds: targetMedia.durationSeconds,
      });
      const msg = await messagesApi.sendDirectMessage(activeConv.id, {
        messageType: uploaded.type === 'video' ? 'video' : 'image',
        mediaUrl: uploaded.url,
        text: caption,
        replyToMessageId: replyTarget?.id || null,
      });
      setStagedMedia(null);
      setMediaCaption('');
      setReplyTarget(null);
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      scrollToLatest(true);
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Could not upload media.'), 'err', 3800);
    } finally {
      setChatUploading(false);
    }
  };

  const handleSendImageUrl = async () => {
    if (!activeConv) return;
    const url = imageUrlInput.trim();
    if (!/^https?:\/\//i.test(url)) {
      showToast(tr('Enter a valid https:// URL.', 'मान्य https:// URL दर्ज करें।'), 'err', 3200);
      return;
    }
    setSending(true);
    try {
      const msg = await messagesApi.sendDirectMessage(activeConv.id, {
        messageType: 'image',
        mediaUrl: url,
        text: '',
      });
      setAttachMenuOpen(false);
      setImageUrlInput('');
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      scrollToLatest(true);
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Could not send file.'), 'err', 3800);
    } finally {
      setSending(false);
    }
  };

  // Optimistic reaction toggle (used by double-tap heart AND reaction bar)
  const handleReact = useCallback(
    async (msg: DirectMessageItem, emoji: string) => {
      if (!activeConv || !user || msg.id.startsWith('temp-')) return;
      setSelectedMsg(null);
      const prevReactions = msg.reactions || [];
      const alreadyMine = prevReactions.some(
        (r) => r.userId === user.id && r.emoji === emoji
      );
      const optimisticReactions: DirectMessageReactionItem[] = alreadyMine
        ? prevReactions.filter((r) => !(r.userId === user.id && r.emoji === emoji))
        : [
            ...prevReactions.filter((r) => r.userId !== user.id),
            {
              userId: user.id,
              emoji,
              user: {
                id: user.id,
                name: user.name,
                username: user.username || '',
                avatarUrl: user.avatarUrl || '',
              },
            },
          ];

      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, reactions: optimisticReactions } : m))
      );

      try {
        const res = await messagesApi.reactDirectMessage(activeConv.id, msg.id, emoji);
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, reactions: res.reactions } : m))
        );
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, reactions: prevReactions } : m))
        );
        showToast(extractApiError(err, 'Could not react.'), 'err', 3500);
      }
    },
    [activeConv, user, showToast]
  );

  const triggerHeartFlash = (msgId: string) => {
    setHeartFlashId(msgId);
    heartAnim.setValue(0.3);
    Animated.sequence([
      Animated.spring(heartAnim, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(heartAnim, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start(() => setHeartFlashId((curr) => (curr === msgId ? null : curr)));
  };

  // Single click opens full screen media/shared route; double click likes message!
  const handleMessagePress = (msg: DirectMessageItem) => {
    const now = Date.now();
    const isDoubleTap =
      lastTapRef.current.id === msg.id && now - lastTapRef.current.time < 280;
    lastTapRef.current = { id: msg.id, time: now };

    if (isDoubleTap) {
      lastTapRef.current = { id: '', time: 0 };
      triggerHeartFlash(msg.id);
      void handleReact(msg, '❤️');
      return;
    }

    const imgUri =
      msg.messageType === 'image' && msg.mediaUrl
        ? resolveApiMediaUrl(msg.mediaUrl) || msg.mediaUrl
        : null;
    if (imgUri) {
      setFullscreenMedia({
        url: imgUri,
        type: 'image',
        caption: msg.text,
        senderName: msg.sender?.name,
      });
      return;
    }
    if (msg.messageType === 'video' && msg.mediaUrl) {
      const vidUri = resolveApiMediaUrl(msg.mediaUrl) || msg.mediaUrl;
      setFullscreenMedia({
        url: vidUri,
        type: 'video',
        caption: msg.text,
        senderName: msg.sender?.name,
      });
      return;
    }
    if (msg.messageType === 'team_alarm') {
      const nid = String((msg.sharedPayload || {}).noteId || '');
      if (nid) setTeamAlarmNoteId(nid);
      return;
    }
    const sharedRoute = getSharedRoute(msg);
    if (sharedRoute) {
      setChatOpen(false);
      router.push(sharedRoute as never);
      return;
    }
    if (msg.mediaUrl && /^https?:\/\//i.test(msg.mediaUrl)) {
      setFullscreenMedia({
        url: msg.mediaUrl,
        type: 'file',
        caption: msg.text,
        senderName: msg.sender?.name,
      });
    }
  };

  const handleDeleteMessage = async (
    msg: DirectMessageItem,
    scope: 'everyone' | 'me'
  ) => {
    if (!activeConv) return;
    setSelectedMsg(null);
    const snapshot = messages;
    // Optimistic removal
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    try {
      await messagesApi.deleteDirectMessage(activeConv.id, msg.id, scope);
      void loadConversations(true);
    } catch (err) {
      setMessages(snapshot);
      showToast(extractApiError(err, 'Could not delete message.'), 'err', 3600);
    }
  };

  const handlePinMessage = async (msg: DirectMessageItem) => {
    if (!activeConv) return;
    setSelectedMsg(null);
    try {
      await messagesApi.pinMessage(activeConv.id, msg.id);
      showToast(tr('Message pin toggled.', 'मैसेज पिन अपडेट हुआ।'), 'ok', 2500);
    } catch (err) {
      showToast(extractApiError(err, 'Could not pin message.'), 'err', 3500);
    }
  };

  const handleToggleConvPref = async (
    targetConv: DirectConversationItem,
    field: 'isPinned' | 'isArchived' | 'isMuted' | 'isMarkedUnread',
    duration?: MuteDurationOption
  ) => {
    if (field === 'isMuted' && !targetConv.isMuted && !duration) {
      setChatMenuOpen(false);
      setMuteTargetConv(targetConv);
      setMuteModalOpen(true);
      return;
    }
    const prevActive = activeConv;
    const prevList = conversations;
    const isCurrentlyUnread =
      field === 'isMarkedUnread'
        ? targetConv.unreadCount > 0 || Boolean(targetConv.isMarkedUnread)
        : false;
    const nextVal =
      field === 'isMuted' && duration
        ? true
        : field === 'isMarkedUnread'
          ? !isCurrentlyUnread
          : !targetConv[field];
    setChatMenuOpen(false);

    // Instant optimistic update
    if (activeConv?.id === targetConv.id) {
      setActiveConv({
        ...activeConv,
        [field]: nextVal,
        ...(field === 'isMarkedUnread' && !nextVal ? { unreadCount: 0 } : {}),
      });
    }
    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetConv.id
          ? {
              ...c,
              [field]: nextVal,
              ...(field === 'isMarkedUnread' && !nextVal ? { unreadCount: 0 } : {}),
            }
          : c
      )
    );
    if (field === 'isArchived' && nextVal && activeConv?.id === targetConv.id) {
      closeChatModal();
      setInfoOpen(false);
    }

    try {
      await messagesApi.updateConversationPreferences(targetConv.id, {
        [field]: nextVal,
        ...(field === 'isMuted' && nextVal
          ? { muteDuration: duration || ('always' as const) }
          : {}),
      });
      if (field === 'isMuted' && nextVal && duration) {
        const label = duration === '8h' ? '8h' : duration === '1w' ? '1 week' : 'always';
        showToast(tr(`Muted (${label})`, `म्यूट (${label})`), 'ok', 2200);
      } else if (field === 'isPinned') {
        showToast(nextVal ? tr('Chat pinned', 'चैट पिन हुई') : tr('Chat unpinned', 'चैट अनपिन हुई'), 'ok', 2000);
      } else if (field === 'isArchived') {
        showToast(nextVal ? tr('Chat archived', 'चैट आर्काइव हुई') : tr('Chat unarchived', 'चैट अनआर्काइव हुई'), 'ok', 2000);
      } else if (field === 'isMarkedUnread') {
        showToast(
          nextVal ? tr('Marked as unread', 'अपठित चिह्नित किया') : tr('Marked as read', 'पढ़ा हुआ चिह्नित किया'),
          'ok',
          2000
        );
      }
      void loadConversations(true);
    } catch (err) {
      if (prevActive) setActiveConv(prevActive);
      setConversations(prevList);
      showToast(extractApiError(err, 'Could not update chat setting.'), 'err', 3600);
    }
  };

  const handleTogglePref = async (
    field: 'isPinned' | 'isArchived' | 'isMuted' | 'isMarkedUnread',
    duration?: MuteDurationOption
  ) => {
    const target = field === 'isMuted' && muteTargetConv ? muteTargetConv : activeConv;
    if (!target) return;
    if (field === 'isMuted') setMuteTargetConv(null);
    await handleToggleConvPref(target, field, duration);
  };

  const handleBlockPeerByConv = async (targetConv: DirectConversationItem) => {
    const peerId = targetConv.peer?.id;
    if (!peerId) return;
    setChatMenuOpen(false);
    try {
      const res = await communityApi.toggleBlockUser(peerId);
      await setPeerBlocked(peerId, res.blocked);
      showToast(
        res.blocked
          ? tr('User blocked.', 'यूज़र ब्लॉक हो गया।')
          : tr('User unblocked.', 'यूज़र अनब्लॉक हो गया।'),
        'ok',
        2800
      );
      if (res.blocked && activeConv?.id === targetConv.id) {
        closeChatModal();
      }
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Could not update block status.'), 'err', 3500);
    }
  };

  const handleBlockPeer = async () => {
    if (!activeConv) return;
    await handleBlockPeerByConv(activeConv);
  };

  const handleClearConvById = async (targetConv: DirectConversationItem) => {
    try {
      await messagesApi.clearConversation(targetConv.id);
      conversationCacheRef.current.delete(targetConv.id);
      if (activeConv?.id === targetConv.id) {
        setMessages([]);
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConv.id
            ? { ...c, lastMessageText: '', unreadCount: 0, isMarkedUnread: false }
            : c
        )
      );
      showToast(tr('Chat cleared.', 'चैट साफ़ हो गई।'), 'ok', 2200);
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Could not clear chat.'), 'err', 3400);
    }
  };

  const handleToggleLockConv = async (targetConv: DirectConversationItem) => {
    const res = await toggleLockChat(targetConv.id);
    if (!res.ok) {
      showToast(tr('Biometric verification cancelled.', 'बायोमेट्रिक सत्यापन रद्द हुआ।'), 'info', 2400);
      return;
    }
    showToast(
      res.locked
        ? tr('Chat locked with biometric.', 'चैट लॉक हो गई।')
        : tr('Chat unlocked.', 'चैट अनलॉक हो गई।'),
      'ok',
      2400
    );
  };

  const toggleSelectConv = (convId: string) => {
    triggerLightHaptic();
    setSelectedConvIds((prev) => {
      const next = new Set(prev);
      if (next.has(convId)) next.delete(convId);
      else next.add(convId);
      return next;
    });
  };

  const enterSelectAll = () => {
    triggerLightHaptic();
    setSelectMode(true);
    setSelectedConvIds(new Set(conversations.map((c) => c.id)));
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedConvIds(new Set());
  };

  const runBulkAction = async (
    action: 'pin' | 'mute' | 'archive' | 'markRead' | 'markUnread' | 'clear' | 'delete'
  ) => {
    const ids = Array.from(selectedConvIds);
    if (ids.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      const selectedConvs = conversations.filter((c) => selectedConvIds.has(c.id));
      await Promise.all(
        selectedConvs.map(async (c) => {
          if (action === 'pin') {
            await messagesApi.updateConversationPreferences(c.id, { isPinned: !c.isPinned });
          } else if (action === 'mute') {
            await messagesApi.updateConversationPreferences(c.id, { isMuted: !c.isMuted });
          } else if (action === 'archive') {
            await messagesApi.updateConversationPreferences(c.id, { isArchived: !c.isArchived });
          } else if (action === 'markRead') {
            await messagesApi.updateConversationPreferences(c.id, { isMarkedUnread: false });
          } else if (action === 'markUnread') {
            await messagesApi.updateConversationPreferences(c.id, { isMarkedUnread: true });
          } else if (action === 'clear') {
            await messagesApi.clearConversation(c.id);
            conversationCacheRef.current.delete(c.id);
          } else if (action === 'delete') {
            await messagesApi.deleteConversation(c.id);
            conversationCacheRef.current.delete(c.id);
          }
        })
      );
      showToast(
        tr(`${ids.length} chats updated.`, `${ids.length} चैट अपडेट हुईं।`),
        'ok',
        2400
      );
      exitSelectMode();
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Some actions failed.'), 'err', 3400);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleReportPeer = async () => {
    const peerId = activeConv?.peer?.id;
    if (!peerId) return;
    setChatMenuOpen(false);
    try {
      await communityApi.submitContentReport({
        targetType: 'user',
        targetId: peerId,
        reason: 'Inappropriate behavior in chat',
      });
      showToast(
        tr('Report submitted for review.', 'रिपोर्ट समीक्षा के लिए भेजी गई।'),
        'ok',
        3000
      );
    } catch (err) {
      showToast(extractApiError(err, 'Could not submit report.'), 'err', 3500);
    }
  };

  const startVoiceRecording = async () => {
    if (isRecording || voiceSending || !activeConv) return;
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        showToast(
          tr('Allow microphone permission to record voice notes.', 'वॉइस नोट के लिए माइक अनुमति दें।'),
          'err',
          3500
        );
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordSecs(0);
      triggerLightHaptic();
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      recordTimerRef.current = setInterval(() => {
        setRecordSecs((s) => s + 1);
      }, 1000);
    } catch (err) {
      showToast(extractApiError(err, 'Could not start recording.'), 'err', 3200);
    }
  };

  const cancelVoiceRecording = async () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = recordingRef.current;
    recordingRef.current = null;
    setIsRecording(false);
    setRecordSecs(0);
    if (rec) {
      try {
        await rec.stopAndUnloadAsync();
      } catch {
        // Ignore cleanup errors
      }
    }
  };

  const stopAndSendVoiceRecording = async () => {
    if (!activeConv || !recordingRef.current || voiceSending) return;
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = recordingRef.current;
    recordingRef.current = null;
    const duration = Math.max(1, recordSecs);
    setIsRecording(false);
    setRecordSecs(0);
    setVoiceSending(true);
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      if (!uri) throw new Error('Audio recording file missing.');
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
      const uploaded = await communityApi.uploadMedia({
        uri,
        name: `voice-${Date.now()}.m4a`,
        mimeType: 'audio/mp4',
        context: 'chat_audio',
        durationSeconds: duration,
      });
      const msg = await messagesApi.sendDirectMessage(activeConv.id, {
        messageType: 'audio',
        mediaUrl: uploaded.url,
        text: '',
        replyToMessageId: replyTarget?.id || null,
      });
      setReplyTarget(null);
      triggerLightHaptic();
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      scrollToLatest(true);
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Could not send voice note.'), 'err', 3500);
    } finally {
      setVoiceSending(false);
    }
  };

  const handleClearChat = async () => {
    if (!activeConv) return;
    const targetId = activeConv.id;
    const prevMsgs = messages;
    setMessages([]);
    const cached = conversationCacheRef.current.get(targetId);
    if (cached) {
      conversationCacheRef.current.set(targetId, {
        ...cached,
        messages: [],
        updatedAt: Date.now(),
      });
    }
    setInfoOpen(false);
    setChatMenuOpen(false);
    try {
      await messagesApi.clearConversation(targetId);
      showToast(tr('Chat cleared.', 'चैट साफ़ हो गई।'), 'ok', 2600);
      void loadConversations(true);
    } catch (err) {
      setMessages(prevMsgs);
      showToast(extractApiError(err, 'Could not clear chat.'), 'err', 3600);
    }
  };

  const handleDeleteConvById = async (targetConv: DirectConversationItem) => {
    const targetId = targetConv.id;
    const prevList = conversations;
    conversationCacheRef.current.delete(targetId);
    setInfoOpen(false);
    setChatMenuOpen(false);
    if (activeConv?.id === targetId) {
      closeChatModal();
    }
    setConversations((prev) => prev.filter((c) => c.id !== targetId));
    try {
      await messagesApi.deleteConversation(targetId);
      if (getShortcutForConversation(targetId)) {
        void removeShortcut(targetId);
      }
      showToast(tr('Chat deleted.', 'चैट हटाई गई।'), 'ok', 2600);
    } catch (err) {
      setConversations(prevList);
      showToast(extractApiError(err, 'Could not delete chat.'), 'err', 3600);
    }
  };

  const handleDeleteChat = async () => {
    if (!activeConv) return;
    await handleDeleteConvById(activeConv);
  };

  useEffect(() => {
    if (!user?.id) {
      setPendingNotesCount(0);
      return;
    }
    let alive = true;
    const fetchPending = async () => {
      try {
        const res = await notesApi.listNotes();
        if (alive) setPendingNotesCount(res.pendingCount || 0);
      } catch {
        // non-fatal
      }
    };
    void fetchPending();
    const sock = getSocketClient();
    const onNoteUpdate = () => void fetchPending();
    sock.on('note:reminder-updated', onNoteUpdate);
    return () => {
      alive = false;
      sock.off('note:reminder-updated', onNoteUpdate);
    };
  }, [user?.id]);

  useEffect(() => {
    if (params.openNotes === '1' && user?.id) {
      setNotesModalOpen(true);
    }
  }, [params.openNotes, params.notesTab, params.notesSub, user?.id]);

  const handleLeaveTeam = async () => {
    if (!activeConv) return;
    setChatMenuOpen(false);
    setInfoOpen(false);
    try {
      await messagesApi.leaveGroup(activeConv.id);
      setChatOpen(false);
      setActiveConv(null);
      showToast(tr('You left the team.', 'आपने टीम छोड़ दी।'), 'ok', 3000);
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to leave team.'), 'err', 3600);
    }
  };

  const handleRequestAction = async (
    conv: DirectConversationItem,
    action: 'accept' | 'decline'
  ) => {
    const prevList = conversations;
    setConversations((prev) => prev.filter((c) => c.id !== conv.id));
    try {
      if (conv.isGroupInvitePending) {
        if (action === 'accept') await messagesApi.acceptGroupInvite(conv.id);
        else await messagesApi.declineGroupInvite(conv.id);
      } else {
        if (action === 'accept') await messagesApi.acceptMessageRequest(conv.id);
        else await messagesApi.declineMessageRequest(conv.id);
      }
      showToast(
        action === 'accept' ? tr('Accepted!', 'स्वीकार किया!') : tr('Declined.', 'अस्वीकार किया।'),
        'ok',
        2600
      );
      void loadConversations(true);
    } catch (err) {
      setConversations(prevList);
      showToast(extractApiError(err, 'Action failed.'), 'err', 3600);
    }
  };

  const handleSearchUsers = useCallback(async (overrideQuery?: string) => {
    const q = (overrideQuery ?? userSearch).trim();
    if (!q) {
      setUserResults([]);
      setDmSearchedQuery('');
      return;
    }
    setUserSearching(true);
    try {
      const users = await messagesApi.searchUsers(q);
      setUserResults(users.filter((u) => u.id !== user?.id));
      setDmSearchedQuery(q);
    } catch (err) {
      showToast(extractApiError(err, 'Could not search users.'), 'err', 3500);
    } finally {
      setUserSearching(false);
    }
  }, [userSearch, user?.id, showToast]);

  useEffect(() => {
    if (!newDmOpen) return;
    const q = userSearch.trim();
    if (q.length < 2) {
      setUserResults([]);
      setDmSearchedQuery('');
      return;
    }
    const t = setTimeout(() => {
      void handleSearchUsers(q);
    }, 300);
    return () => clearTimeout(t);
  }, [newDmOpen, userSearch, handleSearchUsers]);

  const handleStartDirectChat = async (targetUser: DiscoverUserItem) => {
    setNewDmOpen(false);
    setUserSearch('');
    setUserResults([]);
    setDmSearchedQuery('');
    try {
      const conv = await messagesApi.openDirectConversation(targetUser.id);
      void openConversation(conv.id);
      void loadConversations(true);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to open chat.'), 'err', 3600);
    }
  };

  const visibleMessages = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        (m.text || '').toLowerCase().includes(q) ||
        (m.sender?.name || '').toLowerCase().includes(q)
    );
  }, [messages, inChatQuery]);

  if (authLoading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]} edges={['top']}>
        <ActivityIndicator size="small" color={colors.brand} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]} edges={['top']}>
        <SwipeTabWrapper currentTab="chat">
        <View style={[styles.guestCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MessageCircle size={32} color={colors.brand} />
          <Text style={[styles.guestTitle, { color: colors.text }]}>
            {tr('Sign in to Message', 'चैट करने के लिए साइन इन करें')}
          </Text>
          <Text style={[styles.guestDesc, { color: colors.muted }]}>
            {tr(
              'Chat directly with players, captains, teammates, and team squads in real time.',
              'खिलाड़ियों, कप्तानों और टीम साथियों से रीयल-टाइम चैट करें।'
            )}
          </Text>
          <Pressable
            onPress={() => router.push('/login')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <LogIn size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>{tr('Sign In', 'साइन इन')}</Text>
          </Pressable>
        </View>
        </SwipeTabWrapper>
      </SafeAreaView>
    );
  }

  const tabs: Array<{ key: MessagesTab; label: string; count: number }> = [
    { key: 'all', label: tr('All', 'सभी'), count: allUnreadCount },
    { key: 'inbox', label: tr('Inbox', 'इनबॉक्स'), count: inboxUnreadCount },
    { key: 'groups', label: tr('Teams', 'टीमें'), count: groupUnreadCount },
    { key: 'requests', label: tr('Requests', 'अनुरोध'), count: requestUnreadCount },
    { key: 'archived', label: tr('Archived', 'आर्काइव'), count: archivedUnreadCount },
  ];

  const renderPreviewContent = (conv: DirectConversationItem) => {
    if (isChatLocked(conv.id)) {
      return (
        <View style={styles.previewInlineRow}>
          <Lock size={12.5} color={colors.muted} />
          <Text style={[styles.convPreview, { color: colors.muted, fontStyle: 'italic' }]} numberOfLines={1}>
            {tr('Locked chat', 'लॉक की गई चैट')}
          </Text>
        </View>
      );
    }
    const isMine = Boolean(conv.lastMessageSenderId && conv.lastMessageSenderId === user.id);
    const isUnread = conv.unreadCount > 0 || Boolean(conv.isMarkedUnread);
    const t = conv.lastMessageType;
    const raw = (conv.lastMessageText || '').trim();

    let mediaIcon: ReactNode = null;
    let fallbackText = tr('No messages yet', 'अभी कोई मैसेज नहीं');
    if (t === 'image') {
      mediaIcon = <ImageIcon size={13} color={colors.muted} />;
      fallbackText = tr('Photo', 'फ़ोटो');
    } else if (t === 'video') {
      mediaIcon = <Video size={13} color={colors.muted} />;
      fallbackText = tr('Video', 'वीडियो');
    } else if (t === 'audio') {
      mediaIcon = <Mic size={13} color={colors.muted} />;
      fallbackText = tr('Voice note', 'वॉइस नोट');
    } else if (t === 'team_alarm') {
      mediaIcon = <AlarmClock size={13} color={colors.brand} />;
      fallbackText = tr('Team alarm', 'टीम अलार्म');
    } else if (t.startsWith('shared_') || t === 'group_invite') {
      mediaIcon = <FileText size={13} color={colors.muted} />;
      fallbackText = t === 'group_invite' ? tr('Team invite', 'टीम आमंत्रण') : tr('Shared item', 'शेयर किया');
    }

    const prefix = isMine ? `${tr('You', 'आप')}: ` : '';
    const displayText = raw || fallbackText;

    return (
      <View style={styles.previewInlineRow}>
        {isMine ? (
          conv.lastMessageSeen ? (
            <CheckCheck size={14} color={BLUE_TICK} />
          ) : (
            <Check size={13} color={colors.muted} />
          )
        ) : null}
        {mediaIcon}
        <Text
          style={[
            styles.convPreview,
            { color: isUnread ? colors.text : colors.muted },
            isUnread && { fontWeight: '700' },
          ]}
          numberOfLines={1}
        >
          {prefix}
          {displayText}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={['top']}
    >
      <SwipeTabWrapper currentTab="chat" enabled={!chatOpen}>
        {/* Top Header / Multi-Select Header */}
        {selectMode ? (
          <View
            style={[
              styles.headerBar,
              { backgroundColor: colors.headerBg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable onPress={exitSelectMode} hitSlop={8}>
                <X size={21} color={colors.text} />
              </Pressable>
              <Text style={[styles.headerHeading, { color: colors.text, fontSize: 18 }]}>
                {selectedConvIds.size} {tr('selected', 'चुनी गईं')}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                if (selectedConvIds.size === conversations.length) {
                  setSelectedConvIds(new Set());
                } else {
                  setSelectedConvIds(new Set(conversations.map((c) => c.id)));
                }
              }}
              style={[
                styles.selectAllPill,
                { backgroundColor: colors.brandSoft, borderColor: colors.brand },
              ]}
            >
              <Text style={[styles.selectAllPillText, { color: colors.brand }]}>
                {selectedConvIds.size === conversations.length
                  ? tr('Clear all', 'सभी हटाएं')
                  : tr('Select all', 'सभी चुनें')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View
            style={[
              styles.headerBar,
              { backgroundColor: colors.headerBg },
            ]}
          >
            <Text style={[styles.headerHeading, { color: colors.text }]}>
              {tr('Chat', 'चैट')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => {
                  setUserSearch('');
                  setUserResults([]);
                  setDmSearchedQuery('');
                  setNewDmOpen(true);
                }}
                style={[styles.iconBtnPrimary, { backgroundColor: colors.brand }]}
                accessibilityLabel={tr('New Direct Message', 'नई चैट')}
              >
                <Plus size={18} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() => setNotesModalOpen(true)}
                style={[
                  styles.iconBtnNeutral,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
                accessibilityLabel={tr('Notes & Alarms', 'नोट्स और अलार्म')}
              >
                <StickyNote size={17} color={colors.brand} />
                {pendingNotesCount > 0 ? (
                  <View style={[styles.notesHeaderBadge, { backgroundColor: '#EF4444' }]}>
                    <Text style={styles.notesHeaderBadgeText}>
                      {pendingNotesCount > 9 ? '9+' : pendingNotesCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
              <Pressable
                onPress={() => setNewTeamOpen(true)}
                style={[
                  styles.iconBtnNeutral,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
                accessibilityLabel={tr('Create Team Chat', 'नई टीम चैट बनाएं')}
              >
                <Users size={17} color={colors.text} />
              </Pressable>
            </View>
          </View>
        )}

        {/* Search Bar */}
        <View
          style={[
            styles.topControls,
            { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
            ]}
          >
            <Search size={15} color={colors.muted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={tr('Search chats & teams...', 'चैट और टीमें खोजें...')}
              placeholderTextColor={colors.muted}
              style={[styles.searchInput, { color: colors.text }]}
            />
          </View>
        </View>

        {/* Tabs */}
        <IndependentHorizontalScroll
          ref={tabScrollRef}
          onLayout={(e) => {
            tabViewportRef.current = e.nativeEvent.layout.width;
          }}
          showsHorizontalScrollIndicator={false}
          style={[
            styles.tabBarScroll,
            { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
          ]}
          contentContainerStyle={styles.tabBar}
        >
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onLayout={(e) => {
                  const { x, width: w } = e.nativeEvent.layout;
                  tabLayoutsRef.current[t.key] = { x, width: w };
                }}
                onPress={() => {
                  setTab(t.key);
                  scrollTabIntoView(t.key);
                }}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: active ? colors.brand : colors.surfaceMuted,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    { color: active ? '#FFFFFF' : colors.textBody },
                  ]}
                >
                  {t.label}
                </Text>
                {t.count > 0 ? (
                  <View
                    style={[
                      styles.tabCountBadge,
                      { backgroundColor: active ? 'rgba(255,255,255,0.28)' : colors.brand },
                    ]}
                  >
                    <Text style={styles.tabCountText}>{t.count > 99 ? '99+' : t.count}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </IndependentHorizontalScroll>

        {/* Conversations List (WhatsApp style!) */}
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadConversations(true);
              }}
              tintColor={colors.brand}
              colors={[colors.brand]}
            />
          }
        >
          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : conversations.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <MessageCircle size={30} color={colors.muted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {tr('No conversations here', 'यहाँ कोई चैट नहीं है')}
              </Text>
              <Text style={[styles.mutedText, { color: colors.muted }]}>
                {tab === 'requests'
                  ? tr('No pending requests or team invites.', 'कोई अनुरोध या टीम आमंत्रण नहीं है।')
                  : tab === 'archived'
                    ? tr('Archived chats will appear here.', 'आर्काइव चैट यहाँ दिखेंगी।')
                    : tr('Start a new chat or create a team chat.', 'नई चैट शुरू करें या टीम चैट बनाएं।')}
              </Text>
            </View>
          ) : (
            conversations.map((conv) => {
              const title = getDisplayName(conv);
              const avatar = getConversationAvatar(conv);
              const isSelected = selectedConvIds.has(conv.id);
              const isUnread = conv.unreadCount > 0 || Boolean(conv.isMarkedUnread);
              const locked = isChatLocked(conv.id);
              const showReqActions =
                !selectMode && (conv.isIncomingRequest || conv.isGroupInvitePending);
              return (
                <View
                  key={conv.id}
                  style={[
                    styles.convCard,
                    {
                      backgroundColor: isSelected
                        ? colors.brandSoft
                        : isUnread
                          ? colors.brandSoft
                          : colors.surface,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      if (selectMode) {
                        toggleSelectConv(conv.id);
                      } else {
                        void openConversation(conv.id);
                      }
                    }}
                    onLongPress={() => {
                      triggerMediumHaptic();
                      if (selectMode) {
                        toggleSelectConv(conv.id);
                      } else {
                        setLongPressConv(conv);
                      }
                    }}
                    delayLongPress={260}
                    style={styles.convRow}
                  >
                    {selectMode ? (
                      <View
                        style={[
                          styles.selectCheckCircle,
                          {
                            borderColor: isSelected ? colors.brand : colors.muted,
                            backgroundColor: isSelected ? colors.brand : 'transparent',
                          },
                        ]}
                      >
                        {isSelected ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
                      </View>
                    ) : null}
                    <View style={styles.avatarWrap}>
                      <TeamAvatar name={title} logoUrl={avatar} size={50} />
                      {conv.conversationType !== 'group' && conv.peer?.isOnline ? (
                        <View
                          style={[
                            styles.onlineDot,
                            { borderColor: colors.surface },
                          ]}
                        />
                      ) : null}
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={styles.convTopLine}>
                        <Text
                          style={[styles.convName, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {title}
                        </Text>
                        <Text
                          style={[
                            styles.convTime,
                            {
                              color: isUnread ? colors.brand : colors.muted,
                            },
                          ]}
                        >
                          {formatListTime(conv.lastMessageAt)}
                        </Text>
                      </View>
                      <View style={styles.convBottomLine}>
                        {renderPreviewContent(conv)}
                        <View style={styles.convBadges}>
                          {locked ? <Lock size={12} color={colors.muted} /> : null}
                          {conv.isPinned ? <Pin size={12} color={colors.muted} /> : null}
                          {conv.isMuted ? <VolumeX size={12} color={colors.muted} /> : null}
                          {conv.unreadCount > 0 ? (
                            <View
                              style={[
                                styles.unreadBadge,
                                { backgroundColor: colors.brand },
                              ]}
                            >
                              <Text style={styles.unreadText}>
                                {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                              </Text>
                            </View>
                          ) : conv.isMarkedUnread ? (
                            <View
                              style={[
                                styles.markedUnreadDot,
                                { backgroundColor: colors.brand },
                              ]}
                            />
                          ) : null}
                        </View>
                      </View>
                    </View>
                  </Pressable>

                  {showReqActions ? (
                    <View style={styles.reqActionRow}>
                      <Pressable
                        onPress={() => void handleRequestAction(conv, 'accept')}
                        style={[styles.smallBtnEmerald, { flex: 1 }]}
                      >
                        <Text style={styles.smallBtnTextWhite}>
                          {tr('Accept', 'स्वीकार करें')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => void handleRequestAction(conv, 'decline')}
                        style={[
                          styles.smallBtnNeutral,
                          {
                            flex: 1,
                            backgroundColor: colors.surfaceMuted,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.smallBtnText, { color: colors.text }]}>
                          {tr('Decline', 'अस्वीकार')}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Multi-Select Bulk Action Bar */}
        {selectMode && selectedConvIds.size > 0 ? (
          <View
            style={[
              styles.bulkBar,
              {
                backgroundColor: colors.headerBg,
                borderTopColor: colors.border,
              },
            ]}
          >
            <Pressable
              disabled={bulkBusy}
              onPress={() => void runBulkAction('pin')}
              style={styles.bulkActionBtn}
            >
              <Pin size={18} color={colors.text} />
              <Text style={[styles.bulkActionText, { color: colors.text }]}>
                {tr('Pin', 'पिन')}
              </Text>
            </Pressable>
            <Pressable
              disabled={bulkBusy}
              onPress={() => void runBulkAction('mute')}
              style={styles.bulkActionBtn}
            >
              <VolumeX size={18} color={colors.text} />
              <Text style={[styles.bulkActionText, { color: colors.text }]}>
                {tr('Mute', 'म्यूट')}
              </Text>
            </Pressable>
            <Pressable
              disabled={bulkBusy}
              onPress={() => void runBulkAction('archive')}
              style={styles.bulkActionBtn}
            >
              <Archive size={18} color={colors.text} />
              <Text style={[styles.bulkActionText, { color: colors.text }]}>
                {tr('Archive', 'आर्काइव')}
              </Text>
            </Pressable>
            <Pressable
              disabled={bulkBusy}
              onPress={() => void runBulkAction('markRead')}
              style={styles.bulkActionBtn}
            >
              <Mail size={18} color={colors.text} />
              <Text style={[styles.bulkActionText, { color: colors.text }]}>
                {tr('Read', 'पढ़ा')}
              </Text>
            </Pressable>
            <Pressable
              disabled={bulkBusy}
              onPress={() =>
                setConfirmState({
                  title: tr('Delete selected chats?', 'चुनी गई चैट हटाएं?'),
                  message: tr(
                    `Delete ${selectedConvIds.size} selected chats from your list?`,
                    `अपनी सूची से ${selectedConvIds.size} चुनी गई चैट हटाएं?`
                  ),
                  confirmLabel: tr('Delete', 'हटाएं'),
                  onConfirm: () => {
                    setConfirmState(null);
                    void runBulkAction('delete');
                  },
                })
              }
              style={styles.bulkActionBtn}
            >
              <Trash2 size={18} color="#DC2626" />
              <Text style={[styles.bulkActionText, { color: '#DC2626' }]}>
                {tr('Delete', 'हटाएं')}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </SwipeTabWrapper>

      {/* ───────── Active Chat Modal (MaidanLive Sporty Style) ───────── */}
      <Modal
        visible={chatOpen}
        animationType="slide"
        onRequestClose={closeChatModal}
      >
        <SafeAreaView
          style={[
            styles.modalScreen,
            {
              backgroundColor: resolveChatWallpaperColor(
                wallpaperKey,
                isDark,
                isDark ? '#090D16' : '#FDF4EE'
              ),
            },
          ]}
          edges={['top', 'bottom']}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* Chat Header — Tap user/team name opens full info/settings */}
            <View
              style={[
                styles.chatHeader,
                { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
              ]}
            >
              <Pressable
                onPress={closeChatModal}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <ArrowLeft size={21} color={colors.text} />
              </Pressable>
              {activeConv ? (
                <Pressable
                  onPress={() => setInfoOpen(true)}
                  style={styles.chatHeaderIdentity}
                >
                  <TeamAvatar
                    name={getDisplayName(activeConv)}
                    logoUrl={getConversationAvatar(activeConv)}
                    size={38}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.chatHeaderTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {getDisplayName(activeConv)}
                    </Text>
                    <Text
                      style={[
                        styles.chatHeaderSub,
                        { color: peerTypingName ? colors.emerald : colors.muted },
                      ]}
                      numberOfLines={1}
                    >
                      {peerTypingName
                        ? `${peerTypingName} ${tr('typing...', 'टाइप कर रहे हैं...')}`
                        : activeConv.conversationType === 'group'
                          ? `${activeConv.group?.memberCount || 0} ${tr('members · tap for team info', 'सदस्य · टीम जानकारी')}`
                          : formatLastSeen(
                              activeConv.peer?.isOnline,
                              activeConv.peer?.lastSeenAt,
                              tr
                            )}
                    </Text>
                  </View>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => {
                  setInChatSearchOpen((v) => !v);
                  setInChatQuery('');
                }}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <Search size={18} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={() => setChatMenuOpen(true)}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <MoreVertical size={19} color={colors.text} />
              </Pressable>
            </View>

            {/* In-chat Search Bar */}
            {inChatSearchOpen ? (
              <View
                style={[
                  styles.inChatSearchBar,
                  { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
                ]}
              >
                <Search size={15} color={colors.muted} />
                <TextInput
                  ref={inChatSearchInputRef}
                  value={inChatQuery}
                  onChangeText={setInChatQuery}
                  placeholder={tr('Search in chat...', 'चैट में खोजें...')}
                  placeholderTextColor={colors.muted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                <Pressable onPress={() => { setInChatSearchOpen(false); setInChatQuery(''); }}>
                  <X size={17} color={colors.muted} />
                </Pressable>
              </View>
            ) : null}

            {/* Messages Thread with Sporty SVG Backdrop */}
            <View style={{ flex: 1, position: 'relative' }}>
            <ChatWallpaperBackdrop wallpaperKey={wallpaperKey} isDark={isDark} />
            <ScrollView
              ref={chatScrollRef}
              style={{ opacity: chatBottomReady || chatLoading || visibleMessages.length === 0 ? 1 : 0 }}
              contentContainerStyle={styles.chatScroll}
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={16}
              onScroll={(e) => {
                const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
                const distFromBottom =
                  contentSize.height - (contentOffset.y + layoutMeasurement.height);
                const nearBottom = distFromBottom < 120;
                isNearBottomRef.current = nearBottom;
                setScrolledUp((prev) => (prev === !nearBottom ? prev : !nearBottom));
                if (nearBottom) {
                  setUnreadWhileUp((c) => (c === 0 ? 0 : 0));
                }
              }}
              onContentSizeChange={() => {
                if (pendingInitialScrollRef.current && !chatLoading) {
                  revealChatAtBottom();
                  return;
                }
                if (
                  !inChatQuery.trim() &&
                  !skipAutoScrollRef.current &&
                  isNearBottomRef.current
                ) {
                  chatScrollRef.current?.scrollToEnd({ animated: false });
                }
              }}
            >
              {chatLoading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color={colors.brand} />
                </View>
              ) : visibleMessages.length === 0 ? (
                <Text style={[styles.mutedText, { color: colors.muted, marginTop: 28 }]}>
                  {inChatQuery
                    ? tr('No matching messages.', 'कोई मेल खाने वाला मैसेज नहीं।')
                    : tr('No messages yet. Say hello!', 'अभी कोई मैसेज नहीं। नमस्ते कहें!')}
                </Text>
              ) : (
                visibleMessages.map((msg, idx) => {
                  const prevMsg = idx > 0 ? visibleMessages[idx - 1] : null;
                  const currDateKey = new Date(msg.createdAt).toDateString();
                  const prevDateKey = prevMsg
                    ? new Date(prevMsg.createdAt).toDateString()
                    : '';
                  const showDateDivider = currDateKey !== prevDateKey;

                  if (msg.messageType === 'system') {
                    return (
                      <View
                        key={msg.id}
                        style={{ gap: 6 }}
                        onLayout={(e) => {
                          msgOffsetsRef.current[msg.id] = e.nativeEvent.layout.y;
                        }}
                      >
                        {showDateDivider ? (
                          <View style={styles.datePill}>
                            <Text style={styles.datePillText}>
                              {formatDateDivider(msg.createdAt, tr)}
                            </Text>
                          </View>
                        ) : null}
                        <View style={styles.systemMsgWrap}>
                          <Text style={styles.systemMsgText}>{msg.text}</Text>
                        </View>
                      </View>
                    );
                  }

                  const mine = msg.senderUserId === user.id;
                  const sharedRoute = getSharedRoute(msg);
                  const imgUri =
                    msg.messageType === 'image' && msg.mediaUrl
                      ? resolveApiMediaUrl(msg.mediaUrl) || msg.mediaUrl
                      : null;
                  const isDarkSurface = isDark || wallpaperKey === 'midnight';
                  // Match MaidanLive webapp bubbles: navy outgoing (#111C2D), crisp white/dark surface incoming
                  const bubbleBg = mine
                    ? isDarkSurface
                      ? colors.brand
                      : '#111C2D'
                    : isDarkSurface
                      ? '#151E2E'
                      : '#FFFFFF';
                  const textColor = mine
                    ? '#FFFFFF'
                    : isDarkSurface
                      ? '#F1F5F9'
                      : '#0B162B';
                  const timeColor = mine
                    ? 'rgba(255,255,255,0.72)'
                    : isDarkSurface
                      ? 'rgba(226,232,240,0.62)'
                      : '#64748B';

                  const isHighlighted = highlightedMsgId === msg.id;

                  return (
                    <View
                      key={msg.id}
                      style={{ gap: 6, width: '100%', position: 'relative' }}
                      onLayout={(e) => {
                        msgOffsetsRef.current[msg.id] = e.nativeEvent.layout.y;
                      }}
                    >
                      {showDateDivider ? (
                        <View style={styles.datePill}>
                          <Text style={styles.datePillText}>
                            {formatDateDivider(msg.createdAt, tr)}
                          </Text>
                        </View>
                      ) : null}
                      <SwipeToReplyBubble
                        onReply={() => triggerReply(msg)}
                        iconColor={colors.brand}
                      >
                        <View
                          style={[
                            styles.msgWrap,
                            mine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' },
                          ]}
                        >
                        {isHighlighted ? (
                          <Animated.View
                            pointerEvents="none"
                            style={[
                              StyleSheet.absoluteFill,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(255,107,0,0.28)'
                                  : 'rgba(255,107,0,0.18)',
                                opacity: highlightAnim,
                              },
                            ]}
                          />
                        ) : null}
                        <Pressable
                          onLongPress={() => {
                            triggerMediumHaptic();
                            setSelectedMsg(msg);
                          }}
                          onPress={() => handleMessagePress(msg)}
                          style={[
                            styles.bubble,
                            { backgroundColor: bubbleBg },
                            mine ? styles.bubbleMineRadius : styles.bubbleOtherRadius,
                          ]}
                        >
                          {!mine && activeConv?.conversationType === 'group' ? (
                            <Text style={[styles.bubbleSender, { color: colors.brand }]}>
                              {msg.sender?.name || tr('Member', 'सदस्य')}
                            </Text>
                          ) : null}

                          {msg.replyTo ? (
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                scrollToReferencedMessage(msg.replyTo?.id);
                              }}
                              style={({ pressed }) => [
                                styles.replyQuote,
                                {
                                  borderLeftColor: colors.brand,
                                  backgroundColor: isDark
                                    ? 'rgba(0,0,0,0.26)'
                                    : mine
                                      ? 'rgba(255,255,255,0.14)'
                                      : 'rgba(15,23,42,0.06)',
                                  opacity: pressed ? 0.72 : 1,
                                },
                              ]}
                            >
                              <Text
                                style={[styles.replyQuoteName, { color: colors.brand }]}
                                numberOfLines={1}
                              >
                                {msg.replyTo.senderName}
                              </Text>
                              <Text
                                style={[styles.replyQuoteText, { color: textColor }]}
                                numberOfLines={1}
                              >
                                {msg.replyTo.text || msg.replyTo.messageType}
                              </Text>
                            </Pressable>
                          ) : null}

                          {/* WhatsApp-style Image bubble (single tap fullscreen) */}
                          {imgUri ? (
                            <ChatInlineImage uri={imgUri} style={styles.msgImage} />
                          ) : null}

                          {/* Video card */}
                          {msg.messageType === 'video' ? (
                            <View style={styles.fileCard}>
                              <View style={[styles.fileIconBox, { backgroundColor: colors.brand }]}>
                                <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.fileCardTitle, { color: textColor }]}>
                                  {tr('Video clip', 'वीडियो क्लिप')}
                                </Text>
                                <Text style={[styles.fileCardSub, { color: timeColor }]}>
                                  {tr('Tap to open full screen', 'फुल स्क्रीन में खोलें')}
                                </Text>
                              </View>
                            </View>
                          ) : null}

                          {/* Voice Note */}
                          {msg.messageType === 'audio' ? (
                            <VoiceMessageBubble
                              uri={resolveApiMediaUrl(msg.mediaUrl) || msg.mediaUrl}
                              durationSeconds={msg.durationSeconds}
                              textColor={textColor}
                              timeColor={timeColor}
                              accentColor={mine ? '#10B981' : colors.brand}
                            />
                          ) : null}

                          {/* Team Alarm Card with View Request button */}
                          {msg.messageType === 'team_alarm' ? (
                            <View
                              style={[
                                styles.sharedCard,
                                {
                                  flexDirection: 'column',
                                  alignItems: 'stretch',
                                  gap: 8,
                                  minWidth: 215,
                                  backgroundColor: isDark
                                    ? 'rgba(0,0,0,0.28)'
                                    : mine
                                      ? 'rgba(255,255,255,0.14)'
                                      : `${colors.brand}12`,
                                  borderWidth: 1,
                                  borderColor: mine
                                    ? 'rgba(255,255,255,0.25)'
                                    : `${colors.brand}45`,
                                },
                              ]}
                            >
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <View
                                  style={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: 10,
                                    backgroundColor: mine ? 'rgba(255,255,255,0.18)' : `${colors.brand}22`,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  <AlarmClock size={18} color={mine ? '#FFFFFF' : colors.brand} />
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.sharedHint,
                                      {
                                        color: mine ? 'rgba(255,255,255,0.78)' : colors.brand,
                                        fontWeight: '800',
                                        fontSize: 10.5,
                                      },
                                    ]}
                                  >
                                    {tr('TEAM ALARM', 'टीम अलार्म')}
                                  </Text>
                                  <Text
                                    style={[styles.sharedLabel, { color: textColor, fontSize: 14 }]}
                                    numberOfLines={2}
                                  >
                                    {String((msg.sharedPayload || {}).title || msg.text || tr('Team Alarm', 'टीम अलार्म'))}
                                  </Text>
                                </View>
                              </View>
                              {(msg.sharedPayload || {}).reminderAt ? (
                                <Text
                                  style={[styles.sharedHint, { color: timeColor, fontSize: 11.5 }]}
                                  numberOfLines={1}
                                >
                                  {new Date(String((msg.sharedPayload || {}).reminderAt)).toLocaleString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                  })}
                                </Text>
                              ) : null}
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation();
                                  const nid = String((msg.sharedPayload || {}).noteId || '');
                                  if (nid) setTeamAlarmNoteId(nid);
                                }}
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 6,
                                  paddingVertical: 8,
                                  paddingHorizontal: 12,
                                  borderRadius: 10,
                                  backgroundColor: mine ? '#FFFFFF' : colors.brand,
                                }}
                              >
                                <Users size={14} color={mine ? '#111C2D' : '#FFFFFF'} />
                                <Text
                                  style={{
                                    color: mine ? '#111C2D' : '#FFFFFF',
                                    fontSize: 12.5,
                                    fontWeight: '800',
                                  }}
                                >
                                  {tr('View Request', 'रिक्वेस्ट देखें')}
                                </Text>
                              </Pressable>
                            </View>
                          ) : msg.messageType === 'huddle_mention' ||
                          msg.messageType === 'post_mention' ? (
                            <MentionDmCard
                              msg={msg}
                              isMine={mine}
                              loadingReshareId={loadingReshareId}
                              onViewStory={(hid) =>
                                router.push(`/updates?huddle=${encodeURIComponent(hid)}` as never)
                              }
                              onAddToStory={(hid) => void handleAddStoryFromDm(hid)}
                              onViewPost={(pid) =>
                                router.push(`/updates/${encodeURIComponent(pid)}` as never)
                              }
                            />
                          ) : sharedRoute ? (
                            <View
                              style={[
                                styles.sharedCard,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(0,0,0,0.22)'
                                    : 'rgba(15,23,42,0.06)',
                                },
                              ]}
                            >
                              <FileText size={16} color={colors.brand} />
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[styles.sharedLabel, { color: textColor }]}
                                  numberOfLines={1}
                                >
                                  {getSharedLabel(msg)}
                                </Text>
                                <Text style={[styles.sharedHint, { color: timeColor }]}>
                                  {tr('Tap to open', 'खोलने के लिए टैप करें')}
                                </Text>
                              </View>
                            </View>
                          ) : null}

                          {msg.text &&
                          msg.messageType !== 'huddle_mention' &&
                          msg.messageType !== 'post_mention' &&
                          msg.messageType !== 'team_alarm' ? (
                            <Text style={[styles.msgText, { color: textColor }]}>
                              {msg.text}
                            </Text>
                          ) : null}

                          <View style={styles.msgMetaRow}>
                            <Text style={[styles.msgTime, { color: timeColor }]}>
                              {formatClockTime(msg.createdAt)}
                            </Text>
                            {mine ? (
                              msg.seenAt ? (
                                <CheckCheck size={14} color={BLUE_TICK} />
                              ) : msg.id.startsWith('temp-') ? (
                                <Check size={12} color={timeColor} />
                              ) : (
                                <CheckCheck size={13} color={timeColor} />
                              )
                            ) : null}
                          </View>

                          {/* Floating Heart Burst on double-tap */}
                          {heartFlashId === msg.id ? (
                            <Animated.View
                              pointerEvents="none"
                              style={[
                                styles.heartBurst,
                                {
                                  opacity: heartAnim,
                                  transform: [
                                    {
                                      scale: heartAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.4, 1.3],
                                      }),
                                    },
                                  ],
                                },
                              ]}
                            >
                              <Heart size={36} color="#EF4444" fill="#EF4444" />
                            </Animated.View>
                          ) : null}
                        </Pressable>

                        {msg.reactions && msg.reactions.length > 0 ? (
                          <View
                            style={[
                              styles.reactionPill,
                              {
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            {msg.reactions.map((r, i) => (
                              <Text key={`${r.userId}-${i}`} style={{ fontSize: 12 }}>
                                {r.emoji}
                              </Text>
                            ))}
                          </View>
                        ) : null}
                        </View>
                      </SwipeToReplyBubble>
                    </View>
                  );
                })
              )}
            </ScrollView>
            </View>

            {/* Reply preview */}
            {replyTarget ? (
              <View
                style={[
                  styles.replyBar,
                  { backgroundColor: colors.surface, borderTopColor: colors.border },
                ]}
              >
                <CornerUpLeft size={15} color={colors.brand} />
                <Pressable
                  onPress={() => scrollToReferencedMessage(replyTarget.id)}
                  style={{ flex: 1 }}
                >
                  <Text style={[styles.replyBarLabel, { color: colors.brand }]}>
                    {tr('Replying to', 'जवाब:')} {replyTarget.sender?.name || 'Member'}
                  </Text>
                  <Text
                    style={[styles.replyBarText, { color: colors.muted }]}
                    numberOfLines={1}
                  >
                    {replyTarget.text || replyTarget.messageType}
                  </Text>
                </Pressable>
                <Pressable onPress={() => setReplyTarget(null)} hitSlop={8}>
                  <X size={17} color={colors.muted} />
                </Pressable>
              </View>
            ) : null}

            {/* Composer */}
            {scrolledUp && !inChatSearchOpen ? (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  scrollToLatest(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={tr('Jump to latest messages', 'नवीनतम मैसेज पर जाएं')}
                style={[
                  styles.jumpBottomFab,
                  {
                    backgroundColor: isDark ? '#1A2436' : '#FFFFFF',
                    borderColor: colors.border,
                  },
                ]}
              >
                <ArrowDown size={18} color={colors.text} />
                {unreadWhileUp > 0 ? (
                  <View style={[styles.jumpUnreadBadge, { backgroundColor: colors.brand }]}>
                    <Text style={styles.jumpUnreadText}>
                      {unreadWhileUp > 99 ? '99+' : unreadWhileUp}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            ) : null}
            <View
              style={[
                styles.composer,
                { backgroundColor: colors.headerBg, borderTopColor: colors.border },
              ]}
            >
              {isRecording ? (
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Pressable
                    onPress={() => void cancelVoiceRecording()}
                    style={[
                      styles.attachBtn,
                      { backgroundColor: 'rgba(220,38,38,0.12)', borderColor: 'rgba(220,38,38,0.35)' },
                    ]}
                    hitSlop={6}
                  >
                    <Trash2 size={18} color="#DC2626" />
                  </Pressable>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: '#DC2626',
                      }}
                    />
                    <Text
                      style={{
                        color: colors.text,
                        fontSize: 14,
                        fontWeight: '700',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {tr('Recording', 'रिकॉर्डिंग')} {Math.floor(recordSecs / 60)}:
                      {String(recordSecs % 60).padStart(2, '0')}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void stopAndSendVoiceRecording()}
                    style={[styles.sendBtn, { backgroundColor: '#10B981' }]}
                  >
                    <Square size={14} color="#FFFFFF" fill="#FFFFFF" />
                  </Pressable>
                </View>
              ) : (
                <>
                  <Pressable
                    onPress={() => setAttachMenuOpen(true)}
                    style={[
                      styles.attachBtn,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                    hitSlop={6}
                  >
                    <ImageIcon size={19} color={colors.icon} />
                  </Pressable>
                  <TextInput
                    ref={composerInputRef}
                    value={draft}
                    onChangeText={handleDraftChange}
                    placeholder={tr('Message', 'मैसेज लिखें')}
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.composerInput,
                      {
                        backgroundColor: colors.inputBg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                    multiline
                    maxLength={1500}
                  />
                  {draft.trim() ? (
                    <Pressable
                      disabled={sending}
                      onPress={() => {
                        triggerLightHaptic();
                        void handleSendText();
                      }}
                      style={[styles.sendBtn, { backgroundColor: colors.brand }]}
                    >
                      <Send size={17} color="#FFFFFF" />
                    </Pressable>
                  ) : (
                    <Pressable
                      disabled={voiceSending}
                      onPress={() => void startVoiceRecording()}
                      style={[
                        styles.sendBtn,
                        { backgroundColor: voiceSending ? colors.muted : colors.emerald },
                      ]}
                    >
                      {voiceSending ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Mic size={18} color="#FFFFFF" />
                      )}
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* WhatsApp-Style Media Preview Composer */}
      <MediaComposerModal
        media={stagedMedia}
        recipientName={activeConv ? getConversationTitle(activeConv) : ''}
        caption={mediaCaption}
        sending={chatUploading}
        onChangeCaption={setMediaCaption}
        onCancel={() => setStagedMedia(null)}
        onSend={() => void handleConfirmSendStagedMedia()}
      />

      {/* Full Screen Shared Media / File Viewer */}
      <FullscreenMediaViewer
        visible={Boolean(fullscreenMedia)}
        url={fullscreenMedia?.url || null}
        type={fullscreenMedia?.type || 'image'}
        caption={fullscreenMedia?.caption}
        senderName={fullscreenMedia?.senderName}
        onClose={() => setFullscreenMedia(null)}
      />

      {/* User / Team Info & Settings Modal */}
      <ChatInfoModal
        visible={infoOpen}
        conversation={activeConv}
        currentUserId={user.id}
        onClose={() => setInfoOpen(false)}
        onUpdated={(updated) => {
          setActiveConv(updated);
          setConversations((prev) =>
            prev.map((c) => (c.id === updated.id ? updated : c))
          );
        }}
        onTogglePref={(f) => void handleTogglePref(f)}
        onClearChat={() => void handleClearChat()}
        onDeleteChat={() => void handleDeleteChat()}
        onLeaveTeam={() => void handleLeaveTeam()}
        onOpenUserProfile={(uid) => {
          setChatOpen(false);
          router.push(`/users/${encodeURIComponent(uid)}` as never);
        }}
      />

      {/* Attach Media Sheet (click outside closes!) */}
      <Modal
        visible={attachMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAttachMenuOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setAttachMenuOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.dialogCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.dialogHeader}>
              <Text style={[styles.dialogTitle, { color: colors.text }]}>
                {tr('Share Photo or Video', 'फ़ोटो या वीडियो भेजें')}
              </Text>
              <Pressable onPress={() => setAttachMenuOpen(false)} hitSlop={8}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => void handlePickForPreview('library')}
                style={[
                  styles.attachPickBtn,
                  { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
                ]}
              >
                <ImagePlus size={19} color={colors.brand} />
                <Text style={{ color: colors.brand, fontWeight: '800', fontSize: 13 }}>
                  {tr('Gallery', 'गैलरी')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handlePickForPreview('camera')}
                style={[
                  styles.attachPickBtn,
                  { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
                ]}
              >
                <Camera size={19} color={colors.brand} />
                <Text style={{ color: colors.brand, fontWeight: '800', fontSize: 13 }}>
                  {tr('Camera', 'कैमरा')}
                </Text>
              </Pressable>
            </View>
            <Text style={[styles.helperText, { color: colors.muted }]}>
              {tr('Or paste a media link:', 'या मीडिया लिंक पेस्ट करें:')}
            </Text>
            <TextInput
              value={imageUrlInput}
              onChangeText={setImageUrlInput}
              placeholder="https://..."
              placeholderTextColor={colors.muted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              autoCapitalize="none"
            />
            <Pressable
              disabled={sending}
              onPress={() => void handleSendImageUrl()}
              style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
            >
              <Text style={styles.primaryBtnText}>{tr('Send Link', 'लिंक भेजें')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Message Actions Modal */}
      <Modal
        visible={Boolean(selectedMsg)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMsg(null)}
      >
        <Pressable style={styles.overlay} onPress={() => setSelectedMsg(null)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.dialogCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.emojiBar, { borderBottomColor: colors.border }]}>
              {REACTION_EMOJIS.map((em) => (
                <Pressable
                  key={em}
                  onPress={() => selectedMsg && void handleReact(selectedMsg, em)}
                  style={styles.emojiBtn}
                >
                  <Text style={{ fontSize: 22 }}>{em}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => {
                if (selectedMsg) triggerReply(selectedMsg);
                setSelectedMsg(null);
              }}
              style={styles.menuRowBtn}
            >
              <CornerUpLeft size={16} color={colors.text} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {tr('Reply', 'जवाब दें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => selectedMsg && void handlePinMessage(selectedMsg)}
              style={styles.menuRowBtn}
            >
              <Pin size={16} color={colors.brand} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {tr('Pin Message', 'मैसेज पिन करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (selectedMsg) setForwardMsg(selectedMsg);
                setSelectedMsg(null);
              }}
              style={styles.menuRowBtn}
            >
              <Forward size={16} color={colors.brand} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {tr('Forward Message', 'फ़ॉरवर्ड करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (selectedMsg) setMsgInfoTarget(selectedMsg);
                setSelectedMsg(null);
              }}
              style={styles.menuRowBtn}
            >
              <Info size={16} color={colors.emerald} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {tr('Message Info', 'मैसेज जानकारी')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                selectedMsg && void handleDeleteMessage(selectedMsg, 'me')
              }
              style={styles.menuRowBtn}
            >
              <Trash2 size={16} color={colors.muted} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {tr('Delete for Me', 'मेरे लिए हटाएं')}
              </Text>
            </Pressable>
            {selectedMsg?.senderUserId === user.id ? (
              <Pressable
                onPress={() =>
                  selectedMsg && void handleDeleteMessage(selectedMsg, 'everyone')
                }
                style={styles.menuRowBtn}
              >
                <Trash2 size={16} color="#DC2626" />
                <Text style={[styles.menuRowBtnText, { color: '#DC2626' }]}>
                  {tr('Delete for Everyone', 'सभी के लिए हटाएं')}
                </Text>
              </Pressable>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Chat Options Menu */}
      <Modal
        visible={chatMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setChatMenuOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setChatMenuOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.dialogCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.dialogTitle, { color: colors.text }]}>
              {activeConv?.conversationType === 'group'
                ? tr('Team Options', 'टीम विकल्प')
                : tr('Chat Options', 'चैट विकल्प')}
            </Text>
            <Pressable
              onPress={() => {
                setChatMenuOpen(false);
                setInfoOpen(true);
              }}
              style={styles.menuRowBtn}
            >
              <Users size={16} color={colors.brand} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {activeConv?.conversationType === 'group'
                  ? tr('Team Info & Settings', 'टीम जानकारी और सेटिंग्स')
                  : tr('Contact Info', 'संपर्क जानकारी')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setChatMenuOpen(false);
                setWallpaperOpen(true);
              }}
              style={styles.menuRowBtn}
            >
              <Palette size={16} color={colors.brand} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {tr('Chat Wallpaper', 'चैट वॉलपेपर')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleTogglePref('isPinned')}
              style={styles.menuRowBtn}
            >
              <Pin size={16} color={colors.brand} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {activeConv?.isPinned
                  ? tr('Unpin Chat', 'अनपिन करें')
                  : tr('Pin Chat', 'चैट पिन करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleTogglePref('isMuted')}
              style={styles.menuRowBtn}
            >
              {activeConv?.isMuted ? (
                <Volume2 size={16} color={colors.emerald} />
              ) : (
                <VolumeX size={16} color={colors.muted} />
              )}
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {activeConv?.isMuted
                  ? tr('Unmute Notifications', 'अनम्यूट करें')
                  : tr('Mute Chat', 'म्यूट करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setChatMenuOpen(false);
                if (!activeConv) return;
                if (getShortcutForConversation(activeConv.id)) {
                  void removeShortcut(activeConv.id).then(() => {
                    showToast(tr('Shortcut removed.', 'शॉर्टकट हटा दिया गया।'), 'ok', 2200);
                  });
                } else {
                  setShortcutTargetConv(activeConv);
                }
              }}
              style={styles.menuRowBtn}
            >
              <Zap size={16} color={activeConv && getShortcutForConversation(activeConv.id) ? '#DC2626' : colors.brand} />
              <Text
                style={[
                  styles.menuRowBtnText,
                  { color: activeConv && getShortcutForConversation(activeConv.id) ? '#DC2626' : colors.text },
                ]}
              >
                {activeConv && getShortcutForConversation(activeConv.id)
                  ? tr('Remove shortcut', 'शॉर्टकट हटाएं')
                  : tr('Add chat Shortcut', 'चैट शॉर्टकट जोड़ें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setChatMenuOpen(false);
                if (activeConv) setNicknameTargetConv(activeConv);
              }}
              style={styles.menuRowBtn}
            >
              <Tag size={16} color={colors.brand} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {tr('Nickname', 'निकनेम')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setChatMenuOpen(false);
                if (activeConv) void handleToggleLockConv(activeConv);
              }}
              style={styles.menuRowBtn}
            >
              <Lock size={16} color={colors.brand} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {activeConv && isChatLocked(activeConv.id)
                  ? tr('Unlock Chat', 'चैट अनलॉक करें')
                  : tr('Lock Chat', 'चैट लॉक करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleTogglePref('isArchived')}
              style={styles.menuRowBtn}
            >
              <Archive size={16} color={colors.muted} />
              <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                {activeConv?.isArchived
                  ? tr('Unarchive Chat', 'अनआर्काइव करें')
                  : tr('Archive Chat', 'आर्काइव करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setChatMenuOpen(false);
                if (activeConv) {
                  setConfirmState({
                    title: tr('Clear chat?', 'चैट साफ़ करें?'),
                    message: tr(
                      'All messages in this chat will be cleared from your view.',
                      'इस चैट के सभी मैसेज आपकी स्क्रीन से हट जाएंगे।'
                    ),
                    confirmLabel: tr('Clear', 'साफ़ करें'),
                    onConfirm: () => {
                      setConfirmState(null);
                      void handleClearConvById(activeConv);
                    },
                  });
                }
              }}
              style={styles.menuRowBtn}
            >
              <Eraser size={16} color="#DC2626" />
              <Text style={[styles.menuRowBtnText, { color: '#DC2626' }]}>
                {tr('Clear Chat', 'चैट साफ़ करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setChatMenuOpen(false);
                if (activeConv) {
                  setConfirmState({
                    title: tr('Delete chat?', 'चैट डिलीट करें?'),
                    message: tr(
                      `Delete conversation with ${getDisplayName(activeConv)}?`,
                      `${getDisplayName(activeConv)} की चैट हमेशा के लिए डिलीट करें?`
                    ),
                    confirmLabel: tr('Delete', 'डिलीट करें'),
                    onConfirm: () => {
                      setConfirmState(null);
                      void handleDeleteConvById(activeConv);
                    },
                  });
                }
              }}
              style={styles.menuRowBtn}
            >
              <Trash2 size={16} color="#DC2626" />
              <Text style={[styles.menuRowBtnText, { color: '#DC2626' }]}>
                {tr('Delete Chat', 'चैट डिलीट करें')}
              </Text>
            </Pressable>
            {activeConv?.conversationType === 'group' ? (
              <Pressable
                onPress={() => void handleLeaveTeam()}
                style={styles.menuRowBtn}
              >
                <LogOut size={16} color="#DC2626" />
                <Text style={[styles.menuRowBtnText, { color: '#DC2626' }]}>
                  {tr('Leave Team', 'टीम छोड़ें')}
                </Text>
              </Pressable>
            ) : activeConv?.peer?.id ? (
              <>
                <Pressable
                  onPress={() => void handleReportPeer()}
                  style={styles.menuRowBtn}
                >
                  <Flag size={16} color={colors.amber} />
                  <Text style={[styles.menuRowBtnText, { color: colors.text }]}>
                    {tr('Report User', 'यूज़र रिपोर्ट करें')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleBlockPeer()}
                  style={styles.menuRowBtn}
                >
                  <Ban size={16} color={isPeerBlocked(activeConv.peer?.id) ? colors.emerald : '#DC2626'} />
                  <Text style={[styles.menuRowBtnText, { color: isPeerBlocked(activeConv.peer?.id) ? colors.emerald : '#DC2626' }]}>
                    {isPeerBlocked(activeConv.peer?.id)
                      ? tr('Unblock User', 'यूज़र अनब्लॉक करें')
                      : tr('Block User', 'यूज़र ब्लॉक करें')}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* New Direct Message Modal (click outside closes!) */}
      <Modal
        visible={newDmOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setNewDmOpen(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setNewDmOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.dmSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.dmHandleWrap}>
              <View
                style={[
                  styles.dmHandle,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : '#CBD5E1' },
                ]}
              />
            </View>

            {/* Header */}
            <View style={[styles.dmHeader, { borderBottomColor: colors.border }]}>
              <View style={[styles.dmHeaderIcon, { backgroundColor: `${colors.brand}18` }]}>
                <MessageCircle size={19} color={colors.brand} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.dialogTitle, { color: colors.text }]}>
                  {tr('New Message', 'नया मैसेज')}
                </Text>
                <Text style={[styles.dmHeaderSub, { color: colors.muted }]} numberOfLines={1}>
                  {tr('Find players, teammates or fans to chat', 'चैट करने के लिए खिलाड़ी या साथी खोजें')}
                </Text>
              </View>
              <Pressable
                onPress={() => setNewDmOpen(false)}
                hitSlop={8}
                style={[
                  styles.dmCloseBtn,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
                accessibilityLabel={tr('Close', 'बंद करें')}
              >
                <X size={18} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              {/* Embedded pill search bar */}
              <View
                style={[
                  styles.dmSearchBar,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
              >
                <Search size={17} color={colors.muted} />
                <TextInput
                  value={userSearch}
                  onChangeText={setUserSearch}
                  placeholder={tr(
                    'Search by name or @username...',
                    'नाम या @यूज़रनेम से खोजें...'
                  )}
                  placeholderTextColor={colors.muted}
                  style={[styles.dmSearchInput, { color: colors.text }]}
                  onSubmitEditing={() => void handleSearchUsers()}
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {userSearching ? (
                  <ActivityIndicator size="small" color={colors.brand} />
                ) : userSearch.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      setUserSearch('');
                      setUserResults([]);
                      setDmSearchedQuery('');
                    }}
                    hitSlop={8}
                  >
                    <X size={16} color={colors.muted} />
                  </Pressable>
                ) : null}
              </View>

              {/* Results / Hint / Empty States */}
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ gap: 10, paddingBottom: 24, flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
              >
                {userSearching && userResults.length === 0 ? (
                  <View style={styles.dmStateBox}>
                    <ActivityIndicator size="small" color={colors.brand} />
                    <Text style={[styles.dmStateSub, { color: colors.muted }]}>
                      {tr('Searching players...', 'खिलाड़ी खोजे जा रहे हैं...')}
                    </Text>
                  </View>
                ) : userResults.length > 0 ? (
                  userResults.map((u) => {
                    const meta = [
                      u.username ? `@${u.username}` : '',
                      u.favoriteSport || '',
                      u.city || '',
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    return (
                      <Pressable
                        key={u.id}
                        onPress={() => void handleStartDirectChat(u)}
                        style={({ pressed }) => [
                          styles.dmUserCard,
                          {
                            backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : colors.bg,
                            borderColor: colors.border,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={46} />
                        <View style={styles.dmUserMeta}>
                          <Text style={[styles.convName, { color: colors.text }]} numberOfLines={1}>
                            {u.name}
                          </Text>
                          {meta ? (
                            <Text
                              style={[styles.convPreview, { color: colors.muted }]}
                              numberOfLines={1}
                            >
                              {meta}
                            </Text>
                          ) : null}
                        </View>
                        <View
                          style={[
                            styles.dmMsgPill,
                            { backgroundColor: `${colors.brand}16`, borderColor: `${colors.brand}40` },
                          ]}
                        >
                          <Text style={[styles.dmMsgPillText, { color: colors.brand }]}>
                            {tr('Chat', 'चैट')}
                          </Text>
                          <ChevronRight size={13} color={colors.brand} />
                        </View>
                      </Pressable>
                    );
                  })
                ) : dmSearchedQuery ? (
                  <View style={styles.dmStateBox}>
                    <View
                      style={[
                        styles.dmStateIconCircle,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <Users size={22} color={colors.muted} />
                    </View>
                    <Text style={[styles.dmStateTitle, { color: colors.text }]}>
                      {tr('No users found', 'कोई यूज़र नहीं मिला')}
                    </Text>
                    <Text style={[styles.dmStateSub, { color: colors.muted }]}>
                      {tr(
                        `Try a different name or @username for "${dmSearchedQuery}"`,
                        `"${dmSearchedQuery}" के लिए कोई दूसरा नाम या @यूज़रनेम आज़माएं`
                      )}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.dmStateBox}>
                    <View
                      style={[
                        styles.dmStateIconCircle,
                        { backgroundColor: `${colors.brand}14`, borderColor: `${colors.brand}30` },
                      ]}
                    >
                      <Search size={22} color={colors.brand} />
                    </View>
                    <Text style={[styles.dmStateTitle, { color: colors.text }]}>
                      {tr('Start a conversation', 'बातचीत शुरू करें')}
                    </Text>
                    <Text style={[styles.dmStateSub, { color: colors.muted }]}>
                      {tr(
                        'Type at least 2 letters of a player’s name or @username to find them instantly.',
                        'किसी खिलाड़ी का नाम या @यूज़रनेम के कम से कम 2 अक्षर लिखें।'
                      )}
                    </Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <HuddleStudioModal
        open={Boolean(reshareSource)}
        reshareSource={reshareSource}
        onClose={() => setReshareSource(null)}
        onCreated={() => {
          setReshareSource(null);
          showToast(tr('Shared to your story!', 'आपकी स्टोरी पर शेयर हो गया!'), 'ok');
        }}
      />

      {/* Create Team Chat Sheet (80% height, slide down + tap outside + back button!) */}
      <CreateTeamChatSheet
        visible={newTeamOpen}
        currentUserId={user.id}
        onClose={() => setNewTeamOpen(false)}
        onCreated={(conv) => {
          void openConversation(conv.id);
          void loadConversations(true);
        }}
      />

      {/* Chat Wallpaper Preset Picker */}
      <ChatWallpaperModal
        visible={wallpaperOpen}
        selectedKey={wallpaperKey}
        onSelect={(key) => setWallpaperKey(key)}
        onClose={() => setWallpaperOpen(false)}
      />

      {/* Message Info Modal */}
      <Modal
        visible={Boolean(msgInfoTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setMsgInfoTarget(null)}
      >
        <Pressable style={styles.overlay} onPress={() => setMsgInfoTarget(null)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.dialogCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.dialogHeader}>
              <Text style={[styles.dialogTitle, { color: colors.text }]}>
                {tr('Message Info', 'मैसेज जानकारी')}
              </Text>
              <Pressable onPress={() => setMsgInfoTarget(null)} hitSlop={8}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            {msgInfoTarget ? (
              <View style={{ gap: 10 }}>
                <View style={{ padding: 10, borderRadius: 10, backgroundColor: colors.surfaceMuted }}>
                  <Text style={{ color: colors.text, fontSize: 13 }} numberOfLines={3}>
                    {msgInfoTarget.text || getSharedLabel(msgInfoTarget)}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.muted, fontSize: 12.5 }}>{tr('Sent', 'भेजा गया')}</Text>
                  <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>
                    {formatClockTime(msgInfoTarget.createdAt) || '—'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.muted, fontSize: 12.5 }}>{tr('Delivered', 'पहुँचाया गया')}</Text>
                  <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>
                    {msgInfoTarget.deliveredAt ? formatClockTime(msgInfoTarget.deliveredAt) : tr('Pending', 'लंबित')}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.muted, fontSize: 12.5 }}>{tr('Seen', 'देखा गया')}</Text>
                  <Text style={{ color: BLUE_TICK, fontSize: 12.5, fontWeight: '700' }}>
                    {msgInfoTarget.seenAt ? formatClockTime(msgInfoTarget.seenAt) : tr('Not yet', 'अभी नहीं')}
                  </Text>
                </View>
                {(msgInfoTarget.reactions || []).length > 0 ? (
                  <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 8, gap: 6 }}>
                    <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>
                      {tr('Reactions', 'प्रतिक्रियाएं')} ({msgInfoTarget.reactions!.length})
                    </Text>
                    {msgInfoTarget.reactions!.map((r, idx) => (
                      <View key={`${r.userId}-${idx}`} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ color: colors.text, fontSize: 12.5 }}>
                          {r.user?.name || 'Member'}
                        </Text>
                        <Text style={{ fontSize: 16 }}>{r.emoji}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      <MuteDurationModal
        visible={muteModalOpen}
        onClose={() => {
          setMuteModalOpen(false);
          setMuteTargetConv(null);
        }}
        onSelect={(dur) => {
          void handleTogglePref('isMuted', dur);
        }}
      />

      <ForwardMessageModal
        visible={Boolean(forwardMsg)}
        message={forwardMsg}
        conversations={conversations}
        excludeConversationId={activeConv?.id}
        onClose={() => setForwardMsg(null)}
        onForwarded={() => {
          void loadConversations(true);
        }}
      />

      {/* Instagram-style Chat List Long-Press Sheet */}
      <ChatLongPressSheet
        visible={Boolean(longPressConv)}
        conversation={longPressConv}
        displayName={longPressConv ? getDisplayName(longPressConv) : ''}
        nickname={longPressConv ? getNickname(longPressConv.id) : ''}
        isLocked={longPressConv ? isChatLocked(longPressConv.id) : false}
        isBlocked={longPressConv ? isPeerBlocked(longPressConv.peer?.id) : false}
        shortcut={longPressConv ? getShortcutForConversation(longPressConv.id) : undefined}
        onClose={() => setLongPressConv(null)}
        onAddShortcut={() => {
          if (longPressConv) setShortcutTargetConv(longPressConv);
        }}
        onRemoveShortcut={() => {
          if (!longPressConv) return;
          const targetId = longPressConv.id;
          void removeShortcut(targetId).then(() => {
            showToast(tr('Shortcut removed.', 'शॉर्टकट हटा दिया गया।'), 'ok', 2200);
          });
        }}
        onToggleMarkUnread={() => {
          if (longPressConv) void handleToggleConvPref(longPressConv, 'isMarkedUnread');
        }}
        onSelectAll={enterSelectAll}
        onToggleLock={() => {
          if (longPressConv) void handleToggleLockConv(longPressConv);
        }}
        onClearChat={() => {
          if (!longPressConv) return;
          const target = longPressConv;
          setConfirmState({
            title: tr('Clear chat?', 'चैट साफ़ करें?'),
            message: tr(
              `Clear all messages with ${getDisplayName(target)}?`,
              `${getDisplayName(target)} के साथ सभी मैसेज साफ़ करें?`
            ),
            confirmLabel: tr('Clear', 'साफ़ करें'),
            onConfirm: () => {
              setConfirmState(null);
              void handleClearConvById(target);
            },
          });
        }}
        onDeleteChat={() => {
          if (!longPressConv) return;
          const target = longPressConv;
          setConfirmState({
            title: tr('Delete chat?', 'चैट डिलीट करें?'),
            message: tr(
              `Delete conversation with ${getDisplayName(target)}?`,
              `${getDisplayName(target)} की चैट हमेशा के लिए डिलीट करें?`
            ),
            confirmLabel: tr('Delete', 'डिलीट करें'),
            onConfirm: () => {
              setConfirmState(null);
              void handleDeleteConvById(target);
            },
          });
        }}
        onToggleBlock={() => {
          if (!longPressConv?.peer?.id) return;
          const target = longPressConv;
          const currentlyBlocked = isPeerBlocked(target.peer?.id);
          setConfirmState({
            title: currentlyBlocked
              ? tr('Unblock user?', 'यूज़र अनब्लॉक करें?')
              : tr('Block user?', 'यूज़र ब्लॉक करें?'),
            message: currentlyBlocked
              ? tr(
                  `Allow ${getDisplayName(target)} to message you again?`,
                  `क्या ${getDisplayName(target)} आपको दोबारा मैसेज भेज सकते हैं?`
                )
              : tr(
                  `${getDisplayName(target)} will not be able to send you messages.`,
                  `${getDisplayName(target)} आपको मैसेज नहीं भेज पाएंगे।`
                ),
            confirmLabel: currentlyBlocked ? tr('Unblock', 'अनब्लॉक') : tr('Block', 'ब्लॉक'),
            onConfirm: () => {
              setConfirmState(null);
              void handleBlockPeerByConv(target);
            },
          });
        }}
        onTogglePin={() => {
          if (longPressConv) void handleToggleConvPref(longPressConv, 'isPinned');
        }}
        onToggleMute={() => {
          if (longPressConv) void handleToggleConvPref(longPressConv, 'isMuted');
        }}
        onToggleArchive={() => {
          if (longPressConv) void handleToggleConvPref(longPressConv, 'isArchived');
        }}
        onEditNickname={() => {
          if (longPressConv) setNicknameTargetConv(longPressConv);
        }}
      />

      {/* Add Shortcut Modal (In App / Home Screen / Both) */}
      <AddShortcutModal
        visible={Boolean(shortcutTargetConv)}
        conversation={shortcutTargetConv}
        displayName={shortcutTargetConv ? getDisplayName(shortcutTargetConv) : ''}
        existingShortcut={
          shortcutTargetConv ? getShortcutForConversation(shortcutTargetConv.id) : undefined
        }
        inAppShortcuts={inAppShortcuts}
        onClose={() => setShortcutTargetConv(null)}
        onSelectScope={(scope, replaceConversationId) => {
          if (!shortcutTargetConv) return;
          const target = shortcutTargetConv;
          void addOrUpdateShortcut(target, scope, replaceConversationId).then(async (res) => {
            if (!res.ok) {
              showToast(
                tr('Max 5 in-app shortcuts allowed.', 'अधिकतम 5 इन-ऐप शॉर्टकट रख सकते हैं।'),
                'info',
                2600
              );
              return;
            }
            setShortcutTargetConv(null);
            if (scope === 'home_screen' || scope === 'both') {
              const hs = await setupHomeScreenShortcut(target);
              if (!hs.shared && Platform.OS === 'web') {
                showToast(
                  tr('Home screen shortcut link ready.', 'होम स्क्रीन शॉर्टकट लिंक तैयार है।'),
                  'ok',
                  2600
                );
              }
            }
            if (scope === 'in_app' || scope === 'both') {
              showToast(
                tr(
                  'Shortcut added! Tap & hold the Chat button below.',
                  'शॉर्टकट जुड़ गया! नीचे चैट बटन को टैप & होल्ड करें।'
                ),
                'ok',
                3000
              );
            } else {
              showToast(tr('Shortcut link created.', 'शॉर्टकट लिंक बन गया।'), 'ok', 2500);
            }
          });
        }}
        onRemoveShortcut={() => {
          if (!shortcutTargetConv) return;
          const targetId = shortcutTargetConv.id;
          setShortcutTargetConv(null);
          void removeShortcut(targetId).then(() => {
            showToast(tr('Shortcut removed.', 'शॉर्टकट हटा दिया गया।'), 'ok', 2200);
          });
        }}
      />

      {/* Viewer-only Nickname Modal (Set / Edit / Remove) */}
      <ChatNicknameModal
        visible={Boolean(nicknameTargetConv)}
        originalName={nicknameTargetConv ? getConversationTitle(nicknameTargetConv) : ''}
        currentNickname={nicknameTargetConv ? getNickname(nicknameTargetConv.id) : ''}
        onClose={() => setNicknameTargetConv(null)}
        onSave={(nick) => {
          if (!nicknameTargetConv) return;
          const targetId = nicknameTargetConv.id;
          setNicknameTargetConv(null);
          void setNickname(targetId, nick).then(() => {
            showToast(
              tr('Nickname saved (visible only to you).', 'निकनेम सेव हुआ (सिर्फ आपको दिखेगा)।'),
              'ok',
              2600
            );
          });
        }}
        onRemove={() => {
          if (!nicknameTargetConv) return;
          const targetId = nicknameTargetConv.id;
          setNicknameTargetConv(null);
          void removeNickname(targetId).then(() => {
            showToast(tr('Nickname removed.', 'निकनेम हटा दिया गया।'), 'ok', 2400);
          });
        }}
      />

      {/* Reusable Confirm Modal */}
      <ChatConfirmModal
        visible={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || tr('Confirm', 'पुष्टि करें')}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => confirmState?.onConfirm()}
      />

      {/* Notes & Alarms Modal */}
      <NotesRemindersModal
        visible={notesModalOpen}
        onClose={() => {
          setNotesModalOpen(false);
          if (params.openNotes) {
            router.setParams({
              openNotes: undefined,
              notesTab: undefined,
              notesSub: undefined,
            });
          }
        }}
        onPendingCountChange={setPendingNotesCount}
        initialTab={
          params.notesTab === 'shared'
            ? 'shared'
            : params.notesTab === 'notifications'
              ? 'notifications'
              : undefined
        }
        initialNotifSubTab={
          params.notesSub === 'sending'
            ? 'sending'
            : params.notesSub === 'received'
              ? 'received'
              : undefined
        }
      />

      {/* Team Alarm Requests Status Modal (from group chat View Request button) */}
      <TeamAlarmRequestsModal
        visible={Boolean(teamAlarmNoteId)}
        noteId={teamAlarmNoteId}
        onClose={() => setTeamAlarmNoteId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    flex: 1,
  },
  guestCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  guestTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  guestDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  headerHeading: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  topControls: {
    paddingHorizontal: 14,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
  },
  iconBtnPrimary: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnNeutral: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notesHeaderBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesHeaderBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  tabBarScroll: {
    maxHeight: 46,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabCountBadge: {
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  listContent: {
    paddingBottom: 24,
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  mutedText: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  emptyCard: {
    margin: 16,
    borderWidth: 1,
    borderRadius: 18,
    padding: 26,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  convCard: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 9,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    position: 'relative',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
  },
  convTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  convName: {
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  convTime: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  convBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewInlineRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  convPreview: {
    fontSize: 13,
    flex: 1,
  },
  convBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
  },
  reqActionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  smallBtnEmerald: {
    height: 36,
    borderRadius: 10,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnNeutral: {
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  smallBtnTextWhite: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  modalScreen: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chatHeaderIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatHeaderTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  chatHeaderSub: {
    fontSize: 11.5,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inChatSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chatScroll: {
    paddingHorizontal: 0,
    paddingVertical: 12,
    gap: 8,
    flexGrow: 1,
  },
  datePill: {
    alignSelf: 'center',
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginVertical: 4,
  },
  datePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  systemMsgWrap: {
    alignSelf: 'center',
    backgroundColor: 'rgba(15,23,42,0.4)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  systemMsgText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  msgWrap: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 2,
    gap: 2,
    position: 'relative',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 7,
    gap: 4,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  bubbleMineRadius: {
    borderTopRightRadius: 3,
  },
  bubbleOtherRadius: {
    borderTopLeftRadius: 3,
  },
  bubbleSender: {
    fontSize: 11,
    fontWeight: '800',
  },
  replyQuote: {
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  replyQuoteName: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  replyQuoteText: {
    fontSize: 11.5,
    opacity: 0.85,
  },
  msgImage: {
    width: 225,
    height: 195,
    borderRadius: 10,
    backgroundColor: '#1E293B',
  },
  msgImageWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  msgImageLoader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.42)',
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 4,
    minWidth: 165,
  },
  fileIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileCardTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  fileCardSub: {
    fontSize: 10.5,
  },
  sharedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 175,
  },
  sharedLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  sharedHint: {
    fontSize: 10.5,
  },
  msgText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  msgMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    marginTop: 1,
  },
  msgTime: {
    fontSize: 10,
  },
  heartBurst: {
    position: 'absolute',
    alignSelf: 'center',
    top: '30%',
  },
  reactionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: -6,
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  replyBarLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  replyBarText: {
    fontSize: 12,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  attachBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    borderRadius: 21,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14.5,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.58)',
    justifyContent: 'center',
    padding: 20,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.58)',
    justifyContent: 'flex-end',
  },
  dmSheet: {
    height: '82%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  dmHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  dmHandle: {
    width: 40,
    height: 4,
    borderRadius: 99,
  },
  dmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dmHeaderIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dmHeaderSub: {
    fontSize: 12,
    marginTop: 1,
  },
  dmCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dmSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
  },
  dmSearchInput: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 0,
  },
  dmStateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
    gap: 10,
  },
  dmStateIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  dmStateTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  dmStateSub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  dmUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 11,
  },
  dmUserMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  dmMsgPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  dmMsgPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  dialogCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 11,
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dialogTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  attachPickBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  emojiBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  emojiBtn: {
    padding: 5,
  },
  menuRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  menuRowBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalBody: {
    padding: 16,
    gap: 12,
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  helperText: {
    fontSize: 11.5,
  },
  userResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 13,
    padding: 10,
  },
  jumpBottomFab: {
    position: 'absolute',
    right: 14,
    bottom: 112,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 12,
  },
  jumpUnreadBadge: {
    position: 'absolute',
    top: -6,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jumpUnreadText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quickReplyWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 7,
  },
  quickReplyRow: {
    paddingHorizontal: 12,
    gap: 8,
    alignItems: 'center',
  },
  quickReplyChip: {
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickReplyText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  selectAllPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  selectAllPillText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  selectCheckCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markedUnreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderTopWidth: 1,
  },
  bulkActionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  bulkActionText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

export default function MessagesScreenRoute() {
  const inPager = useIsInsidePagerSlot();
  const pager = usePrimaryPager();
  const params = useLocalSearchParams<{
    conversationId?: string | string[];
    userId?: string | string[];
  }>();
  const forwardedKeyRef = useRef('');

  useEffect(() => {
    if (inPager || !pager) return;
    const convParam = Array.isArray(params.conversationId)
      ? params.conversationId[0]
      : params.conversationId;
    const userParam = Array.isArray(params.userId) ? params.userId[0] : params.userId;
    if (!convParam && !userParam) {
      forwardedKeyRef.current = '';
      return;
    }
    const key = `${convParam || ''}|${userParam || ''}`;
    if (forwardedKeyRef.current === key) return;
    forwardedKeyRef.current = key;

    // Avoid duplicate launch if the caller already triggered openChatThread directly
    if (
      pager.chatLaunchTarget &&
      ((convParam && pager.chatLaunchTarget.conversationId === convParam) ||
        (userParam && pager.chatLaunchTarget.userId === userParam))
    ) {
      return;
    }
    pager.openChatThread({
      conversationId: convParam || undefined,
      userId: userParam || undefined,
    });
  }, [inPager, pager, params.conversationId, params.userId]);

  if (!inPager) return null;
  return <MessagesScreenContent />;
}

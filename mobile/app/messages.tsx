import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import {
  AlertTriangle,
  Archive,
  Camera,
  Check,
  CheckCheck,
  CheckCircle2,
  CornerUpLeft,
  Image as ImageIcon,
  ImagePlus,
  LogIn,
  LogOut,
  MessageCircle,
  MoreVertical,
  Pin,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { SwipeTabWrapper } from '../src/components/layout/SwipeTabWrapper';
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
import { COLORS } from '../src/theme/colors';

const REACTION_EMOJIS = ['👍', '❤️', '😂', '🔥', '🏏'];

function formatShortTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getConversationTitle(conv: DirectConversationItem): string {
  if (conv.conversationType === 'group') {
    return conv.group?.name || 'Group Chat';
  }
  return conv.peer?.name || 'Member';
}

function getConversationAvatar(conv: DirectConversationItem): string | undefined {
  if (conv.conversationType === 'group') return conv.group?.avatarUrl;
  return conv.peer?.avatarUrl;
}

function getSharedRoute(msg: DirectMessageItem): string | null {
  const sp = msg.sharedPayload || {};
  if (msg.messageType === 'shared_post' && typeof sp.postId === 'string') {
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
  if (msg.messageType === 'shared_huddle' && typeof sp.huddleId === 'string') {
    return `/updates?huddle=${encodeURIComponent(sp.huddleId)}`;
  }
  return null;
}

function getSharedLabel(msg: DirectMessageItem): string {
  const sp = msg.sharedPayload || {};
  if (msg.messageType === 'shared_post') return 'Shared Update';
  if (msg.messageType === 'shared_match') return String(sp.title || 'Shared Match');
  if (msg.messageType === 'shared_tournament') {
    return String(sp.name || 'Shared Tournament');
  }
  if (msg.messageType === 'shared_academy') return String(sp.name || 'Shared Academy');
  if (msg.messageType === 'shared_player') {
    return String(sp.fullName || 'Shared Player');
  }
  if (msg.messageType === 'group_invite') {
    return String(sp.groupName || 'Group Invite Link');
  }
  if (msg.messageType === 'shared_huddle') return 'Shared 24h Huddle';
  return msg.text || 'Shared item';
}

export default function MessagesScreen() {
  const { user, loading: authLoading } = useAuth();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    conversationId?: string;
    userId?: string;
  }>();

  const [tab, setTab] = useState<MessagesTab>('inbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<DirectConversationItem[]>([]);
  const [groupCount, setGroupCount] = useState(0);
  const [requestCount, setRequestCount] = useState(0);
  const [archivedCount, setArchivedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Active chat modal state
  const [activeConv, setActiveConv] = useState<DirectConversationItem | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTarget, setReplyTarget] = useState<DirectMessageItem | null>(null);
  const [peerTypingName, setPeerTypingName] = useState<string | null>(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [chatUploading, setChatUploading] = useState(false);

  // Message actions & chat menu modals
  const [selectedMsg, setSelectedMsg] = useState<DirectMessageItem | null>(null);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);

  // New DM / Create Group modals
  const [newDmOpen, setNewDmOpen] = useState(false);
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<DiscoverUserItem[]>([]);
  const [userSearching, setUserSearching] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [selectedGroupUsers, setSelectedGroupUsers] = useState<DiscoverUserItem[]>([]);
  const [creatingGroup, setCreatingGroup] = useState(false);

  const chatScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeConvIdRef = useRef<string>('');
  activeConvIdRef.current = chatOpen && activeConv ? activeConv.id : '';

  const loadConversations = useCallback(
    async (quiet = false) => {
      if (!user) return;
      if (!quiet) setLoading(true);
      try {
        const res = await messagesApi.listConversations(tab, searchQuery.trim());
        setConversations(res.conversations);
        setGroupCount(res.groupCount);
        setRequestCount(res.requestCount);
        setArchivedCount(res.archivedCount);
      } catch (err) {
        if (!quiet) {
          setBanner({
            type: 'err',
            text: extractApiError(err, 'Unable to load messages.'),
          });
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, tab, searchQuery]
  );

  useEffect(() => {
    if (authLoading || !user) return;
    const t = setTimeout(() => {
      void loadConversations();
    }, searchQuery ? 250 : 0);
    return () => clearTimeout(t);
  }, [authLoading, user, tab, searchQuery, loadConversations]);

  const openConversation = useCallback(
    async (convId: string) => {
      setChatOpen(true);
      setChatLoading(true);
      setMessages([]);
      setReplyTarget(null);
      setPeerTypingName(null);
      try {
        const res = await messagesApi.getConversationMessages(convId);
        setActiveConv(res.conversation);
        setMessages(res.messages);
        void messagesApi.markConversationSeen(convId).catch(() => {});
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
        setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: false }), 90);
      } catch (err) {
        setBanner({
          type: 'err',
          text: extractApiError(err, 'Unable to open conversation.'),
        });
        setChatOpen(false);
      } finally {
        setChatLoading(false);
      }
    },
    []
  );

  // Handle deep links (?conversationId= or ?userId=)
  const handledDeepLinkRef = useRef(false);
  useEffect(() => {
    if (handledDeepLinkRef.current || authLoading || !user) return;
    if (params.conversationId) {
      handledDeepLinkRef.current = true;
      void openConversation(params.conversationId);
    } else if (params.userId && params.userId !== user.id) {
      handledDeepLinkRef.current = true;
      void messagesApi
        .openDirectConversation(params.userId)
        .then((conv) => openConversation(conv.id))
        .catch((err) =>
          setBanner({
            type: 'err',
            text: extractApiError(err, 'Unable to start direct chat.'),
          })
        );
    }
  }, [authLoading, user, params.conversationId, params.userId, openConversation]);

  // Real-time Socket.IO events for DM inbox + active conversation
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
      if (payload.conversationId === activeConvIdRef.current) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
        if (msg.senderUserId !== user.id) {
          void messagesApi.markConversationSeen(payload.conversationId).catch(() => {});
        }
        setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
      }
      void loadConversations(true);
    };

    const onDmDeleted = (payload: {
      conversationId?: string;
      messageId?: string;
    }) => {
      if (disposed || !payload?.messageId || !payload.conversationId) return;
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
      if (
        disposed ||
        !payload?.messageId ||
        payload.conversationId !== activeConvIdRef.current
      ) {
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
      setPeerTypingName(payload.isTyping ? payload.userName || 'Typing' : null);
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
    };

    const onRefreshOnly = () => {
      if (!disposed) void loadConversations(true);
    };

    const onGroupRemoved = (payload: { conversationId?: string }) => {
      if (payload?.conversationId === activeConvIdRef.current) {
        setChatOpen(false);
        setActiveConv(null);
      }
      void loadConversations(true);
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
    socket.on('dm:group-removed', onGroupRemoved);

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
      socket.off('dm:group-removed', onGroupRemoved);
    };
  }, [user, chatOpen, activeConv?.id, loadConversations]);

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
    typingTimerRef.current = setTimeout(() => emitTyping(false), 1600);
  };

  const handleSendText = async () => {
    if (!activeConv || !draft.trim() || sending) return;
    const text = draft.trim();
    setSending(true);
    setDraft('');
    emitTyping(false);
    try {
      const msg = await messagesApi.sendDirectMessage(activeConv.id, {
        messageType: 'text',
        text,
        replyToMessageId: replyTarget?.id || null,
      });
      setReplyTarget(null);
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
      void loadConversations(true);
    } catch (err) {
      setDraft(text);
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not send message.'),
      });
    } finally {
      setSending(false);
    }
  };

  const handleSendPickedMedia = async (source: 'library' | 'camera') => {
    if (!activeConv) return;
    const picked =
      source === 'camera'
        ? await captureMediaWithCamera({ allowVideos: true }).then((r) => ({
            assets: r.asset ? [r.asset] : [],
            error: r.error,
            cancelled: r.cancelled,
          }))
        : await pickMediaFromLibrary({
            allowVideos: true,
            allowsMultiple: false,
          });

    if (picked.error) {
      setBanner({ type: 'err', text: picked.error });
      return;
    }
    if (picked.cancelled || !picked.assets[0]) return;

    const asset = picked.assets[0];
    setChatUploading(true);
    try {
      const uploaded = await communityApi.uploadMedia({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        context: 'chat',
        durationSeconds: asset.durationSeconds,
      });
      const msg = await messagesApi.sendDirectMessage(activeConv.id, {
        messageType: uploaded.type === 'video' ? 'video' : 'image',
        mediaUrl: uploaded.url,
        text: '',
      });
      setImageModalOpen(false);
      setImageUrlInput('');
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not upload and send media.'),
      });
    } finally {
      setChatUploading(false);
    }
  };

  const handleSendImageUrl = async () => {
    if (!activeConv) return;
    const url = imageUrlInput.trim();
    if (!/^https?:\/\//i.test(url)) {
      setBanner({ type: 'err', text: 'Enter a valid https:// image URL.' });
      return;
    }
    setSending(true);
    try {
      const msg = await messagesApi.sendDirectMessage(activeConv.id, {
        messageType: 'image',
        mediaUrl: url,
        text: '',
      });
      setImageModalOpen(false);
      setImageUrlInput('');
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not send image.'),
      });
    } finally {
      setSending(false);
    }
  };

  const handleReact = async (msg: DirectMessageItem, emoji: string) => {
    if (!activeConv) return;
    setSelectedMsg(null);
    try {
      const res = await messagesApi.reactDirectMessage(activeConv.id, msg.id, emoji);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, reactions: res.reactions } : m))
      );
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not react to message.'),
      });
    }
  };

  const handleDeleteMessage = async (
    msg: DirectMessageItem,
    scope: 'everyone' | 'me'
  ) => {
    if (!activeConv) return;
    setSelectedMsg(null);
    try {
      await messagesApi.deleteDirectMessage(activeConv.id, msg.id, scope);
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not delete message.'),
      });
    }
  };

  const handleTogglePref = async (
    field: 'isPinned' | 'isArchived' | 'isMuted'
  ) => {
    if (!activeConv) return;
    const nextVal = !activeConv[field];
    setChatMenuOpen(false);
    try {
      await messagesApi.updateConversationPreferences(activeConv.id, {
        [field]: nextVal,
        ...(field === 'isMuted' && nextVal ? { muteDuration: 'always' as const } : {}),
      });
      setActiveConv((prev) => (prev ? { ...prev, [field]: nextVal } : prev));
      if (field === 'isArchived' && nextVal) {
        setChatOpen(false);
      }
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not update chat settings.'),
      });
    }
  };

  const handleLeaveGroup = async () => {
    if (!activeConv) return;
    setChatMenuOpen(false);
    try {
      await messagesApi.leaveGroup(activeConv.id);
      setChatOpen(false);
      setActiveConv(null);
      setBanner({ type: 'ok', text: 'You left the group.' });
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Unable to leave group.'),
      });
    }
  };

  const handleRequestAction = async (
    conv: DirectConversationItem,
    action: 'accept' | 'decline'
  ) => {
    try {
      if (conv.isGroupInvitePending) {
        if (action === 'accept') await messagesApi.acceptGroupInvite(conv.id);
        else await messagesApi.declineGroupInvite(conv.id);
      } else {
        if (action === 'accept') await messagesApi.acceptMessageRequest(conv.id);
        else await messagesApi.declineMessageRequest(conv.id);
      }
      setBanner({
        type: 'ok',
        text: action === 'accept' ? 'Accepted!' : 'Declined.',
      });
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Action failed.'),
      });
    }
  };

  const handleSearchUsers = async () => {
    const q = userSearch.trim();
    if (!q) return;
    setUserSearching(true);
    try {
      const users = await messagesApi.searchUsers(q);
      setUserResults(users.filter((u) => u.id !== user?.id));
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not search users.'),
      });
    } finally {
      setUserSearching(false);
    }
  };

  const handleStartDirectChat = async (targetUser: DiscoverUserItem) => {
    setNewDmOpen(false);
    setUserSearch('');
    setUserResults([]);
    try {
      const conv = await messagesApi.openDirectConversation(targetUser.id);
      void openConversation(conv.id);
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Unable to open chat.'),
      });
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      setBanner({ type: 'err', text: 'Enter a group name.' });
      return;
    }
    setCreatingGroup(true);
    try {
      const conv = await messagesApi.createGroupConversation({
        name: groupName.trim(),
        description: groupDesc.trim() || undefined,
        inviteUserIds: selectedGroupUsers.map((u) => u.id),
      });
      setNewGroupOpen(false);
      setGroupName('');
      setGroupDesc('');
      setSelectedGroupUsers([]);
      setUserSearch('');
      setUserResults([]);
      void openConversation(conv.id);
      void loadConversations(true);
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Unable to create group.'),
      });
    } finally {
      setCreatingGroup(false);
    }
  };

  if (authLoading) {
    return (
      <SafeAreaView style={styles.center} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Messages' }} />
        <ActivityIndicator size="small" color={COLORS.brand} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.center} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Messages' }} />
        <View style={styles.guestCard}>
          <MessageCircle size={32} color={COLORS.brand} />
          <Text style={styles.guestTitle}>Sign in to Message</Text>
          <Text style={styles.guestDesc}>
            Chat directly with players, captains, teammates, and group squads in
            real time.
          </Text>
          <Pressable onPress={() => router.push('/login')} style={styles.primaryBtn}>
            <LogIn size={16} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const tabs: Array<{ key: MessagesTab; label: string; count?: number }> = [
    { key: 'inbox', label: 'Inbox' },
    { key: 'groups', label: 'Groups', count: groupCount },
    { key: 'requests', label: 'Requests', count: requestCount },
    { key: 'archived', label: 'Archived', count: archivedCount },
  ];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={['top']}
    >
      <Stack.Screen options={{ headerShown: false, title: 'Messages' }} />
      <SwipeTabWrapper currentTab="chat">
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 14,
            paddingTop: 10,
            paddingBottom: 6,
            backgroundColor: colors.headerBg,
          }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: 22,
              fontWeight: '800',
              letterSpacing: -0.4,
            }}
          >
            Chat
          </Text>
        </View>

      {/* Top Search & Actions */}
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
            placeholder="Search chats..."
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>
        <Pressable
          onPress={() => {
            setUserSearch('');
            setUserResults([]);
            setNewDmOpen(true);
          }}
          style={[styles.iconBtnPrimary, { backgroundColor: colors.brand }]}
        >
          <Plus size={18} color="#FFFFFF" />
        </Pressable>
        <Pressable
          onPress={() => {
            setUserSearch('');
            setUserResults([]);
            setSelectedGroupUsers([]);
            setGroupName('');
            setGroupDesc('');
            setNewGroupOpen(true);
          }}
          style={styles.iconBtnNeutral}
        >
          <Users size={17} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      {/* Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabBarScroll}
        contentContainerStyle={styles.tabBar}
      >
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabChip, active && styles.tabChipActive]}
            >
              <Text
                style={[styles.tabChipText, active && { color: COLORS.white }]}
              >
                {t.label}
              </Text>
              {typeof t.count === 'number' && t.count > 0 ? (
                <View style={styles.tabCountBadge}>
                  <Text style={styles.tabCountText}>{t.count}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadConversations(true);
            }}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {banner ? (
          <Pressable
            onPress={() => setBanner(null)}
            style={[
              styles.banner,
              banner.type === 'ok' ? styles.bannerOk : styles.bannerErr,
            ]}
          >
            {banner.type === 'ok' ? (
              <CheckCircle2 size={14} color={COLORS.emerald} />
            ) : (
              <AlertTriangle size={14} color={COLORS.live} />
            )}
            <Text style={styles.bannerText}>{banner.text}</Text>
          </Pressable>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
          </View>
        ) : conversations.length === 0 ? (
          <View style={styles.emptyCard}>
            <MessageCircle size={30} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No conversations here</Text>
            <Text style={styles.mutedText}>
              {tab === 'requests'
                ? 'No pending message requests or group invites.'
                : tab === 'archived'
                  ? 'Archived chats will appear here.'
                  : 'Start a new direct chat or create a squad group.'}
            </Text>
          </View>
        ) : (
          conversations.map((conv) => {
            const title = getConversationTitle(conv);
            const avatar = getConversationAvatar(conv);
            const showReqActions =
              conv.isIncomingRequest || conv.isGroupInvitePending;
            return (
              <View
                key={conv.id}
                style={[
                  styles.convCard,
                  conv.unreadCount > 0 && styles.convCardUnread,
                ]}
              >
                <Pressable
                  onPress={() => void openConversation(conv.id)}
                  style={styles.convRow}
                >
                  <View style={styles.avatarWrap}>
                    <TeamAvatar name={title} logoUrl={avatar} size={46} />
                    {conv.conversationType !== 'group' && conv.peer?.isOnline ? (
                      <View style={styles.onlineDot} />
                    ) : null}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.convTopLine}>
                      <Text style={styles.convName} numberOfLines={1}>
                        {title}
                      </Text>
                      <Text style={styles.convTime}>
                        {formatShortTime(conv.lastMessageAt)}
                      </Text>
                    </View>
                    <View style={styles.convBottomLine}>
                      <Text style={styles.convPreview} numberOfLines={1}>
                        {conv.lastMessageText || 'No messages yet'}
                      </Text>
                      <View style={styles.convBadges}>
                        {conv.isPinned ? (
                          <Pin size={11} color={COLORS.brand} />
                        ) : null}
                        {conv.isMuted ? (
                          <VolumeX size={11} color={COLORS.textMuted} />
                        ) : null}
                        {conv.unreadCount > 0 ? (
                          <View style={styles.unreadBadge}>
                            <Text style={styles.unreadText}>
                              {conv.unreadCount}
                            </Text>
                          </View>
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
                      <Text style={styles.smallBtnTextWhite}>Accept</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => void handleRequestAction(conv, 'decline')}
                      style={[styles.smallBtnNeutral, { flex: 1 }]}
                    >
                      <Text style={styles.smallBtnText}>Decline</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
      </SwipeTabWrapper>

      {/* Active Chat Modal */}
      <Modal
        visible={chatOpen}
        animationType="slide"
        onRequestClose={() => setChatOpen(false)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.chatHeader}>
              <Pressable
                onPress={() => setChatOpen(false)}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
              {activeConv ? (
                <Pressable
                  onPress={() => {
                    if (
                      activeConv.conversationType !== 'group' &&
                      activeConv.peer?.id
                    ) {
                      setChatOpen(false);
                      router.push(`/users/${activeConv.peer.id}` as never);
                    }
                  }}
                  style={styles.chatHeaderIdentity}
                >
                  <TeamAvatar
                    name={getConversationTitle(activeConv)}
                    logoUrl={getConversationAvatar(activeConv)}
                    size={36}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.chatHeaderTitle} numberOfLines={1}>
                      {getConversationTitle(activeConv)}
                    </Text>
                    <Text style={styles.chatHeaderSub} numberOfLines={1}>
                      {peerTypingName
                        ? `${peerTypingName} is typing...`
                        : activeConv.conversationType === 'group'
                          ? `${activeConv.group?.memberCount || 0} members`
                          : activeConv.peer?.isOnline
                            ? 'Online'
                            : activeConv.peer?.username
                              ? `@${activeConv.peer.username}`
                              : ''}
                    </Text>
                  </View>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => setChatMenuOpen(true)}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <MoreVertical size={18} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <ScrollView
              ref={chatScrollRef}
              contentContainerStyle={styles.chatScroll}
              onContentSizeChange={() =>
                chatScrollRef.current?.scrollToEnd({ animated: false })
              }
            >
              {chatLoading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color={COLORS.brand} />
                </View>
              ) : messages.length === 0 ? (
                <Text style={[styles.mutedText, { textAlign: 'center', marginTop: 28 }]}>
                  No messages yet. Say hello!
                </Text>
              ) : (
                messages.map((msg) => {
                  if (msg.messageType === 'system') {
                    return (
                      <View key={msg.id} style={styles.systemMsgWrap}>
                        <Text style={styles.systemMsgText}>{msg.text}</Text>
                      </View>
                    );
                  }
                  const mine = msg.senderUserId === user.id;
                  const sharedRoute = getSharedRoute(msg);
                  const imgUri =
                    msg.messageType === 'image' && msg.mediaUrl
                      ? resolveApiMediaUrl(msg.mediaUrl) || msg.mediaUrl
                      : null;

                  return (
                    <View
                      key={msg.id}
                      style={[
                        styles.msgWrap,
                        mine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' },
                      ]}
                    >
                      <Pressable
                        onLongPress={() => setSelectedMsg(msg)}
                        onPress={() => {
                          if (sharedRoute) {
                            setChatOpen(false);
                            router.push(sharedRoute as never);
                          } else if (
                            msg.messageType === 'video' &&
                            msg.mediaUrl &&
                            /^https?:\/\//i.test(msg.mediaUrl)
                          ) {
                            void Linking.openURL(msg.mediaUrl).catch(() => {});
                          } else {
                            setSelectedMsg(msg);
                          }
                        }}
                        style={[
                          styles.bubble,
                          mine ? styles.bubbleMine : styles.bubbleOther,
                        ]}
                      >
                        {!mine && activeConv?.conversationType === 'group' ? (
                          <Text style={styles.bubbleSender}>
                            {msg.sender?.name || 'Member'}
                          </Text>
                        ) : null}

                        {msg.replyTo ? (
                          <View
                            style={[
                              styles.replyQuote,
                              !mine && styles.replyQuoteOther,
                            ]}
                          >
                            <Text
                              style={[
                                styles.replyQuoteName,
                                !mine && { color: COLORS.brand },
                              ]}
                              numberOfLines={1}
                            >
                              {msg.replyTo.senderName}
                            </Text>
                            <Text
                              style={[
                                styles.replyQuoteText,
                                !mine && { color: COLORS.lightTextBody },
                              ]}
                              numberOfLines={1}
                            >
                              {msg.replyTo.text || msg.replyTo.messageType}
                            </Text>
                          </View>
                        ) : null}

                        {imgUri ? (
                          <Image
                            source={{ uri: imgUri }}
                            style={styles.msgImage}
                            resizeMode="cover"
                          />
                        ) : null}

                        {sharedRoute ? (
                          <View
                            style={[
                              styles.sharedCard,
                              !mine && styles.sharedCardOther,
                            ]}
                          >
                            <Text
                              style={[
                                styles.sharedLabel,
                                !mine && { color: COLORS.lightText },
                              ]}
                            >
                              {getSharedLabel(msg)}
                            </Text>
                            <Text
                              style={[
                                styles.sharedHint,
                                !mine && { color: COLORS.lightMuted },
                              ]}
                            >
                              Tap to open
                            </Text>
                          </View>
                        ) : null}

                        {msg.messageType === 'video' ? (
                          <Text style={[styles.msgText, !mine && styles.msgTextOther]}>
                            Video clip — tap to open
                          </Text>
                        ) : msg.messageType === 'audio' ? (
                          <Text style={[styles.msgText, !mine && styles.msgTextOther]}>
                            Voice note
                          </Text>
                        ) : msg.text ? (
                          <Text style={[styles.msgText, !mine && styles.msgTextOther]}>
                            {msg.text}
                          </Text>
                        ) : null}

                        <View style={styles.msgMetaRow}>
                          <Text style={[styles.msgTime, !mine && styles.msgTimeOther]}>
                            {formatShortTime(msg.createdAt)}
                          </Text>
                          {mine ? (
                            msg.seenAt ? (
                              <CheckCheck size={12} color={COLORS.white} />
                            ) : (
                              <Check size={12} color="rgba(255,255,255,0.78)" />
                            )
                          ) : null}
                        </View>
                      </Pressable>

                      {msg.reactions && msg.reactions.length > 0 ? (
                        <View style={styles.reactionRow}>
                          {msg.reactions.map((r, i) => (
                            <View key={`${r.userId}-${i}`} style={styles.reactionChip}>
                              <Text style={{ fontSize: 12 }}>{r.emoji}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>

            {replyTarget ? (
              <View style={styles.replyBar}>
                <CornerUpLeft size={14} color={COLORS.brand} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.replyBarLabel}>
                    Replying to {replyTarget.sender?.name || 'message'}
                  </Text>
                  <Text style={styles.replyBarText} numberOfLines={1}>
                    {replyTarget.text || replyTarget.messageType}
                  </Text>
                </View>
                <Pressable onPress={() => setReplyTarget(null)} hitSlop={8}>
                  <X size={16} color={COLORS.textMuted} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.composer}>
              <Pressable
                onPress={() => setImageModalOpen(true)}
                style={styles.attachBtn}
                hitSlop={6}
              >
                <ImageIcon size={18} color={COLORS.textSecondary} />
              </Pressable>
              <TextInput
                value={draft}
                onChangeText={handleDraftChange}
                placeholder="Write a message..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.composerInput}
                multiline
                maxLength={1500}
              />
              <Pressable
                disabled={sending || !draft.trim()}
                onPress={() => void handleSendText()}
                style={[
                  styles.sendBtn,
                  (sending || !draft.trim()) && { opacity: 0.5 },
                ]}
              >
                {sending ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send size={16} color={COLORS.white} />
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Send Media Modal */}
      <Modal
        visible={imageModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setImageModalOpen(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>Send Photo or Video</Text>
              <Pressable onPress={() => setImageModalOpen(false)} hitSlop={8}>
                <X size={20} color={COLORS.lightText} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                disabled={chatUploading}
                onPress={() => void handleSendPickedMedia('library')}
                style={[
                  styles.smallBtnNeutral,
                  {
                    flex: 1,
                    height: 46,
                    flexDirection: 'row',
                    gap: 6,
                    borderColor: COLORS.brand,
                    backgroundColor: COLORS.brandOrangeSoft,
                  },
                ]}
              >
                <ImagePlus size={17} color={COLORS.brand} />
                <Text style={{ color: COLORS.brand, fontWeight: '800', fontSize: 13 }}>
                  Gallery
                </Text>
              </Pressable>
              <Pressable
                disabled={chatUploading}
                onPress={() => void handleSendPickedMedia('camera')}
                style={[
                  styles.smallBtnNeutral,
                  {
                    flex: 1,
                    height: 46,
                    flexDirection: 'row',
                    gap: 6,
                    borderColor: COLORS.brand,
                    backgroundColor: COLORS.brandOrangeSoft,
                  },
                ]}
              >
                <Camera size={17} color={COLORS.brand} />
                <Text style={{ color: COLORS.brand, fontWeight: '800', fontSize: 13 }}>
                  Camera
                </Text>
              </Pressable>
            </View>
            {chatUploading ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ActivityIndicator size="small" color={COLORS.brand} />
                <Text style={styles.helperText}>Uploading media...</Text>
              </View>
            ) : null}
            <Text style={styles.helperText}>Or paste an image URL:</Text>
            <TextInput
              value={imageUrlInput}
              onChangeText={setImageUrlInput}
              placeholder="https://..."
              placeholderTextColor="#94A3B8"
              style={styles.input}
              autoCapitalize="none"
            />
            <Pressable
              disabled={sending || chatUploading}
              onPress={() => void handleSendImageUrl()}
              style={[styles.primaryBtn, (sending || chatUploading) && { opacity: 0.6 }]}
            >
              <Text style={styles.primaryBtnText}>Send Photo URL</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Message Actions Modal */}
      <Modal
        visible={Boolean(selectedMsg)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMsg(null)}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => setSelectedMsg(null)}
        >
          <View style={styles.dialogCard}>
            <View style={styles.emojiBar}>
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
                setReplyTarget(selectedMsg);
                setSelectedMsg(null);
              }}
              style={styles.menuRowBtn}
            >
              <CornerUpLeft size={16} color={COLORS.textPrimary} />
              <Text style={styles.menuRowBtnText}>Reply</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                selectedMsg && void handleDeleteMessage(selectedMsg, 'me')
              }
              style={styles.menuRowBtn}
            >
              <Trash2 size={16} color={COLORS.textSecondary} />
              <Text style={styles.menuRowBtnText}>Delete for Me</Text>
            </Pressable>
            {selectedMsg?.senderUserId === user.id ? (
              <Pressable
                onPress={() =>
                  selectedMsg && void handleDeleteMessage(selectedMsg, 'everyone')
                }
                style={styles.menuRowBtn}
              >
                <Trash2 size={16} color={COLORS.live} />
                <Text style={[styles.menuRowBtnText, { color: COLORS.live }]}>
                  Delete for Everyone
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Modal>

      {/* Chat Preferences Modal */}
      <Modal
        visible={chatMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setChatMenuOpen(false)}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => setChatMenuOpen(false)}
        >
          <View style={styles.dialogCard}>
            <Text style={styles.dialogTitle}>Chat Options</Text>
            <Pressable
              onPress={() => void handleTogglePref('isPinned')}
              style={styles.menuRowBtn}
            >
              <Pin size={16} color={COLORS.brand} />
              <Text style={styles.menuRowBtnText}>
                {activeConv?.isPinned ? 'Unpin Chat' : 'Pin Chat'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleTogglePref('isMuted')}
              style={styles.menuRowBtn}
            >
              {activeConv?.isMuted ? (
                <Volume2 size={16} color={COLORS.emerald} />
              ) : (
                <VolumeX size={16} color={COLORS.textSecondary} />
              )}
              <Text style={styles.menuRowBtnText}>
                {activeConv?.isMuted ? 'Unmute Notifications' : 'Mute Chat'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleTogglePref('isArchived')}
              style={styles.menuRowBtn}
            >
              <Archive size={16} color={COLORS.textSecondary} />
              <Text style={styles.menuRowBtnText}>
                {activeConv?.isArchived ? 'Unarchive Chat' : 'Archive Chat'}
              </Text>
            </Pressable>
            {activeConv?.conversationType === 'group' ? (
              <Pressable
                onPress={() => void handleLeaveGroup()}
                style={styles.menuRowBtn}
              >
                <LogOut size={16} color={COLORS.live} />
                <Text style={[styles.menuRowBtnText, { color: COLORS.live }]}>
                  Leave Group
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Modal>

      {/* New DM Modal */}
      <Modal
        visible={newDmOpen}
        animationType="slide"
        onRequestClose={() => setNewDmOpen(false)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <View style={styles.chatHeader}>
            <Text style={styles.dialogTitle}>New Direct Message</Text>
            <Pressable onPress={() => setNewDmOpen(false)} hitSlop={8}>
              <X size={20} color={COLORS.textPrimary} />
            </Pressable>
          </View>
          <View style={styles.modalBody}>
            <View style={styles.searchRow}>
              <TextInput
                value={userSearch}
                onChangeText={setUserSearch}
                placeholder="Search users by name or @username..."
                placeholderTextColor={COLORS.textMuted}
                style={[styles.input, { flex: 1 }]}
                onSubmitEditing={() => void handleSearchUsers()}
                returnKeyType="search"
              />
              <Pressable
                onPress={() => void handleSearchUsers()}
                style={styles.iconBtnPrimary}
              >
                {userSearching ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Search size={16} color={COLORS.white} />
                )}
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {userResults.map((u) => (
                <Pressable
                  key={u.id}
                  onPress={() => void handleStartDirectChat(u)}
                  style={styles.userResultRow}
                >
                  <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.convName}>{u.name}</Text>
                    <Text style={styles.convPreview}>
                      {u.username ? `@${u.username}` : u.favoriteSport || u.city || ''}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Create Group Modal */}
      <Modal
        visible={newGroupOpen}
        animationType="slide"
        onRequestClose={() => setNewGroupOpen(false)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <View style={styles.chatHeader}>
            <Text style={styles.dialogTitle}>Create Group Chat</Text>
            <Pressable onPress={() => setNewGroupOpen(false)} hitSlop={8}>
              <X size={20} color={COLORS.textPrimary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <TextInput
              value={groupName}
              onChangeText={setGroupName}
              placeholder="Group name *"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              maxLength={80}
            />
            <TextInput
              value={groupDesc}
              onChangeText={setGroupDesc}
              placeholder="Description (optional)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              maxLength={220}
            />
            <View style={styles.searchRow}>
              <TextInput
                value={userSearch}
                onChangeText={setUserSearch}
                placeholder="Search members to invite..."
                placeholderTextColor={COLORS.textMuted}
                style={[styles.input, { flex: 1 }]}
                onSubmitEditing={() => void handleSearchUsers()}
                returnKeyType="search"
              />
              <Pressable
                onPress={() => void handleSearchUsers()}
                style={styles.iconBtnPrimary}
              >
                <Search size={16} color={COLORS.white} />
              </Pressable>
            </View>
            {selectedGroupUsers.length > 0 ? (
              <View style={styles.selectedChips}>
                {selectedGroupUsers.map((u) => (
                  <Pressable
                    key={u.id}
                    onPress={() =>
                      setSelectedGroupUsers((prev) =>
                        prev.filter((item) => item.id !== u.id)
                      )
                    }
                    style={styles.selectedChip}
                  >
                    <Text style={styles.selectedChipText}>{u.name} ×</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {userResults.map((u) => {
              const picked = selectedGroupUsers.some((s) => s.id === u.id);
              return (
                <Pressable
                  key={u.id}
                  onPress={() =>
                    setSelectedGroupUsers((prev) =>
                      picked
                        ? prev.filter((item) => item.id !== u.id)
                        : [...prev, u]
                    )
                  }
                  style={[
                    styles.userResultRow,
                    picked && { borderColor: COLORS.brand },
                  ]}
                >
                  <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.convName}>{u.name}</Text>
                    <Text style={styles.convPreview}>
                      {u.username ? `@${u.username}` : ''}
                    </Text>
                  </View>
                  {picked ? <Check size={16} color={COLORS.brand} /> : null}
                </Pressable>
              );
            })}
            <Pressable
              disabled={creatingGroup}
              onPress={() => void handleCreateGroup()}
              style={[styles.primaryBtn, creatingGroup && { opacity: 0.6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {creatingGroup ? 'Creating...' : 'Create Group'}
              </Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  guestCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  guestTitle: {
    color: COLORS.lightText,
    fontSize: 19,
    fontWeight: '800',
  },
  guestDesc: {
    color: COLORS.lightMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: COLORS.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.lightBorderSoft,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.lightBg,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    paddingHorizontal: 11,
  },
  searchInput: {
    flex: 1,
    color: COLORS.lightText,
    fontSize: 13.5,
  },
  iconBtnPrimary: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnNeutral: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.lightBg,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBarScroll: {
    maxHeight: 48,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightBorder,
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
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.lightBg,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
  },
  tabChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  tabChipText: {
    color: COLORS.lightTextBody,
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabCountBadge: {
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.live,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabCountText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  listContent: {
    padding: 12,
    paddingBottom: 32,
    gap: 8,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  bannerOk: {
    backgroundColor: COLORS.emeraldLightBg,
    borderColor: '#A7F3D0',
  },
  bannerErr: {
    backgroundColor: COLORS.dangerLightBg,
    borderColor: COLORS.dangerLightBorder,
  },
  bannerText: {
    color: COLORS.lightText,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  mutedText: {
    color: COLORS.lightMuted,
    fontSize: 12.5,
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    color: COLORS.lightText,
    fontSize: 15.5,
    fontWeight: '800',
  },
  convCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorderSoft,
    borderRadius: 16,
    padding: 12,
    gap: 9,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  convCardUnread: {
    borderColor: COLORS.brandOrangeBorder,
    backgroundColor: '#FFFDFB',
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatarWrap: {
    position: 'relative',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.emerald,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  convTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  convName: {
    color: COLORS.lightText,
    fontSize: 14.5,
    fontWeight: '800',
    flex: 1,
  },
  convTime: {
    color: COLORS.lightMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  convBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  convPreview: {
    color: COLORS.lightMuted,
    fontSize: 12.5,
    flex: 1,
  },
  convBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  unreadBadge: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadText: {
    color: COLORS.white,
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
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnNeutral: {
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.lightBg,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: {
    color: COLORS.lightText,
    fontSize: 12.5,
    fontWeight: '700',
  },
  smallBtnTextWhite: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '800',
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  modalScreen: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightBorder,
  },
  chatHeaderIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatHeaderTitle: {
    color: COLORS.lightText,
    fontSize: 15,
    fontWeight: '800',
  },
  chatHeaderSub: {
    color: COLORS.lightMuted,
    fontSize: 11.5,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatScroll: {
    padding: 14,
    gap: 10,
    flexGrow: 1,
  },
  systemMsgWrap: {
    alignSelf: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  systemMsgText: {
    color: COLORS.lightMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  msgWrap: {
    width: '100%',
    gap: 3,
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 4,
  },
  bubbleMine: {
    backgroundColor: COLORS.brand,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderBottomLeftRadius: 4,
  },
  bubbleSender: {
    color: COLORS.brandOrangeDark,
    fontSize: 10.5,
    fontWeight: '800',
  },
  replyQuote: {
    backgroundColor: 'rgba(0,0,0,0.16)',
    borderLeftWidth: 2,
    borderLeftColor: COLORS.white,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  replyQuoteOther: {
    backgroundColor: COLORS.lightBg,
    borderLeftColor: COLORS.brand,
  },
  replyQuoteName: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  replyQuoteText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11.5,
  },
  msgImage: {
    width: 215,
    height: 165,
    borderRadius: 11,
    backgroundColor: COLORS.lightBorderSoft,
  },
  sharedCard: {
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  sharedCardOther: {
    backgroundColor: COLORS.brandOrangeSoft,
  },
  sharedLabel: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '800',
  },
  sharedHint: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 10.5,
  },
  msgText: {
    color: COLORS.white,
    fontSize: 13.5,
    lineHeight: 19,
  },
  msgTextOther: {
    color: COLORS.lightText,
  },
  msgMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  msgTime: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 10,
  },
  msgTimeOther: {
    color: COLORS.lightMuted,
  },
  reactionRow: {
    flexDirection: 'row',
    gap: 4,
  },
  reactionChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COLORS.brandOrangeSoft,
    borderTopWidth: 1,
    borderTopColor: COLORS.brandOrangeBorder,
  },
  replyBarLabel: {
    color: COLORS.brandOrangeDark,
    fontSize: 11,
    fontWeight: '800',
  },
  replyBarText: {
    color: COLORS.lightTextBody,
    fontSize: 12,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 10,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightBorder,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.lightBg,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 96,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    backgroundColor: COLORS.lightBg,
    paddingHorizontal: 14,
    paddingVertical: 9,
    color: COLORS.lightText,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.52)',
    justifyContent: 'center',
    padding: 20,
  },
  dialogCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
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
    color: COLORS.lightText,
    fontSize: 16,
    fontWeight: '800',
  },
  emojiBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.lightBorder,
  },
  emojiBtn: {
    padding: 6,
  },
  menuRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  menuRowBtnText: {
    color: COLORS.lightText,
    fontSize: 14,
    fontWeight: '600',
  },
  modalBody: {
    padding: 16,
    gap: 12,
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    backgroundColor: COLORS.lightBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.lightText,
    fontSize: 13.5,
  },
  helperText: {
    color: COLORS.lightMuted,
    fontSize: 11.5,
  },
  userResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    borderRadius: 13,
    padding: 10,
  },
  selectedChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectedChip: {
    backgroundColor: COLORS.brandOrangeSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  selectedChipText: {
    color: COLORS.brandOrangeDark,
    fontSize: 12,
    fontWeight: '700',
  },
});

import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Search, Send, Share2, Users, X } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  messagesApi,
  type DirectConversationItem,
  type DirectMessageType,
} from '../../services/messagesApi';
import { TeamAvatar } from '../home/TeamAvatar';

export interface ShareToChatPayload {
  messageType: DirectMessageType;
  title: string;
  subtitle?: string;
  shareUrl?: string;
  textFallback?: string;
  sharedPayload?: Record<string, unknown>;
}

export function ShareToChatModal({
  visible,
  payload,
  onClose,
  onShared,
}: {
  visible: boolean;
  payload: ShareToChatPayload | null;
  onClose: () => void;
  onShared?: () => void;
}) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [chats, setChats] = useState<DirectConversationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');
  const [sentMap, setSentMap] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !user) {
      setChats([]);
      return;
    }
    setSearch('');
    setNote('');
    setSentMap({});
    let cancelled = false;
    setLoading(true);
    Promise.all([
      messagesApi.listConversations('inbox'),
      messagesApi.listConversations('groups').catch(() => ({ conversations: [] })),
    ])
      .then(([inboxRes, groupRes]) => {
        if (cancelled) return;
        const map = new Map<string, DirectConversationItem>();
        for (const c of [
          ...(inboxRes.conversations || []),
          ...(groupRes.conversations || []),
        ]) {
          if (c.isGroupInvitePending) continue;
          if (!map.has(c.id) && (c.peer || c.group)) {
            map.set(c.id, c);
          }
        }
        setChats(Array.from(map.values()));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, user]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c) => {
      const name = c.conversationType === 'group' ? c.group?.name || '' : c.peer?.name || '';
      const uname = c.peer?.username || '';
      return name.toLowerCase().includes(q) || uname.toLowerCase().includes(q);
    });
  }, [chats, search]);

  const handleSendToChat = async (conv: DirectConversationItem) => {
    if (!payload || sentMap[conv.id]) return;
    setBusyId(conv.id);
    try {
      const msgText = [note.trim(), payload.textFallback || payload.title, payload.shareUrl]
        .filter(Boolean)
        .join('\n');
      await messagesApi.sendDirectMessage(conv.id, {
        messageType: payload.messageType === 'text' ? 'text' : 'text',
        text: msgText,
      });
      setSentMap((prev) => ({ ...prev, [conv.id]: true }));
      onShared?.();
      showToast(tr('Sent to chat!', 'चैट में भेज दिया गया!'), 'ok', 2200);
    } catch {
      showToast(tr('Could not send message.', 'मैसेज नहीं भेजा जा सका।'), 'err', 3000);
    } finally {
      setBusyId(null);
    }
  };

  const handleNativeShare = async () => {
    if (!payload) return;
    try {
      const message = [payload.title, payload.subtitle, payload.shareUrl]
        .filter(Boolean)
        .join('\n');
      await Share.share({ title: payload.title, message });
      onShared?.();
    } catch {
      // Dismissed
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
          onPress={() => {}}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>
                {tr('Share', 'शेयर करें')}
              </Text>
              {payload?.title ? (
                <Text style={[styles.sub, { color: colors.muted }]} numberOfLines={1}>
                  {payload.title}
                </Text>
              ) : null}
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={18} color={colors.textBody} />
            </Pressable>
          </View>

          <View style={styles.body}>
            {user ? (
              <>
                <View style={[styles.searchBox, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
                  <Search size={15} color={colors.muted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder={tr('Search chats or team groups...', 'चैट या टीम ग्रुप खोजें...')}
                    placeholderTextColor={colors.muted}
                    style={[styles.searchInput, { color: colors.text }]}
                  />
                </View>

                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={tr('Add a message (optional)...', 'एक संदेश जोड़ें (वैकल्पिक)...')}
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.noteInput,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border, color: colors.text },
                  ]}
                />

                <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
                  {loading ? (
                    <View style={styles.center}>
                      <ActivityIndicator size="small" color={colors.brand} />
                    </View>
                  ) : filtered.length === 0 ? (
                    <Text style={[styles.empty, { color: colors.muted }]}>
                      {tr('No conversations found.', 'कोई चैट नहीं मिली।')}
                    </Text>
                  ) : (
                    filtered.map((conv) => {
                      const isGroup = conv.conversationType === 'group';
                      const name = isGroup ? conv.group?.name || 'Team Chat' : conv.peer?.name || 'User';
                      const avatar = isGroup ? conv.group?.avatarUrl : conv.peer?.avatarUrl;
                      const isSent = Boolean(sentMap[conv.id]);
                      const isBusy = busyId === conv.id;
                      return (
                        <View key={conv.id} style={[styles.chatRow, { borderBottomColor: colors.border }]}>
                          <TeamAvatar name={name} logoUrl={avatar} size={38} />
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                              <Text style={[styles.chatName, { color: colors.text }]} numberOfLines={1}>
                                {name}
                              </Text>
                              {isGroup ? <Users size={12} color={colors.muted} /> : null}
                            </View>
                            <Text style={[styles.chatSub, { color: colors.muted }]} numberOfLines={1}>
                              {isGroup
                                ? `${conv.group?.memberCount || 0} ${tr('members', 'सदस्य')}`
                                : conv.peer?.username
                                ? `@${conv.peer.username}`
                                : tr('Direct chat', 'डायरेक्ट चैट')}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => void handleSendToChat(conv)}
                            disabled={isSent || isBusy}
                            style={[
                              styles.sendBtn,
                              {
                                backgroundColor: isSent ? colors.emeraldSoft : colors.brand,
                              },
                            ]}
                          >
                            {isBusy ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : isSent ? (
                              <>
                                <Check size={13} color={colors.emerald} />
                                <Text style={[styles.sendBtnText, { color: colors.emerald }]}>
                                  {tr('Sent', 'भेजा गया')}
                                </Text>
                              </>
                            ) : (
                              <>
                                <Send size={13} color="#FFFFFF" />
                                <Text style={styles.sendBtnText}>{tr('Send', 'भेजें')}</Text>
                              </>
                            )}
                          </Pressable>
                        </View>
                      );
                    })
                  )}
                </ScrollView>
              </>
            ) : null}

            <Pressable
              onPress={() => void handleNativeShare()}
              style={[
                styles.externalBtn,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Share2 size={16} color={colors.brand} />
              <Text style={[styles.externalBtnText, { color: colors.text }]}>
                {tr('More Share Options (WhatsApp, Copy...)', 'अन्य शेयर विकल्प (WhatsApp, कॉपी...)')}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 16, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 1, maxWidth: 260 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 10, paddingBottom: 26 },
  searchBox: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13 },
  noteInput: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  center: { paddingVertical: 28, alignItems: 'center' },
  empty: { textAlign: 'center', paddingVertical: 24, fontSize: 13 },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chatName: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  chatSub: { fontSize: 11.5 },
  sendBtn: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sendBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  externalBtn: {
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  externalBtnText: { fontSize: 13, fontWeight: '700' },
});

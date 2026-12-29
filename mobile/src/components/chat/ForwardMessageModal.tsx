import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Forward, Send, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../api/client';
import {
  messagesApi,
  type DirectConversationItem,
  type DirectMessageItem,
} from '../../services/messagesApi';
import { TeamAvatar } from '../home/TeamAvatar';

interface ForwardMessageModalProps {
  visible: boolean;
  message: DirectMessageItem | null;
  conversations: DirectConversationItem[];
  excludeConversationId?: string;
  onClose: () => void;
  onForwarded?: (targetConvId: string) => void;
}

export function ForwardMessageModal({
  visible,
  message,
  conversations,
  excludeConversationId,
  onClose,
  onForwarded,
}: ForwardMessageModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const [sendingId, setSendingId] = useState<string | null>(null);

  const targets = conversations.filter((c) => c.id !== excludeConversationId);

  const handleForward = async (conv: DirectConversationItem) => {
    if (!message || sendingId) return;
    setSendingId(conv.id);
    try {
      const safeType =
        message.messageType === 'image' ||
        message.messageType === 'video' ||
        message.messageType === 'audio'
          ? message.messageType
          : 'text';
      const fallbackText =
        message.text ||
        (message.messageType === 'audio'
          ? 'Voice note'
          : message.messageType === 'video'
            ? 'Video clip'
            : message.messageType === 'image'
              ? 'Photo'
              : 'Forwarded message');
      await messagesApi.sendDirectMessage(conv.id, {
        messageType: safeType,
        text: fallbackText,
        mediaUrl: message.mediaUrl || undefined,
      });
      const label =
        conv.conversationType === 'group'
          ? conv.group?.name || 'Team'
          : conv.peer?.name || 'Member';
      showToast(tr(`Forwarded to ${label}`, `${label} को फ़ॉरवर्ड हुआ`), 'ok', 2800);
      onForwarded?.(conv.id);
      onClose();
    } catch (err) {
      showToast(extractApiError(err, 'Could not forward message.'), 'err', 3500);
    } finally {
      setSendingId(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Forward size={18} color={colors.brand} />
              <Text style={[styles.title, { color: colors.text }]}>
                {tr('Forward Message', 'मैसेज फ़ॉरवर्ड करें')}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {message ? (
            <View
              style={[
                styles.previewBox,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.previewText, { color: colors.text }]} numberOfLines={2}>
                {message.text || `[${message.messageType}]`}
              </Text>
            </View>
          ) : null}

          <ScrollView contentContainerStyle={styles.list}>
            {targets.length === 0 ? (
              <Text style={[styles.empty, { color: colors.muted }]}>
                {tr('No other conversations available.', 'कोई अन्य चैट उपलब्ध नहीं है।')}
              </Text>
            ) : (
              targets.map((conv) => {
                const name =
                  conv.conversationType === 'group'
                    ? conv.group?.name || 'Team Chat'
                    : conv.peer?.name || 'Member';
                const avatar =
                  conv.conversationType === 'group'
                    ? conv.group?.avatarUrl
                    : conv.peer?.avatarUrl;
                const busy = sendingId === conv.id;
                return (
                  <Pressable
                    key={conv.id}
                    disabled={Boolean(sendingId)}
                    onPress={() => void handleForward(conv)}
                    style={[styles.row, { borderBottomColor: colors.border }]}
                  >
                    <TeamAvatar name={name} logoUrl={avatar} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                        {name}
                      </Text>
                      <Text style={[styles.rowSub, { color: colors.muted }]} numberOfLines={1}>
                        {conv.conversationType === 'group'
                          ? `${conv.group?.memberCount || 0} members`
                          : conv.peer?.username
                            ? `@${conv.peer.username}`
                            : 'Direct chat'}
                      </Text>
                    </View>
                    {busy ? (
                      <ActivityIndicator size="small" color={colors.brand} />
                    ) : (
                      <Send size={16} color={colors.brand} />
                    )}
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '72%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  previewBox: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  previewText: {
    fontSize: 13,
    lineHeight: 18,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: 28,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
});

import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from "react-native";
import {
  Forward,
  Search,
  Send,
  Users,
  X,
  Image as ImageIcon,
  Video,
  Mic,
  MessageSquare,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../api/client";
import {
  messagesApi,
  type DirectConversationItem,
  type DirectMessageItem,
} from "../../services/messagesApi";
import { TeamAvatar } from "../home/TeamAvatar";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Reset state on open
  useEffect(() => {
    if (visible) {
      setQuery("");
      setSendingId(null);
      setSentId(null);
    }
  }, [visible]);

  const targets = useMemo(
    () => conversations.filter((c) => c.id !== excludeConversationId),
    [conversations, excludeConversationId],
  );

  const filteredTargets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return targets;
    return targets.filter((conv) => {
      const name =
        conv.conversationType === "group"
          ? conv.group?.name || ""
          : conv.peer?.name || "";
      const username =
        conv.conversationType === "group" ? "" : conv.peer?.username || "";
      return (
        name.toLowerCase().includes(q) || username.toLowerCase().includes(q)
      );
    });
  }, [targets, query]);

  const handleForward = async (conv: DirectConversationItem) => {
    if (!message || sendingId || sentId) return;
    setSendingId(conv.id);
    try {
      const safeType =
        message.messageType === "image" ||
        message.messageType === "video" ||
        message.messageType === "audio"
          ? message.messageType
          : "text";
      const fallbackText =
        message.text ||
        (message.messageType === "audio"
          ? "Voice note"
          : message.messageType === "video"
          ? "Video clip"
          : message.messageType === "image"
          ? "Photo"
          : "Forwarded message");
      await messagesApi.sendDirectMessage(conv.id, {
        messageType: safeType,
        text: fallbackText,
        mediaUrl: message.mediaUrl || undefined,
      });
      const label =
        conv.conversationType === "group"
          ? conv.group?.name || "Team"
          : conv.peer?.name || "Member";
      setSentId(conv.id);
      showToast(
        tr(`Forwarded to ${label}`, `${label} को फ़ॉरवर्ड हुआ`),
        "ok",
        2800,
      );
      onForwarded?.(conv.id);
      // Brief delay so user sees the check, then close
      setTimeout(() => {
        onClose();
      }, 450);
    } catch (err) {
      showToast(
        extractApiError(err, "Could not forward message."),
        "err",
        3500,
      );
      setSendingId(null);
    }
  };

  // Message preview helpers
  const msgType = message?.messageType || "text";
  const isMedia =
    msgType === "image" || msgType === "video" || msgType === "audio";

  const typeIcon =
    msgType === "image" ? (
      <ImageIcon size={16} color={colors.brand} />
    ) : msgType === "video" ? (
      <Video size={16} color={colors.brand} />
    ) : msgType === "audio" ? (
      <Mic size={16} color={colors.brand} />
    ) : (
      <MessageSquare size={16} color={colors.brand} />
    );

  const typeLabel =
    msgType === "image"
      ? tr("Photo", "फ़ोटो")
      : msgType === "video"
      ? tr("Video", "वीडियो")
      : msgType === "audio"
      ? tr("Voice note", "वॉइस नोट")
      : tr("Text", "टेक्स्ट");

  const previewText =
    message?.text ||
    (msgType === "image"
      ? tr("Photo", "फ़ोटो")
      : msgType === "video"
      ? tr("Video clip", "वीडियो क्लिप")
      : msgType === "audio"
      ? tr("Voice note", "वॉइस नोट")
      : tr("Message", "मैसेज"));

  const resultsCount = filteredTargets.length;
  const showNoFilterMatch =
    query.trim().length > 0 && resultsCount === 0 && targets.length > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[
          styles.overlay,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.65)" },
        ]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong || colors.border,
            },
          ]}
        >
          {/* Handle */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong || colors.border },
              ]}
            />
          </View>

          {/* Header — 3-column flex: fixed icon | flex text | fixed close */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View
              style={[styles.headerIcon, { backgroundColor: colors.brandSoft }]}
            >
              <Forward size={17} color={colors.brand} />
            </View>
            <View style={styles.headerTextWrap}>
              <Text
                style={[styles.title, { color: colors.text }]}
                numberOfLines={1}
              >
                {tr("Forward Message", "मैसेज फ़ॉरवर्ड करें")}
              </Text>
              <Text
                style={[styles.sub, { color: colors.muted }]}
                numberOfLines={1}
              >
                {tr("Choose a chat to send to", "भेजने के लिए चैट चुनें")}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceMuted },
              ]}
              hitSlop={10}
            >
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          {/* Message preview */}
          {message ? (
            <View
              style={[
                styles.previewCard,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.previewIconWrap,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                {typeIcon}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.previewTypeLabel, { color: colors.muted }]}
                >
                  {typeLabel}
                </Text>
                <Text
                  style={[styles.previewText, { color: colors.text }]}
                  numberOfLines={2}
                >
                  {previewText}
                </Text>
              </View>
              {isMedia && message.mediaUrl && msgType === "image" ? (
                <Image
                  source={{ uri: message.mediaUrl }}
                  style={[styles.previewThumb, { borderColor: colors.border }]}
                />
              ) : null}
            </View>
          ) : null}

          {/* Search */}
          {targets.length > 5 ? (
            <View
              style={[
                styles.searchWrap,
                {
                  backgroundColor: colors.inputBg || colors.bg,
                  borderColor: colors.border,
                },
              ]}
            >
              <Search size={16} color={colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={tr("Search chats...", "चैट खोजें...")}
                placeholderTextColor={colors.muted}
                autoCorrect={false}
                autoCapitalize="none"
                style={[styles.searchInput, { color: colors.text }]}
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery("")} hitSlop={8}>
                  <X size={14} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* Target list */}
          <ScrollView
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Empty overall */}
            {targets.length === 0 ? (
              <View style={styles.emptyState}>
                <View
                  style={[
                    styles.emptyIconWrap,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Users size={22} color={colors.muted} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {tr("No other chats", "कोई अन्य चैट नहीं")}
                </Text>
                <Text style={[styles.emptySub, { color: colors.muted }]}>
                  {tr(
                    "Start a new conversation to forward this message.",
                    "फ़ॉरवर्ड करने के लिए नई चैट शुरू करें।",
                  )}
                </Text>
              </View>
            ) : null}

            {/* No search matches */}
            {showNoFilterMatch ? (
              <View style={styles.emptyState}>
                <View
                  style={[
                    styles.emptyIconWrap,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Search size={22} color={colors.muted} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {tr("No chats found", "कोई चैट नहीं मिली")}
                </Text>
                <Text style={[styles.emptySub, { color: colors.muted }]}>
                  {tr("Try a different name.", "दूसरा नाम आज़माएं।")}
                </Text>
              </View>
            ) : null}

            {/* Target rows */}
            {filteredTargets.map((conv) => {
              const name =
                conv.conversationType === "group"
                  ? conv.group?.name || "Team Chat"
                  : conv.peer?.name || "Member";
              const avatar =
                conv.conversationType === "group"
                  ? conv.group?.avatarUrl
                  : conv.peer?.avatarUrl;
              const busy = sendingId === conv.id;
              const sent = sentId === conv.id;
              const disabled = Boolean(sendingId) || Boolean(sentId);

              return (
                <Pressable
                  key={conv.id}
                  disabled={disabled}
                  onPress={() => void handleForward(conv)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      backgroundColor: sent ? colors.brandSoft : colors.bg,
                      borderColor: sent ? colors.brand : colors.border,
                      opacity: disabled && !sent ? 0.5 : pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <TeamAvatar name={name} logoUrl={avatar} size={44} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Text
                        style={[styles.rowTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                      {conv.conversationType === "group" ? (
                        <View
                          style={[
                            styles.tag,
                            { backgroundColor: colors.surfaceMuted },
                          ]}
                        >
                          <Users size={9} color={colors.muted} />
                          <Text
                            style={[styles.tagText, { color: colors.muted }]}
                          >
                            {conv.group?.memberCount || 0}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text
                      style={[styles.rowSub, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {conv.conversationType === "group"
                        ? tr("Team chat", "टीम चैट")
                        : conv.peer?.username
                        ? `@${conv.peer.username}`
                        : tr("Direct chat", "डायरेक्ट चैट")}
                    </Text>
                  </View>

                  {/* Right action */}
                  {sent ? (
                    <View
                      style={[
                        styles.stateIcon,
                        { backgroundColor: colors.brand },
                      ]}
                    >
                      <Send size={14} color="#FFFFFF" />
                    </View>
                  ) : busy ? (
                    <ActivityIndicator size="small" color={colors.brand} />
                  ) : (
                    <View
                      style={[
                        styles.stateIcon,
                        { backgroundColor: colors.brandSoft },
                      ]}
                    >
                      <Send size={15} color={colors.brand} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Footer hint */}
          {targets.length > 0 ? (
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Text style={[styles.footerText, { color: colors.muted }]}>
                {query.trim().length > 0
                  ? tr(
                      `${resultsCount} ${
                        resultsCount === 1 ? "match" : "matches"
                      }`,
                      `${resultsCount} ${resultsCount === 1 ? "मैच" : "मैच"}`,
                    )
                  : tr(
                      `${targets.length} ${
                        targets.length === 1 ? "chat" : "chats"
                      } available`,
                      `${targets.length} ${
                        targets.length === 1 ? "चैट" : "चैट"
                      } उपलब्ध`,
                    )}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "82%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: "hidden",
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },

  /* Header — 3-column flex row, close button always inside */
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  sub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Preview */
  previewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  previewIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  previewTypeLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  previewText: {
    fontSize: 13.5,
    lineHeight: 18,
  },
  previewThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    flexShrink: 0,
  },

  /* Search */
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
    minWidth: 0,
  },

  /* List */
  list: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    paddingRight: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    flexShrink: 1,
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  tagText: {
    fontSize: 10,
    fontWeight: "700",
  },
  stateIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Empty */
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: "center",
    paddingHorizontal: 32,
    lineHeight: 18,
  },

  /* Footer */
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
  },
  footerText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
});

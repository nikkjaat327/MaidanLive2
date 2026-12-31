import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlertCircle,
  Check,
  MessageSquare,
  Search,
  Send,
  Share2,
  Users,
  X,
} from "lucide-react-native";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import {
  messagesApi,
  type DirectConversationItem,
  type DirectMessageType,
} from "../../services/messagesApi";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";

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
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [chats, setChats] = useState<DirectConversationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [sentMap, setSentMap] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Slide + drag
  const sheetH = Math.round(Dimensions.get("window").height * 0.82);
  const translateY = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible, translateY]);

  const dismissWithSlide = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      closingRef.current = false;
      onClose();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 100 || g.vy > 0.7) {
          dismissWithSlide();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            friction: 7,
            tension: 90,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  useEffect(() => {
    if (!visible || !user) {
      setChats([]);
      return;
    }
    setSearch("");
    setNote("");
    setSentMap({});
    setLoadError(null);
    let cancelled = false;
    setLoading(true);
    Promise.all([
      messagesApi.listConversations("inbox"),
      messagesApi
        .listConversations("groups")
        .catch(() => ({ conversations: [] })),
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
      .catch(() => {
        if (!cancelled) setLoadError("Could not load chats.");
      })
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
      const name =
        c.conversationType === "group"
          ? c.group?.name || ""
          : c.peer?.name || "";
      const uname = c.peer?.username || "";
      return name.toLowerCase().includes(q) || uname.toLowerCase().includes(q);
    });
  }, [chats, search]);

  const handleSendToChat = async (conv: DirectConversationItem) => {
    if (!payload || sentMap[conv.id] || busyId) return;
    triggerLightHaptic();
    setBusyId(conv.id);
    try {
      const msgText = [
        note.trim(),
        payload.textFallback || payload.title,
        payload.shareUrl,
      ]
        .filter(Boolean)
        .join("\n");
      await messagesApi.sendDirectMessage(conv.id, {
        messageType: "text",
        text: msgText,
      });
      setSentMap((prev) => ({ ...prev, [conv.id]: true }));
      onShared?.();
      showToast(tr("Sent to chat!", "चैट में भेज दिया गया!"), "ok", 2200);
    } catch {
      showToast(
        tr("Could not send message.", "मैसेज नहीं भेजा जा सका।"),
        "err",
        3000,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleNativeShare = async () => {
    if (!payload) return;
    triggerLightHaptic();
    try {
      const message = [payload.title, payload.subtitle, payload.shareUrl]
        .filter(Boolean)
        .join("\n");
      await Share.share({ title: payload.title, message });
      onShared?.();
    } catch {
      // Dismissed
    }
  };

  const emerald = (colors as any).emerald || "#059669";
  const emeraldSoft =
    (colors as any).emeraldSoft ||
    (isDark ? "rgba(5,150,105,0.14)" : "#ECFDF5");
  const danger = (colors as any).danger || "#DC2626";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
      statusBarTranslucent
    >
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.65)" },
        ]}
        onPress={dismissWithSlide}
      >
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetH,
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong || colors.border,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Handle + header (drag zone) */}
          <View {...panResponder.panHandlers}>
            <View style={styles.handleWrap}>
              <View
                style={[
                  styles.handle,
                  {
                    backgroundColor: colors.borderStrong || colors.border,
                  },
                ]}
              />
            </View>

            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View
                style={[
                  styles.headerIcon,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <Share2 size={18} color={colors.brand} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tr("Share", "शेयर करें")}
                </Text>
                {payload?.title ? (
                  <Text
                    style={[styles.sub, { color: colors.muted }]}
                    numberOfLines={1}
                  >
                    {payload.title}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={dismissWithSlide}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted },
                ]}
                hitSlop={10}
                accessibilityLabel="Close share"
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
          </View>

          {/* Body */}
          <View style={styles.body}>
            {user ? (
              <>
                {/* Search */}
                <View
                  style={[
                    styles.searchBox,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Search size={16} color={colors.muted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder={tr(
                      "Search chats or teams...",
                      "चैट या टीम खोजें...",
                    )}
                    placeholderTextColor={colors.muted}
                    autoCorrect={false}
                    autoCapitalize="none"
                    style={[styles.searchInput, { color: colors.text }]}
                  />
                  {search.length > 0 ? (
                    <Pressable onPress={() => setSearch("")} hitSlop={8}>
                      <X size={14} color={colors.muted} />
                    </Pressable>
                  ) : null}
                </View>

                {/* Optional note */}
                <View
                  style={[
                    styles.noteBox,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <MessageSquare
                    size={15}
                    color={colors.muted}
                    style={{ marginTop: 12 }}
                  />
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    placeholder={tr(
                      "Add a message (optional)...",
                      "एक संदेश जोड़ें (वैकल्पिक)...",
                    )}
                    placeholderTextColor={colors.muted}
                    multiline
                    style={[styles.noteInput, { color: colors.text }]}
                  />
                </View>

                {/* Chat list */}
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={styles.chatList}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {loading ? (
                    <View style={styles.center}>
                      <ActivityIndicator size="small" color={colors.brand} />
                      <Text style={[styles.emptyText, { color: colors.muted }]}>
                        {tr("Loading chats…", "चैट लोड हो रही हैं…")}
                      </Text>
                    </View>
                  ) : loadError ? (
                    <View style={styles.center}>
                      <View
                        style={[
                          styles.emptyIcon,
                          { backgroundColor: `${danger}20` },
                        ]}
                      >
                        <AlertCircle size={24} color={danger} />
                      </View>
                      <Text style={[styles.emptyTitle, { color: colors.text }]}>
                        {tr("Could not load chats", "चैट लोड नहीं हो सकीं")}
                      </Text>
                      <Text style={[styles.emptyText, { color: colors.muted }]}>
                        {loadError}
                      </Text>
                    </View>
                  ) : filtered.length === 0 ? (
                    <View style={styles.center}>
                      <View
                        style={[
                          styles.emptyIcon,
                          { backgroundColor: colors.surfaceMuted },
                        ]}
                      >
                        <Search size={24} color={colors.muted} />
                      </View>
                      <Text style={[styles.emptyTitle, { color: colors.text }]}>
                        {search.trim()
                          ? tr("No matches found", "कोई मैच नहीं मिला")
                          : tr("No chats yet", "अभी तक कोई चैट नहीं")}
                      </Text>
                      <Text style={[styles.emptyText, { color: colors.muted }]}>
                        {search.trim()
                          ? tr(
                              "Try a different name or username.",
                              "दूसरा नाम या username आज़माएं।",
                            )
                          : tr(
                              "Start a conversation first, then share here.",
                              "पहले बातचीत शुरू करें, फिर यहां शेयर करें।",
                            )}
                      </Text>
                    </View>
                  ) : (
                    filtered.map((conv) => {
                      const isGroup = conv.conversationType === "group";
                      const name = isGroup
                        ? conv.group?.name || "Team Chat"
                        : conv.peer?.name || "User";
                      const avatar = isGroup
                        ? conv.group?.avatarUrl
                        : conv.peer?.avatarUrl;
                      const isSent = Boolean(sentMap[conv.id]);
                      const isBusy = busyId === conv.id;
                      const disabled = isSent || isBusy || Boolean(busyId);

                      return (
                        <Pressable
                          key={conv.id}
                          onPress={() => void handleSendToChat(conv)}
                          disabled={disabled}
                          style={({ pressed }) => [
                            styles.chatRow,
                            {
                              backgroundColor: isSent ? emeraldSoft : colors.bg,
                              borderColor: isSent ? emerald : colors.border,
                              opacity:
                                disabled && !isSent ? 0.5 : pressed ? 0.75 : 1,
                            },
                          ]}
                          accessibilityLabel={`Send to ${name}`}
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
                                style={[
                                  styles.chatName,
                                  { color: colors.text },
                                ]}
                                numberOfLines={1}
                              >
                                {name}
                              </Text>
                              {isGroup ? (
                                <View
                                  style={[
                                    styles.groupTag,
                                    {
                                      backgroundColor: colors.surfaceMuted,
                                    },
                                  ]}
                                >
                                  <Users size={10} color={colors.muted} />
                                  <Text
                                    style={[
                                      styles.groupTagText,
                                      { color: colors.muted },
                                    ]}
                                  >
                                    {conv.group?.memberCount || 0}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                            <Text
                              style={[styles.chatSub, { color: colors.muted }]}
                              numberOfLines={1}
                            >
                              {isGroup
                                ? tr("Team chat", "टीम चैट")
                                : conv.peer?.username
                                ? `@${conv.peer.username}`
                                : tr("Direct chat", "डायरेक्ट चैट")}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.stateCircle,
                              {
                                backgroundColor: isSent
                                  ? emerald
                                  : colors.brandSoft,
                              },
                            ]}
                          >
                            {isBusy ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : isSent ? (
                              <Check
                                size={16}
                                color="#FFFFFF"
                                strokeWidth={3}
                              />
                            ) : (
                              <Send
                                size={15}
                                color={colors.brand}
                                strokeWidth={2.4}
                              />
                            )}
                          </View>
                        </Pressable>
                      );
                    })
                  )}
                </ScrollView>
              </>
            ) : null}

            {/* External share button */}
            <Pressable
              onPress={() => void handleNativeShare()}
              style={({ pressed }) => [
                styles.externalBtn,
                {
                  backgroundColor: colors.brandSoft,
                  borderColor: colors.brandBorder || colors.brand,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              accessibilityLabel="More share options"
            >
              <View
                style={[styles.externalIcon, { backgroundColor: colors.brand }]}
              >
                <Share2 size={15} color="#FFFFFF" strokeWidth={2.4} />
              </View>
              <Text
                style={[styles.externalBtnText, { color: colors.brand }]}
                numberOfLines={1}
              >
                {tr("More Share Options", "अन्य शेयर विकल्प")}
              </Text>
              <Text
                style={[styles.externalSubText, { color: colors.muted }]}
                numberOfLines={1}
              >
                WhatsApp, Copy, etc.
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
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
    width: 46,
    height: 5,
    borderRadius: 3,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  title: {
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: 0.1,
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

  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 10,
  },

  /* Search */
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 13,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },

  /* Note */
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
    minHeight: 46,
  },
  noteInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
    minHeight: 30,
    textAlignVertical: "top",
  },

  /* Chat list */
  chatList: {
    gap: 8,
    paddingTop: 4,
    paddingBottom: 4,
  },
  chatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    paddingRight: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  chatName: {
    fontSize: 14.5,
    fontWeight: "700",
    flexShrink: 1,
  },
  chatSub: {
    fontSize: 12,
    marginTop: 2,
  },
  groupTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  groupTagText: {
    fontSize: 10,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  stateCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Center states */
  center: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  emptyText: {
    fontSize: 12.5,
    textAlign: "center",
    paddingHorizontal: 24,
    lineHeight: 18,
  },

  /* External share */
  externalBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingLeft: 10,
  },
  externalIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  externalBtnText: {
    fontSize: 13.5,
    fontWeight: "800",
    flex: 1,
  },
  externalSubText: {
    fontSize: 11,
    fontWeight: "600",
  },
});

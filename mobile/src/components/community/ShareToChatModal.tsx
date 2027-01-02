import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Linking,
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
import * as Clipboard from "expo-clipboard";
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  PlusCircle,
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
  onAddToHuddle,
  isSaved,
  onToggleSave,
  downloading,
  downloadDisabled,
  onDownload,
}: {
  visible: boolean;
  payload: ShareToChatPayload | null;
  onClose: () => void;
  onShared?: () => void;
  onAddToHuddle?: () => void;
  isSaved?: boolean;
  onToggleSave?: () => void;
  downloading?: boolean;
  downloadDisabled?: boolean;
  onDownload?: () => void;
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
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sentMap, setSentMap] = useState<Record<string, boolean>>({});
  const [sendingBatch, setSendingBatch] = useState(false);

  const sheetH = Math.round(Dimensions.get("window").height * 0.84);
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
    setSelectedIds([]);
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

  const recentUsers = useMemo(
    () => filtered.filter((c) => c.conversationType !== "group"),
    [filtered],
  );
  const recentGroups = useMemo(
    () => filtered.filter((c) => c.conversationType === "group"),
    [filtered],
  );

  const toggleSelect = (convId: string) => {
    if (sentMap[convId] || sendingBatch) return;
    triggerLightHaptic();
    setSelectedIds((prev) =>
      prev.includes(convId)
        ? prev.filter((id) => id !== convId)
        : [...prev, convId],
    );
  };

  const handleBatchSend = async () => {
    if (!payload || selectedIds.length === 0 || sendingBatch) return;
    triggerLightHaptic();
    setSendingBatch(true);
    const msgText = [
      note.trim(),
      payload.textFallback || payload.title,
      payload.shareUrl,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      const results = await Promise.allSettled(
        selectedIds.map((convId) =>
          messagesApi.sendDirectMessage(convId, {
            messageType:
              payload.messageType === "shared_post" && payload.sharedPayload
                ? "shared_post"
                : "text",
            text: msgText,
            sharedPayload:
              payload.messageType === "shared_post"
                ? payload.sharedPayload
                : undefined,
          }),
        ),
      );
      let okCount = 0;
      const newlySent: Record<string, boolean> = {};
      results.forEach((res, idx) => {
        if (res.status === "fulfilled") {
          okCount += 1;
          newlySent[selectedIds[idx]] = true;
        }
      });
      if (okCount > 0) {
        setSentMap((prev) => ({ ...prev, ...newlySent }));
        setSelectedIds((prev) => prev.filter((id) => !newlySent[id]));
        setNote("");
        onShared?.();
        showToast(
          okCount === 1
            ? tr("Sent to chat!", "चैट में भेज दिया गया!")
            : tr(
                `Sent to ${okCount} chats!`,
                `${okCount} चैट में भेज दिया गया!`,
              ),
          "ok",
          2200,
        );
      } else {
        showToast(
          tr("Could not send message.", "मैसेज नहीं भेजा जा सका।"),
          "err",
          2800,
        );
      }
    } finally {
      setSendingBatch(false);
    }
  };

  const buildShareMessage = () =>
    [payload?.title, payload?.subtitle, payload?.shareUrl]
      .filter(Boolean)
      .join("\n");

  const handleCopyLink = async () => {
    if (!payload) return;
    triggerLightHaptic();
    const toCopy = payload.shareUrl || buildShareMessage();
    try {
      await Clipboard.setStringAsync(toCopy);
      showToast(tr("Link copied!", "लिंक कॉपी हो गया!"), "ok", 2000);
      onShared?.();
    } catch {
      showToast(tr("Could not copy link.", "कॉपी नहीं हो सका।"), "err", 2200);
    }
  };

  const handleNativeShare = async () => {
    if (!payload) return;
    triggerLightHaptic();
    try {
      await Share.share({ title: payload.title, message: buildShareMessage() });
      onShared?.();
    } catch {
      // Dismissed
    }
  };

  const handleSocialShare = async (
    target: "whatsapp" | "instagram" | "telegram" | "facebook",
  ) => {
    if (!payload) return;
    triggerLightHaptic();
    const text = buildShareMessage();
    const url = payload.shareUrl || "";
    try {
      if (target === "whatsapp") {
        const wa = `whatsapp://send?text=${encodeURIComponent(text)}`;
        const webWa = `https://wa.me/?text=${encodeURIComponent(text)}`;
        if (await Linking.canOpenURL(wa)) {
          await Linking.openURL(wa);
        } else {
          await Linking.openURL(webWa);
        }
      } else if (target === "telegram") {
        const tg = `https://t.me/share/url?url=${encodeURIComponent(
          url || "https://maidanlive.com",
        )}&text=${encodeURIComponent(payload.title || "")}`;
        await Linking.openURL(tg);
      } else if (target === "facebook") {
        const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
          url || "https://maidanlive.com",
        )}`;
        await Linking.openURL(fb);
      } else {
        // Instagram has no direct text deep-link; copy & open Instagram or fallback to native share
        if (url) await Clipboard.setStringAsync(url).catch(() => {});
        const ig = "instagram://app";
        if (await Linking.canOpenURL(ig)) {
          showToast(
            tr("Link copied — paste in Instagram!", "लिंक कॉपी हुआ — Instagram में पेस्ट करें!"),
            "ok",
            2500,
          );
          await Linking.openURL(ig);
        } else {
          await handleNativeShare();
          return;
        }
      }
      onShared?.();
    } catch {
      await handleNativeShare();
    }
  };

  const emerald = (colors as any).emerald || "#059669";
  const emeraldSoft =
    (colors as any).emeraldSoft ||
    (isDark ? "rgba(5,150,105,0.14)" : "#ECFDF5");
  const danger = (colors as any).danger || "#DC2626";
  const hasQuickActions = Boolean(onAddToHuddle || onToggleSave || onDownload);

  const renderChatRow = (conv: DirectConversationItem) => {
    const isGroup = conv.conversationType === "group";
    const name = isGroup
      ? conv.group?.name || "Team Chat"
      : conv.peer?.name || "User";
    const avatar = isGroup ? conv.group?.avatarUrl : conv.peer?.avatarUrl;
    const isSent = Boolean(sentMap[conv.id]);
    const isSelected = selectedIds.includes(conv.id);

    return (
      <Pressable
        key={conv.id}
        onPress={() => toggleSelect(conv.id)}
        disabled={isSent || sendingBatch}
        style={({ pressed }) => [
          styles.chatRow,
          {
            backgroundColor: isSent
              ? emeraldSoft
              : isSelected
                ? colors.brandSoft
                : colors.bg,
            borderColor: isSent
              ? emerald
              : isSelected
                ? colors.brand
                : colors.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <TeamAvatar name={name} logoUrl={avatar} size={40} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text
              style={[styles.chatName, { color: colors.text }]}
              numberOfLines={1}
            >
              {name}
            </Text>
            {isGroup ? (
              <View
                style={[
                  styles.groupTag,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Users size={10} color={colors.muted} />
                <Text style={[styles.groupTagText, { color: colors.muted }]}>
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
              ? tr("Group chat", "ग्रुप चैट")
              : conv.peer?.username
                ? `@${conv.peer.username}`
                : tr("Direct chat", "डायरेक्ट चैट")}
          </Text>
        </View>

        <View
          style={[
            styles.selectCircle,
            {
              backgroundColor: isSent
                ? emerald
                : isSelected
                  ? colors.brand
                  : "transparent",
              borderColor: isSent
                ? emerald
                : isSelected
                  ? colors.brand
                  : colors.borderStrong || colors.border,
            },
          ]}
        >
          {isSent || isSelected ? (
            <Check size={14} color="#FFFFFF" strokeWidth={3} />
          ) : null}
        </View>
      </Pressable>
    );
  };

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
        <Pressable onPress={() => {}}>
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
            {/* Drag Handle + Header */}
            <View {...panResponder.panHandlers}>
              <View style={styles.handleWrap}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: colors.borderStrong || colors.border },
                  ]}
                />
              </View>

              <View
                style={[styles.header, { borderBottomColor: colors.border }]}
              >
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

            <View style={styles.body}>
              {/* ROW 1: Add to Huddle · Save · Download */}
              {hasQuickActions ? (
                <View
                  style={[
                    styles.quickRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  {onAddToHuddle ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        onAddToHuddle();
                      }}
                      style={({ pressed }) => [
                        styles.quickTile,
                        { opacity: pressed ? 0.75 : 1 },
                      ]}
                    >
                      <View
                        style={[
                          styles.quickCircle,
                          {
                            backgroundColor: colors.brandSoft,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        <PlusCircle size={20} color={colors.brand} />
                      </View>
                      <Text
                        style={[styles.quickLabel, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {tr("Add to Huddle", "हडल में जोड़ें")}
                      </Text>
                    </Pressable>
                  ) : null}

                  {onToggleSave ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        onToggleSave();
                      }}
                      style={({ pressed }) => [
                        styles.quickTile,
                        { opacity: pressed ? 0.75 : 1 },
                      ]}
                    >
                      <View
                        style={[
                          styles.quickCircle,
                          {
                            backgroundColor: isSaved
                              ? colors.brandSoft
                              : colors.surfaceMuted,
                            borderColor: isSaved ? colors.brand : colors.border,
                          },
                        ]}
                      >
                        <Bookmark
                          size={20}
                          color={isSaved ? colors.brand : colors.text}
                          fill={isSaved ? colors.brand : "transparent"}
                        />
                      </View>
                      <Text
                        style={[styles.quickLabel, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {isSaved ? tr("Saved", "सेव्ड") : tr("Save", "सेव")}
                      </Text>
                    </Pressable>
                  ) : null}

                  {onDownload ? (
                    <Pressable
                      disabled={Boolean(downloading || downloadDisabled)}
                      onPress={() => {
                        triggerLightHaptic();
                        onDownload();
                      }}
                      style={({ pressed }) => [
                        styles.quickTile,
                        {
                          opacity: downloadDisabled
                            ? 0.45
                            : pressed
                              ? 0.75
                              : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.quickCircle,
                          {
                            backgroundColor: colors.surfaceMuted,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        {downloading ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.brand}
                          />
                        ) : (
                          <Download size={20} color={colors.text} />
                        )}
                      </View>
                      <Text
                        style={[styles.quickLabel, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {downloadDisabled
                          ? tr("Off", "बंद")
                          : downloading
                            ? tr("Saving…", "सेव हो रहा…")
                            : tr("Download", "डाउनलोड")}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {/* SECTION 2: In-App Recipients (Multi-select + Send) */}
              {user ? (
                <>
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
                        "Search people or groups...",
                        "लोग या ग्रुप खोजें...",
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

                  <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={styles.chatList}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                  >
                    {loading ? (
                      <View style={styles.center}>
                        <ActivityIndicator size="small" color={colors.brand} />
                        <Text
                          style={[styles.emptyText, { color: colors.muted }]}
                        >
                          {tr("Loading chats…", "चैट लोड हो रही हैं…")}
                        </Text>
                      </View>
                    ) : loadError ? (
                      <View style={styles.center}>
                        <AlertCircle size={24} color={danger} />
                        <Text
                          style={[styles.emptyText, { color: colors.muted }]}
                        >
                          {loadError}
                        </Text>
                      </View>
                    ) : filtered.length === 0 ? (
                      <View style={styles.center}>
                        <Text
                          style={[styles.emptyTitle, { color: colors.text }]}
                        >
                          {search.trim()
                            ? tr("No matches found", "कोई मैच नहीं मिला")
                            : tr("No chats yet", "अभी तक कोई चैट नहीं")}
                        </Text>
                      </View>
                    ) : (
                      <>
                        {recentUsers.length > 0 ? (
                          <View style={styles.sectionBlock}>
                            <Text
                              style={[
                                styles.sectionHeading,
                                { color: colors.muted },
                              ]}
                            >
                              {tr("Recent Chats", "हाल की चैट")}
                            </Text>
                            {recentUsers.map(renderChatRow)}
                          </View>
                        ) : null}
                        {recentGroups.length > 0 ? (
                          <View style={styles.sectionBlock}>
                            <Text
                              style={[
                                styles.sectionHeading,
                                { color: colors.muted },
                              ]}
                            >
                              {tr("Groups & Teams", "ग्रुप और टीम्स")}
                            </Text>
                            {recentGroups.map(renderChatRow)}
                          </View>
                        ) : null}
                      </>
                    )}
                  </ScrollView>

                  {selectedIds.length > 0 ? (
                    <View
                      style={[
                        styles.sendBar,
                        {
                          backgroundColor: colors.surfaceElevated || colors.bg,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <TextInput
                        value={note}
                        onChangeText={setNote}
                        placeholder={tr("Write a message...", "मैसेज लिखें...")}
                        placeholderTextColor={colors.muted}
                        style={[styles.noteInput, { color: colors.text }]}
                      />
                      <Pressable
                        disabled={sendingBatch}
                        onPress={() => void handleBatchSend()}
                        style={[
                          styles.batchSendBtn,
                          { backgroundColor: colors.brand },
                        ]}
                      >
                        {sendingBatch ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Send size={14} color="#FFFFFF" strokeWidth={2.5} />
                            <Text style={styles.batchSendText}>
                              Send ({selectedIds.length})
                            </Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  ) : null}
                </>
              ) : (
                <View style={styles.center}>
                  <Text style={[styles.emptyText, { color: colors.muted }]}>
                    {tr(
                      "Sign in to send directly to chats and groups.",
                      "चैट और ग्रुप में भेजने के लिए साइन इन करें।",
                    )}
                  </Text>
                </View>
              )}

              {/* SECTION 3: Social + Copy Link + Native Share */}
              <View
                style={[styles.socialWrap, { borderTopColor: colors.border }]}
              >
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.socialRow}
                >
                  {(
                    [
                      {
                        key: "whatsapp",
                        label: "WhatsApp",
                        bg: "#16A34A",
                        icon: <MessageCircle size={18} color="#FFFFFF" />,
                        onPress: () => void handleSocialShare("whatsapp"),
                      },
                      {
                        key: "instagram",
                        label: "Instagram",
                        bg: "#E1306C",
                        icon: <ExternalLink size={18} color="#FFFFFF" />,
                        onPress: () => void handleSocialShare("instagram"),
                      },
                      {
                        key: "telegram",
                        label: "Telegram",
                        bg: "#0284C7",
                        icon: <Send size={17} color="#FFFFFF" />,
                        onPress: () => void handleSocialShare("telegram"),
                      },
                      {
                        key: "facebook",
                        label: "Facebook",
                        bg: "#2563EB",
                        icon: <Share2 size={17} color="#FFFFFF" />,
                        onPress: () => void handleSocialShare("facebook"),
                      },
                      {
                        key: "copy",
                        label: tr("Copy Link", "कॉपी लिंक"),
                        bg: colors.surfaceMuted,
                        icon: <Copy size={17} color={colors.text} />,
                        onPress: () => void handleCopyLink(),
                      },
                      {
                        key: "more",
                        label: tr("More", "अन्य"),
                        bg: colors.brand,
                        icon: <Share2 size={17} color="#FFFFFF" />,
                        onPress: () => void handleNativeShare(),
                      },
                    ] as const
                  ).map((item) => (
                    <Pressable
                      key={item.key}
                      onPress={item.onPress}
                      style={({ pressed }) => [
                        styles.socialItem,
                        { opacity: pressed ? 0.72 : 1 },
                      ]}
                    >
                      <View
                        style={[
                          styles.socialCircle,
                          { backgroundColor: item.bg },
                        ]}
                      >
                        {item.icon}
                      </View>
                      <Text
                        style={[styles.socialLabel, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>
          </Animated.View>
        </Pressable>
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
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
  },
  sub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
    gap: 10,
  },
  quickRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  quickTile: {
    alignItems: "center",
    gap: 6,
    minWidth: 84,
  },
  quickCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  chatList: {
    gap: 10,
    paddingBottom: 6,
  },
  sectionBlock: {
    gap: 7,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 2,
  },
  chatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 9,
    paddingRight: 12,
    borderRadius: 13,
    borderWidth: 1.5,
  },
  chatName: {
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1,
  },
  chatSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  groupTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  groupTagText: {
    fontSize: 10,
    fontWeight: "800",
  },
  selectCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  noteInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  batchSendBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  batchSendText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
  },
  center: {
    alignItems: "center",
    paddingVertical: 26,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  emptyText: {
    fontSize: 12.5,
    textAlign: "center",
    paddingHorizontal: 18,
  },
  socialWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  socialRow: {
    gap: 16,
    paddingHorizontal: 4,
  },
  socialItem: {
    alignItems: "center",
    gap: 6,
    width: 62,
  },
  socialCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  socialLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
});

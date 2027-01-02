import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  AlertCircle,
  ChevronRight,
  Eye,
  MessageCircle,
  RefreshCw,
  Users,
  X,
} from "lucide-react-native";
import { router } from "expo-router";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { extractApiError } from "../../api/client";
import {
  communityApi,
  type HuddleActivityResponse,
  type HuddleViewerItem,
} from "../../services/communityApi";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";

function formatAgo(iso?: string): string {
  if (!iso) return "";
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (Number.isNaN(diffMin) || diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function HuddleViewersModal({
  visible,
  huddleId,
  viewsCount,
  onClose,
}: {
  visible: boolean;
  huddleId: string | null;
  viewsCount: number;
  onClose: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const [viewers, setViewers] = useState<HuddleViewerItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"viewers" | "activity">("viewers");
  const [activity, setActivity] = useState<HuddleActivityResponse | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);

  // Animation + drag
  const sheetH = Math.round(Dimensions.get("window").height * 0.62);
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible, translateY]);

  const dismissWithSlide = () => {
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onClose());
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

  const loadViewers = () => {
    if (!huddleId) return;
    let active = true;
    setLoading(true);
    setError(null);
    communityApi
      .listHuddleViewers(huddleId)
      .then((list) => {
        if (active) setViewers(list);
      })
      .catch((err) => {
        if (active)
          setError(extractApiError(err, "Could not load viewers list."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  };

  const loadActivity = () => {
    if (!huddleId) return;
    setActivityLoading(true);
    communityApi
      .getHuddleActivity(huddleId)
      .then((res) => setActivity(res))
      .catch(() => setActivity(null))
      .finally(() => setActivityLoading(false));
  };

  useEffect(() => {
    if (!visible || !huddleId) return;
    setTab("viewers");
    setActivity(null);
    return loadViewers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, huddleId]);

  const handleOpenProfile = (id: string) => {
    triggerLightHaptic();
    onClose();
    router.push(`/users/${encodeURIComponent(id)}` as never);
  };

  const handleReplyInDm = (userId: string) => {
    triggerLightHaptic();
    onClose();
    router.push(`/messages?userId=${encodeURIComponent(userId)}` as never);
  };

  const totalCount = Math.max(viewsCount, viewers.length);
  const danger = (colors as any).danger || (isDark ? "#FCA5A5" : "#DC2626");
  const dangerSoft =
    (colors as any).dangerSoft || (isDark ? "rgba(220,38,38,0.14)" : "#FEF2F2");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
    >
      <Pressable
        style={[
          styles.overlay,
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
          {/* Handle + header drag zone */}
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
                <Eye size={18} color={colors.brand} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tr("Viewers", "दर्शक")}
                </Text>
                <Text
                  style={[styles.sub, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {totalCount}{" "}
                  {totalCount === 1
                    ? tr("person viewed", "व्यक्ति ने देखा")
                    : tr("people viewed", "लोगों ने देखा")}
                </Text>
              </View>
              <Pressable
                onPress={dismissWithSlide}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted },
                ]}
                hitSlop={10}
                accessibilityLabel="Close viewers list"
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
            <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
              <Pressable
                onPress={() => setTab("viewers")}
                style={[
                  styles.tabBtn,
                  tab === "viewers" && { backgroundColor: colors.brand },
                ]}
              >
                <Users size={13} color={tab === "viewers" ? "#FFFFFF" : colors.muted} />
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: tab === "viewers" ? "#FFFFFF" : colors.text },
                  ]}
                >
                  {tr("Viewers", "दर्शक")} ({totalCount})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setTab("activity");
                  if (!activity && !activityLoading) loadActivity();
                }}
                style={[
                  styles.tabBtn,
                  tab === "activity" && { backgroundColor: colors.brand },
                ]}
              >
                <MessageCircle size={13} color={tab === "activity" ? "#FFFFFF" : colors.muted} />
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: tab === "activity" ? "#FFFFFF" : colors.text },
                  ]}
                >
                  {tr("Replies & Reactions", "जवाब और रिएक्शन")}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Body */}
          {tab === "activity" ? (
            activityLoading ? (
              <View style={styles.center}>
                <ActivityIndicator size="small" color={colors.brand} />
              </View>
            ) : !activity || (activity.totalReactions === 0 && activity.totalReplies === 0) ? (
              <View style={styles.center}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceMuted }]}>
                  <MessageCircle size={26} color={colors.muted} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {tr("No replies or reactions yet", "अभी कोई जवाब या रिएक्शन नहीं")}
                </Text>
              </View>
            ) : (
              <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
                {activity.emojiSummary.length > 0 ? (
                  <View style={styles.emojiSummaryRow}>
                    {activity.emojiSummary.map((es) => (
                      <View
                        key={es.emoji}
                        style={[
                          styles.emojiPill,
                          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                        ]}
                      >
                        <Text style={styles.emojiChar}>{es.emoji}</Text>
                        <Text style={[styles.emojiCount, { color: colors.text }]}>{es.count}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {activity.replies.length > 0 ? (
                  <Text style={[styles.sectionHead, { color: colors.muted }]}>
                    {tr("REPLIES", "जवाब")} ({activity.replies.length})
                  </Text>
                ) : null}
                {activity.replies.map((rep) => (
                  <View
                    key={rep.id}
                    style={[
                      styles.row,
                      { backgroundColor: colors.bg, borderColor: colors.border },
                    ]}
                  >
                    <TeamAvatar name={rep.user.name} logoUrl={rep.user.avatarUrl} size={40} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                        {rep.user.name}
                      </Text>
                      <Text style={[styles.rowSub, { color: colors.text }]}>{rep.text}</Text>
                      <Text style={[styles.rowTime, { color: colors.muted }]}>
                        {formatAgo(rep.createdAt)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleReplyInDm(rep.user.id)}
                      style={[styles.dmBtn, { backgroundColor: colors.brand }]}
                    >
                      <Text style={styles.dmBtnText}>{tr("DM", "DM")}</Text>
                    </Pressable>
                  </View>
                ))}

                {activity.reactions.length > 0 ? (
                  <Text style={[styles.sectionHead, { color: colors.muted }]}>
                    {tr("REACTIONS", "रिएक्शन")} ({activity.reactions.length})
                  </Text>
                ) : null}
                {activity.reactions.map((rx) => (
                  <Pressable
                    key={`${rx.user.id}-${rx.emoji}`}
                    onPress={() => handleOpenProfile(rx.user.id)}
                    style={[
                      styles.row,
                      { backgroundColor: colors.bg, borderColor: colors.border },
                    ]}
                  >
                    <TeamAvatar name={rx.user.name} logoUrl={rx.user.avatarUrl} size={36} />
                    <Text style={[styles.name, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                      {rx.user.name}
                    </Text>
                    <Text style={{ fontSize: 18 }}>{rx.emoji}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )
          ) : loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.brand} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {tr("Loading viewers…", "दर्शक लोड हो रहे हैं…")}
              </Text>
            </View>
          ) : error ? (
            <View style={styles.center}>
              <View style={[styles.emptyIcon, { backgroundColor: dangerSoft }]}>
                <AlertCircle size={26} color={danger} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {tr("Could not load viewers", "दर्शक लोड नहीं हो सके")}
              </Text>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {error}
              </Text>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  loadViewers();
                }}
                style={({ pressed }) => [
                  styles.retryBtn,
                  {
                    backgroundColor: colors.brand,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <RefreshCw size={14} color="#FFFFFF" />
                <Text style={styles.retryBtnText}>
                  {tr("Try again", "फिर कोशिश करें")}
                </Text>
              </Pressable>
            </View>
          ) : viewers.length === 0 ? (
            <View style={styles.center}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Users size={26} color={colors.muted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {tr("No views yet", "अभी तक कोई व्यू नहीं")}
              </Text>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {tr(
                  "When people view this Huddle, they will appear here.",
                  "जब लोग यह हडल देखेंगे, वे यहां दिखेंगे।",
                )}
              </Text>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            >
              {viewers.map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() => handleOpenProfile(v.id)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      backgroundColor: pressed
                        ? colors.surfaceMuted
                        : colors.bg,
                      borderColor: colors.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                  accessibilityLabel={`View ${v.name}'s profile`}
                >
                  <TeamAvatar name={v.name} logoUrl={v.avatarUrl} size={44} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[styles.name, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {v.name}
                    </Text>
                    <Text
                      style={[styles.rowSub, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {v.username ? `@${v.username}` : ""}
                      {v.username && v.viewedAt ? " · " : ""}
                      {v.viewedAt ? formatAgo(v.viewedAt) : ""}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.muted} />
                </Pressable>
              ))}
            </ScrollView>
          )}
        </Animated.View>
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

  /* Header */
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

  /* Center states */
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 8,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyText: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    marginTop: 6,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },

  /* List */
  list: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 20,
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  rowTime: {
    fontSize: 10.5,
    marginTop: 2,
  },
  tabBar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emojiSummaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 4,
  },
  emojiPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  emojiChar: {
    fontSize: 14,
  },
  emojiCount: {
    fontSize: 12,
    fontWeight: "800",
  },
  sectionHead: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginTop: 6,
    marginHorizontal: 2,
  },
  dmBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  dmBtnText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "800",
  },
});

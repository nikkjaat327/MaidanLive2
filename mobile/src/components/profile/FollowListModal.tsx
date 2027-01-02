import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { UserMinus, Users, X } from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../api/client";
import {
  communityApi,
  type FollowUserItem,
} from "../../services/communityApi";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";

export function FollowListModal({
  mode,
  userId,
  currentUserId,
  isSelf = false,
  onClose,
  onCountDelta,
}: {
  mode: "followers" | "following" | null;
  userId: string;
  currentUserId?: string;
  isSelf?: boolean;
  onClose: () => void;
  onCountDelta?: (field: "followers" | "following", delta: number) => void;
}) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [items, setItems] = useState<FollowUserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!mode || !userId) return;
    setLoading(true);
    try {
      const list =
        mode === "followers"
          ? await communityApi.listFollowers(userId)
          : await communityApi.listFollowing(userId);
      setItems(list);
    } catch (err) {
      setItems([]);
      showToast(
        extractApiError(
          err,
          mode === "followers"
            ? tr("Unable to load followers.", "फ़ॉलोअर्स लोड नहीं हो सके।")
            : tr("Unable to load following.", "फ़ॉलोइंग लोड नहीं हो सकी।"),
        ),
        "err",
        3000,
      );
    } finally {
      setLoading(false);
    }
  }, [mode, userId, showToast, tr]);

  useEffect(() => {
    if (mode && userId) {
      void load();
    } else {
      setItems([]);
    }
  }, [mode, userId, load]);

  const handleToggleFollow = async (target: FollowUserItem) => {
    if (!currentUserId) {
      onClose();
      router.push("/login");
      return;
    }
    const wasFollowing =
      target.followStatus === "ACCEPTED" || Boolean(target.isFollowedByMe);
    triggerLightHaptic();
    setBusyId(target.id);
    try {
      const res = await communityApi.toggleFollowUser(target.id);
      const isNowFollowing = res.followStatus === "ACCEPTED";
      setItems((prev) =>
        prev.map((u) =>
          u.id === target.id
            ? {
                ...u,
                followStatus: res.followStatus,
                isFollowedByMe: isNowFollowing,
                followsMe: res.followsMe ?? u.followsMe,
              }
            : u,
        ),
      );
      if (isSelf && mode === "following" && wasFollowing !== isNowFollowing) {
        onCountDelta?.("following", isNowFollowing ? 1 : -1);
      }
    } catch (err) {
      showToast(
        extractApiError(err, "Unable to update follow status."),
        "err",
        3000,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFollower = async (target: FollowUserItem) => {
    if (!isSelf) return;
    triggerLightHaptic();
    setRemoveId(target.id);
    try {
      await communityApi.removeFollower(target.id);
      setItems((prev) => prev.filter((u) => u.id !== target.id));
      onCountDelta?.("followers", -1);
      showToast(
        tr(
          `Removed ${target.username ? `@${target.username}` : target.name}.`,
          `${target.username ? `@${target.username}` : target.name} को हटा दिया गया।`,
        ),
        "ok",
        2400,
      );
    } catch (err) {
      showToast(extractApiError(err, "Unable to remove follower."), "err", 3000);
    } finally {
      setRemoveId(null);
    }
  };

  return (
    <Modal
      visible={Boolean(mode)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: isDark ? "#111827" : colors.surface,
              borderColor: isDark ? "rgba(255,255,255,0.10)" : colors.border,
            },
          ]}
          onPress={() => {}}
        >
          <View
            style={[
              styles.header,
              {
                borderBottomColor: isDark
                  ? "rgba(255,255,255,0.08)"
                  : colors.border,
              },
            ]}
          >
            <Text style={[styles.title, { color: colors.text }]}>
              {mode === "followers"
                ? tr("Followers", "फ़ॉलोअर्स")
                : tr("Following", "फ़ॉलोइंग")}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : items.length === 0 ? (
            <View style={styles.center}>
              <Users size={26} color={colors.muted} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {mode === "followers"
                  ? tr("No followers yet.", "अभी कोई फ़ॉलोअर नहीं है।")
                  : tr("Not following anyone yet.", "अभी किसी को फ़ॉलो नहीं कर रहे।")}
              </Text>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 420 }}>
              {items.map((item) => {
                const isSelfItem = currentUserId === item.id;
                const isFollowing =
                  item.followStatus === "ACCEPTED" ||
                  Boolean(item.isFollowedByMe);
                const isPending = item.followStatus === "PENDING";
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.row,
                      {
                        borderBottomColor: isDark
                          ? "rgba(255,255,255,0.06)"
                          : colors.border,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        onClose();
                        if (isSelfItem) {
                          router.push("/(tabs)/profile" as never);
                        } else {
                          router.push(
                            `/users/${encodeURIComponent(item.username || item.id)}`,
                          );
                        }
                      }}
                      style={styles.rowLeft}
                    >
                      <TeamAvatar
                        name={item.name}
                        logoUrl={item.avatarUrl}
                        size={42}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.rowName, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <Text
                          style={[styles.rowSub, { color: colors.muted }]}
                          numberOfLines={1}
                        >
                          {item.username
                            ? `@${item.username}`
                            : item.city || item.favoriteSport || ""}
                        </Text>
                      </View>
                    </Pressable>

                    <View style={styles.rowActions}>
                      {isSelf && mode === "followers" ? (
                        <Pressable
                          disabled={removeId === item.id}
                          onPress={() => void handleRemoveFollower(item)}
                          style={[
                            styles.removeBtn,
                            {
                              borderColor: isDark
                                ? "rgba(239,68,68,0.35)"
                                : "rgba(239,68,68,0.28)",
                            },
                          ]}
                        >
                          <UserMinus size={14} color="#EF4444" />
                        </Pressable>
                      ) : null}

                      {!isSelfItem ? (
                        <Pressable
                          disabled={busyId === item.id}
                          onPress={() => void handleToggleFollow(item)}
                          style={[
                            styles.followBtn,
                            {
                              backgroundColor: isFollowing
                                ? isDark
                                  ? "rgba(255,255,255,0.10)"
                                  : colors.surfaceMuted
                                : isPending
                                  ? isDark
                                    ? "rgba(245,158,11,0.16)"
                                    : "rgba(245,158,11,0.12)"
                                  : "#0095F6",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.followBtnText,
                              {
                                color: isFollowing
                                  ? colors.text
                                  : isPending
                                    ? "#F59E0B"
                                    : "#FFFFFF",
                              },
                            ]}
                          >
                            {isFollowing
                              ? tr("Following", "फ़ॉलोइंग")
                              : isPending
                                ? tr("Requested", "अनुरोधित")
                                : tr("Follow", "फ़ॉलो")}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.58)",
    justifyContent: "flex-end",
  },
  card: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
  },
  center: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  rowLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    minWidth: 0,
  },
  rowName: {
    fontSize: 14,
    fontWeight: "700",
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  rowActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  followBtn: {
    paddingHorizontal: 13,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  followBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
});

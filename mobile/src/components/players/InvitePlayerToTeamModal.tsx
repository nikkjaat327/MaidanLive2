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
  Check,
  ChevronRight,
  Send,
  UserPlus,
  Users,
  X,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { customerApi, extractApiError } from "../../api/client";
import { teamsApi, type MyTeamItem } from "../../services/teamsApi";
import { TeamAvatar } from "../home/TeamAvatar";
import { useSingleActiveForm } from "../../utils/formManager";
import { triggerLightHaptic } from "../../utils/haptics";

export function InvitePlayerToTeamModal({
  visible,
  playerName,
  targetUserId,
  uniquePlayerId,
  onClose,
}: {
  visible: boolean;
  playerName: string;
  targetUserId?: string | null;
  uniquePlayerId?: string | null;
  onClose: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();
  useSingleActiveForm("invite-player", visible, onClose);

  const [teams, setTeams] = useState<MyTeamItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);

  // Sheet animation
  const sheetH = Math.round(Dimensions.get("window").height * 0.72);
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
    if (!visible || !user) return;
    setLoading(true);
    setSentId(null);
    teamsApi
      .getMyTeams()
      .then((res) => {
        const manageable = (res.teams || []).filter((t) =>
          ["CAPTAIN", "VICE_CAPTAIN", "MANAGER", "OWNER", "COACH"].includes(
            String(t.myRoleInTeam || "").toUpperCase(),
          ),
        );
        setTeams(manageable);
      })
      .catch(() => setTeams([]))
      .finally(() => setLoading(false));
  }, [visible, user]);

  const handleInvite = async (team: MyTeamItem) => {
    if (!targetUserId && !uniquePlayerId) {
      showToast(
        "Player account identifier unavailable for direct invite.",
        "err",
        3500,
      );
      return;
    }
    triggerLightHaptic();
    setSendingId(team.id);
    try {
      await customerApi.post(`/teams/${encodeURIComponent(team.id)}/invites`, {
        inviteType: "DIRECT_USER",
        ...(targetUserId ? { targetUserId } : {}),
        ...(uniquePlayerId ? { uniquePlayerId } : {}),
      });
      setSentId(team.id);
      showToast(`Invited ${playerName} to ${team.name}!`, "ok", 3200);
      // Brief delay so user sees confirmation
      setTimeout(() => {
        onClose();
      }, 450);
    } catch (err) {
      showToast(
        extractApiError(err, "Could not send team invitation."),
        "err",
        3800,
      );
      setSendingId(null);
    } finally {
      setSendingId(null);
    }
  };

  const emerald = (colors as any).emerald || "#059669";
  const emeraldSoft =
    (colors as any).emeraldSoft ||
    (isDark ? "rgba(5,150,105,0.14)" : "#ECFDF5");

  const hasTarget = Boolean(targetUserId || uniquePlayerId);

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
                <UserPlus size={18} color={colors.brand} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Invite to Team
                </Text>
                <Text
                  style={[styles.subtitle, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  Invite {playerName} to one of your squads
                </Text>
              </View>
              <Pressable
                onPress={dismissWithSlide}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted },
                ]}
                hitSlop={10}
                accessibilityLabel="Close"
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
          </View>

          {/* Player identity strip */}
          <View
            style={[
              styles.playerStrip,
              {
                backgroundColor: colors.surfaceMuted,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <TeamAvatar name={playerName} size={32} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={[styles.playerName, { color: colors.text }]}
                numberOfLines={1}
              >
                {playerName}
              </Text>
              {uniquePlayerId ? (
                <Text
                  style={[styles.playerId, { color: colors.brand }]}
                  numberOfLines={1}
                >
                  {uniquePlayerId}
                </Text>
              ) : (
                <Text
                  style={[styles.playerId, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  Player
                </Text>
              )}
            </View>
          </View>

          {/* Body */}
          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.brand} />
              <Text style={[styles.centerText, { color: colors.muted }]}>
                Loading your teams…
              </Text>
            </View>
          ) : teams.length === 0 ? (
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
                No manageable teams
              </Text>
              <Text style={[styles.emptySub, { color: colors.muted }]}>
                Only Captains, Coaches, or Managers can invite players to a
                squad.
              </Text>
            </View>
          ) : !hasTarget ? (
            <View style={styles.center}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <UserPlus size={26} color={colors.muted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Player unavailable
              </Text>
              <Text style={[styles.emptySub, { color: colors.muted }]}>
                This player hasn't activated their account yet, so they can't be
                invited directly.
              </Text>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            >
              {teams.map((t) => {
                const sending = sendingId === t.id;
                const sent = sentId === t.id;
                const disabled = Boolean(sendingId) || Boolean(sentId);

                return (
                  <Pressable
                    key={t.id}
                    disabled={disabled}
                    onPress={() => void handleInvite(t)}
                    style={({ pressed }) => [
                      styles.row,
                      {
                        backgroundColor: sent ? emeraldSoft : colors.bg,
                        borderColor: sent ? emerald : colors.border,
                        opacity: disabled && !sent ? 0.5 : pressed ? 0.85 : 1,
                      },
                    ]}
                    accessibilityLabel={`Invite to ${t.name}`}
                  >
                    <TeamAvatar name={t.name} logoUrl={t.logoUrl} size={46} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={[styles.teamName, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {t.name}
                      </Text>
                      <View style={styles.metaRow}>
                        <Text
                          style={[styles.teamSub, { color: colors.muted }]}
                          numberOfLines={1}
                        >
                          {t.sportType || "Squad"}
                        </Text>
                        {t.myRoleInTeam ? (
                          <View
                            style={[
                              styles.roleBadge,
                              { backgroundColor: colors.surfaceMuted },
                            ]}
                          >
                            <Text
                              style={[styles.roleText, { color: colors.muted }]}
                              numberOfLines={1}
                            >
                              {String(t.myRoleInTeam).replace(/_/g, " ")}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    {/* Right action */}
                    {sent ? (
                      <View
                        style={[
                          styles.stateCircle,
                          { backgroundColor: emerald },
                        ]}
                      >
                        <Check size={16} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    ) : sending ? (
                      <View
                        style={[
                          styles.stateCircle,
                          { backgroundColor: colors.brandSoft },
                        ]}
                      >
                        <ActivityIndicator size="small" color={colors.brand} />
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.stateCircle,
                          { backgroundColor: colors.brandSoft },
                        ]}
                      >
                        <Send
                          size={16}
                          color={colors.brand}
                          strokeWidth={2.4}
                        />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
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
  subtitle: {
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

  /* Player strip */
  playerStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  playerName: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  playerId: {
    fontSize: 11.5,
    fontWeight: "700",
    marginTop: 2,
    fontFamily: "monospace",
    letterSpacing: 0.3,
  },

  /* Center states */
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  centerText: {
    fontSize: 12.5,
    fontWeight: "600",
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
    fontSize: 15.5,
    fontWeight: "800",
    textAlign: "center",
  },
  emptySub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    paddingHorizontal: 8,
  },

  /* List */
  list: {
    padding: 16,
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 11,
    paddingRight: 12,
    borderRadius: 15,
    borderWidth: 1.5,
  },
  teamName: {
    fontSize: 14.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  teamSub: {
    fontSize: 12,
    fontWeight: "600",
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  roleText: {
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  stateCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});

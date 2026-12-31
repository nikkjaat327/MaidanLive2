import { useEffect, useState, useMemo, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MessageCircle, Send, X } from "lucide-react-native";
import { reelsApi } from "../../services/reelsApi";
import { extractApiError, getStoredToken } from "../../api/client";
import { ReelCommentItem, ReelItem } from "../../types/models";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../theme/themedPalette";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";

interface ReelCommentsSheetProps {
  reel: ReelItem | null;
  onClose: () => void;
  onCommentsCountChange: (reelId: string, nextCount: number) => void;
}

function formatAgo(iso?: string | null): string {
  if (!iso) return "";
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (Number.isNaN(diffMin) || diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function ReelCommentsSheet({
  reel,
  onClose,
  onCommentsCountChange,
}: ReelCommentsSheetProps) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();

  const [comments, setComments] = useState<ReelCommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  // Sheet animation
  const sheetH = Math.round(Dimensions.get("window").height * 0.78);
  const translateY = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    if (reel) translateY.setValue(0);
  }, [reel, translateY]);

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
    if (!reel) return;
    setLoading(true);
    setError(null);
    setDraft("");
    void getStoredToken().then((tok) => setSignedIn(Boolean(tok)));
    reelsApi
      .listComments(reel.id)
      .then((list) => setComments(list))
      .catch((err) =>
        setError(extractApiError(err, "Could not load comments.")),
      )
      .finally(() => setLoading(false));
  }, [reel]);

  const handleSubmit = async () => {
    if (!reel || !draft.trim() || submitting) return;
    if (!signedIn) {
      setError("Sign in from the Profile tab to post a comment.");
      return;
    }
    triggerLightHaptic();
    setSubmitting(true);
    setError(null);
    try {
      const res = await reelsApi.addComment(reel.id, draft.trim());
      setComments((prev) => [res.comment, ...prev]);
      setDraft("");
      onCommentsCountChange(reel.id, res.commentsCount);
    } catch (err) {
      setError(extractApiError(err, "Could not post comment."));
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = Boolean(draft.trim()) && !submitting && signedIn;
  const commentCount = comments.length || reel?.commentsCount || 0;

  return (
    <Modal
      visible={Boolean(reel)}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
      statusBarTranslucent
    >
      <Pressable
        style={[
          styles.overlay,
          { backgroundColor: COLORS.overlay || "rgba(2,6,23,0.72)" },
        ]}
        onPress={dismissWithSlide}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetWrap}
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                height: sheetH,
                backgroundColor: COLORS.surface,
                borderColor: COLORS.borderStrong,
                transform: [{ translateY }],
              },
            ]}
          >
            {/* Handle + header (drag zone) */}
            <View {...panResponder.panHandlers} style={styles.headerZone}>
              <View style={styles.handleWrap}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: COLORS.borderStrong },
                  ]}
                />
              </View>

              <View style={styles.header}>
                <View
                  style={[
                    styles.headerIcon,
                    { backgroundColor: COLORS.brandSoft },
                  ]}
                >
                  <MessageCircle
                    size={18}
                    color={COLORS.brand}
                    strokeWidth={2.2}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.title} numberOfLines={1}>
                    Comments
                  </Text>
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {commentCount} {commentCount === 1 ? "comment" : "comments"}
                  </Text>
                </View>
                <Pressable
                  onPress={dismissWithSlide}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: COLORS.surfaceMuted },
                  ]}
                  hitSlop={10}
                  accessibilityLabel="Close comments"
                >
                  <X size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>
            </View>

            {error ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: COLORS.liveSoft,
                    borderColor: COLORS.live,
                  },
                ]}
              >
                <Text style={styles.errorBannerText} numberOfLines={2}>
                  {error}
                </Text>
              </View>
            ) : null}

            {/* SCROLLABLE LIST */}
            {loading ? (
              <View style={styles.center}>
                <ActivityIndicator size="small" color={COLORS.brand} />
                <Text style={styles.centerText}>Loading comments…</Text>
              </View>
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(item) => item.id}
                style={styles.list}
                contentContainerStyle={
                  comments.length === 0
                    ? styles.listContentEmpty
                    : styles.listContent
                }
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
                ListEmptyComponent={
                  <View style={styles.emptyBox}>
                    <View
                      style={[
                        styles.emptyIcon,
                        { backgroundColor: COLORS.surfaceMuted },
                      ]}
                    >
                      <MessageCircle
                        size={24}
                        color={COLORS.textMuted}
                        strokeWidth={2.2}
                      />
                    </View>
                    <Text style={styles.emptyTitle}>No comments yet</Text>
                    <Text style={styles.emptyText}>
                      Be the first to share feedback or cheer them on.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => (
                  <View style={styles.commentRow}>
                    <TeamAvatar
                      name={item.user?.name || "User"}
                      logoUrl={item.user?.avatarUrl}
                      size={36}
                    />
                    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                      <View style={styles.commentMeta}>
                        <Text style={styles.authorName} numberOfLines={1}>
                          {item.user?.username
                            ? `@${item.user.username}`
                            : item.user?.name || "Member"}
                        </Text>
                        {item.commentKind === "COACH_FEEDBACK" ? (
                          <View
                            style={[
                              styles.coachBadge,
                              { backgroundColor: COLORS.brandSoft },
                            ]}
                          >
                            <Text style={styles.coachBadgeText}>COACH</Text>
                          </View>
                        ) : null}
                        {item.createdAt ? (
                          <Text style={styles.commentTime} numberOfLines={1}>
                            · {formatAgo(item.createdAt)}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={styles.commentText}>{item.text}</Text>
                    </View>
                  </View>
                )}
              />
            )}

            {/* INPUT BAR */}
            <View style={styles.inputBar}>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: COLORS.surfaceElevated,
                    borderColor: COLORS.border,
                  },
                ]}
              >
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={
                    signedIn ? "Add a comment..." : "Sign in to comment"
                  }
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                  maxLength={500}
                  editable={signedIn && !submitting}
                  multiline
                />
              </View>
              <Pressable
                onPress={() => void handleSubmit()}
                disabled={!canSubmit}
                style={({ pressed }) => [
                  styles.sendBtn,
                  {
                    backgroundColor: COLORS.brand,
                    opacity: !canSubmit ? 0.45 : pressed ? 0.85 : 1,
                  },
                ]}
                accessibilityLabel="Post comment"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send size={16} color={COLORS.white} strokeWidth={2.4} />
                )}
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: "flex-end",
    },
    sheetWrap: {
      flex: 1,
      justifyContent: "flex-end",
    },
    sheet: {
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderTopWidth: 1,
      overflow: "hidden",
    },
    headerZone: {
      flexShrink: 0,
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
      borderBottomColor: COLORS.border,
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
      color: COLORS.textPrimary,
      fontSize: 16.5,
      fontWeight: "800",
      letterSpacing: 0.1,
    },
    subtitle: {
      color: COLORS.textSecondary,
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

    /* Error */
    errorBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: COLORS.live,
      flexShrink: 0,
    },
    errorBannerText: {
      color: "#FCA5A5",
      fontSize: 12.5,
      fontWeight: "600",
      flex: 1,
      lineHeight: 17,
    },

    /* Center */
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    },
    centerText: {
      color: COLORS.textSecondary,
      fontSize: 12.5,
      fontWeight: "600",
    },

    /* List */
    list: {
      flex: 1,
    },
    listContent: {
      padding: 16,
      gap: 14,
    },
    listContentEmpty: {
      flexGrow: 1,
      padding: 16,
    },

    /* Empty state */
    emptyBox: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      gap: 10,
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
      color: COLORS.textPrimary,
      fontSize: 15.5,
      fontWeight: "800",
    },
    emptyText: {
      color: COLORS.textSecondary,
      fontSize: 13,
      textAlign: "center",
      lineHeight: 19,
      maxWidth: 280,
    },

    /* Comment rows */
    commentRow: {
      flexDirection: "row",
      gap: 11,
      alignItems: "flex-start",
    },
    commentMeta: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexWrap: "wrap",
    },
    authorName: {
      color: COLORS.textPrimary,
      fontSize: 13,
      fontWeight: "700",
      flexShrink: 1,
    },
    coachBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
    },
    coachBadgeText: {
      color: COLORS.brand,
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    commentTime: {
      color: COLORS.textMuted,
      fontSize: 11,
      fontWeight: "600",
    },
    commentText: {
      color: COLORS.textSecondary,
      fontSize: 13.5,
      lineHeight: 19,
    },

    /* Input bar */
    inputBar: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      paddingHorizontal: 14,
      paddingTop: 10,
      paddingBottom: 20,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.border,
      flexShrink: 0,
    },
    inputWrap: {
      flex: 1,
      minHeight: 44,
      maxHeight: 110,
      borderWidth: 1,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
      justifyContent: "center",
    },
    input: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      padding: 0,
      maxHeight: 90,
    },
    sendBtn: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: COLORS.brand,
      shadowOpacity: 0.32,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: 4,
    },
  });

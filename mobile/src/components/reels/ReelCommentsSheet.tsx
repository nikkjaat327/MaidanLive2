import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { CornerDownRight, Flag, Heart, MessageCircle, Send, Trash2, X } from "lucide-react-native";
import { reelsApi } from "../../services/reelsApi";
import { REPORT_REASONS, communityApi } from "../../services/communityApi";
import { useAuth } from "../../context/AuthContext";
import { extractApiError, getStoredToken } from "../../api/client";
import { enqueueLatestAction } from "../../utils/interactionQueue";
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

interface MentionUserSuggestion {
  key: string;
  entityId: string;
  name: string;
  username?: string;
  avatarUrl: string;
}

function formatAgo(iso?: string | null): string {
  if (!iso) return "";
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (Number.isNaN(diffMin) || diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.floor(diffHr / 24)}d`;
}

function extractActiveMentionQuery(text: string): string | null {
  const match = text.match(/(?:^|\s)@([a-zA-Z0-9._]{1,24})$/);
  return match ? match[1] : null;
}

export function ReelCommentsSheet({
  reel,
  onClose,
  onCommentsCountChange,
}: ReelCommentsSheetProps) {
  const { COLORS, colors } = useThemedColors();
  const styles = useScreenStyles();
  const { user } = useAuth();

  const [comments, setComments] = useState<ReelCommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<ReelCommentItem | null>(null);
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());
  const deletingRef = useRef<Set<string>>(new Set());
  const [reportTarget, setReportTarget] = useState<ReelCommentItem | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[1]);
  const [reportDetails, setReportDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [mentionSuggestions, setMentionSuggestions] = useState<MentionUserSuggestion[]>([]);
  const [mentionBusy, setMentionBusy] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const isModViewer = Boolean(
    user && ["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(user.role || ""),
  );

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
    setNotice(null);
    setDraft("");
    setReplyTo(null);
    setExpandedThreads({});
    setMentionSuggestions([]);
    setReportTarget(null);
    setReportDetails("");
    let cancelled = false;
    void getStoredToken().then((tok) => {
      if (!cancelled) setSignedIn(Boolean(tok) || Boolean(user));
    });
    reelsApi
      .listComments(reel.id)
      .then((list) => {
        if (!cancelled) setComments(list);
      })
      .catch((err) => {
        if (!cancelled) setError(extractApiError(err, "Could not load comments."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reel, user]);

  // Live @mention suggestions
  useEffect(() => {
    if (!reel || !signedIn) {
      setMentionSuggestions([]);
      return;
    }
    const q = extractActiveMentionQuery(draft);
    if (!q) {
      setMentionSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setMentionBusy(true);
      communityApi
        .searchHuddleMentions(q, "users")
        .then((results) => {
          if (cancelled) return;
          setMentionSuggestions(
            (results || []).slice(0, 6).map((r) => ({
              key: r.key,
              entityId: r.entityId,
              name: r.name,
              username: r.username,
              avatarUrl: r.avatarUrl,
            })),
          );
        })
        .catch(() => {
          if (!cancelled) setMentionSuggestions([]);
        })
        .finally(() => {
          if (!cancelled) setMentionBusy(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [draft, reel, signedIn]);

  const handlePickMention = (suggestion: MentionUserSuggestion) => {
    triggerLightHaptic();
    const handle = suggestion.username || suggestion.name.replace(/\s+/g, "").toLowerCase();
    setDraft((curr) =>
      curr.replace(/(^|\s)@([a-zA-Z0-9._]{1,24})$/, `$1@${handle} `),
    );
    setMentionSuggestions([]);
    if (reel) {
      inputRef.current?.focus();
    }
  };

  const handleStartReply = (target: ReelCommentItem) => {
    triggerLightHaptic();
    const parentTarget = target.parentCommentId
      ? comments.find((c) => c.id === target.parentCommentId) || target
      : target;
    setReplyTo(parentTarget);
    const mentionHandle = target.user?.username ? `@${target.user.username} ` : "";
    if (mentionHandle && !draft.startsWith(mentionHandle)) {
      setDraft(mentionHandle);
    }
    if (reel) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  };

  const handleToggleCommentLike = useCallback(
    (comment: ReelCommentItem) => {
      if (!reel) return;
      if (!signedIn) {
        setError("Sign in from the Profile tab to like comments.");
        return;
      }
      triggerLightHaptic();
      const prevLiked = Boolean(comment.likedByMe);
      const prevCount = Number(comment.likesCount || 0);
      const nextLiked = !prevLiked;
      setComments((prev) =>
        prev.map((c) =>
          c.id === comment.id
            ? {
                ...c,
                likedByMe: nextLiked,
                likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
              }
            : c,
        ),
      );
      enqueueLatestAction(
        `reel-comment-like:${reel.id}:${comment.id}`,
        () => reelsApi.setCommentLike(reel.id, comment.id, nextLiked),
        {
          onSuccess: (res) => {
            setComments((prev) =>
              prev.map((c) =>
                c.id === comment.id
                  ? { ...c, likedByMe: res.liked, likesCount: res.likesCount }
                  : c,
              ),
            );
          },
          onError: () => {
            setComments((prev) =>
              prev.map((c) =>
                c.id === comment.id
                  ? { ...c, likedByMe: prevLiked, likesCount: prevCount }
                  : c,
              ),
            );
          },
        },
      );
    },
    [reel, signedIn],
  );

  const performDeleteComment = useCallback(
    async (commentId: string) => {
      if (!reel || deletingRef.current.has(commentId)) return;
      deletingRef.current.add(commentId);
      setDeletingIds(new Set(deletingRef.current));
      setError(null);
      try {
        const res = await reelsApi.deleteComment(reel.id, commentId);
        const removed = new Set<string>(
          Array.isArray(res.deletedCommentIds) && res.deletedCommentIds.length > 0
            ? res.deletedCommentIds
            : [res.commentId || commentId],
        );
        setComments((prev) =>
          prev.filter((c) => !removed.has(c.id) && !removed.has(c.parentCommentId || "")),
        );
        setReplyTo((curr) => (curr && removed.has(curr.id) ? null : curr));
        onCommentsCountChange(reel.id, res.commentsCount);
        setNotice("Comment deleted.");
      } catch (err) {
        setError(extractApiError(err, "Could not delete comment."));
      } finally {
        deletingRef.current.delete(commentId);
        setDeletingIds(new Set(deletingRef.current));
      }
    },
    [reel, onCommentsCountChange],
  );

  const confirmDeleteComment = useCallback(
    (comment: ReelCommentItem) => {
      if (deletingRef.current.has(comment.id)) return;
      Alert.alert(
        "Delete comment?",
        "This comment and any replies under it will be removed.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => void performDeleteComment(comment.id),
          },
        ],
      );
    },
    [performDeleteComment],
  );

  const handleSubmitCommentReport = useCallback(async () => {
    if (!reportTarget || reportBusy) return;
    setReportBusy(true);
    setError(null);
    try {
      const res = await communityApi.submitContentReport({
        targetType: "reel_comment",
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setNotice(res.message || "Comment reported for review.");
      setReportTarget(null);
      setReportDetails("");
    } catch (err) {
      setError(extractApiError(err, "Could not report comment."));
    } finally {
      setReportBusy(false);
    }
  }, [reportTarget, reportBusy, reportReason, reportDetails]);

  const handleSubmit = async () => {
    if (!reel || !draft.trim() || submitting) return;
    if (!signedIn) {
      setError("Sign in from the Profile tab to post a comment.");
      return;
    }
    triggerLightHaptic();
    setSubmitting(true);
    setError(null);
    const parentId = replyTo?.id || null;
    try {
      const res = await reelsApi.addComment(reel.id, draft.trim(), parentId);
      setComments((prev) =>
        prev.some((c) => c.id === res.comment.id) ? prev : [...prev, res.comment],
      );
      if (parentId) {
        setExpandedThreads((prev) => ({ ...prev, [parentId]: true }));
      }
      setDraft("");
      setReplyTo(null);
      setMentionSuggestions([]);
      onCommentsCountChange(reel.id, res.commentsCount);
    } catch (err) {
      setError(extractApiError(err, "Could not post comment."));
    } finally {
      setSubmitting(false);
    }
  };

  const { topLevel, repliesMap } = useMemo(() => {
    const roots: ReelCommentItem[] = [];
    const map = new Map<string, ReelCommentItem[]>();
    for (const c of comments) {
      if (c.parentCommentId) {
        const arr = map.get(c.parentCommentId) || [];
        arr.push(c);
        map.set(c.parentCommentId, arr);
      } else {
        roots.push(c);
      }
    }
    return { topLevel: roots, repliesMap: map };
  }, [comments]);

  const canSubmit = Boolean(draft.trim()) && !submitting && signedIn;
  const commentCount = comments.length || reel?.commentsCount || 0;

  const renderCommentNode = (item: ReelCommentItem, isReply = false) => {
    const authorLabel = item.user?.username
      ? `@${item.user.username}`
      : item.user?.name || "Member";
    const liked = Boolean(item.likedByMe);
    const likesCount = Number(item.likesCount || 0);
    const canDelete = Boolean(
      user &&
        (user.id === item.userId ||
          (reel?.authorUserId && user.id === reel.authorUserId) ||
          isModViewer),
    );
    const canReport = Boolean(
      user &&
        (user.id !== item.userId ||
          (reel?.authorUserId && user.id === reel.authorUserId)),
    );

    return (
      <View
        key={item.id}
        style={[styles.commentRow, isReply && styles.replyRow]}
      >
        <TeamAvatar
          name={item.user?.name || "User"}
          logoUrl={item.user?.avatarUrl}
          size={isReply ? 28 : 34}
        />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <View style={styles.commentMeta}>
            <Text style={styles.authorName} numberOfLines={1}>
              {authorLabel}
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
                {formatAgo(item.createdAt)}
              </Text>
            ) : null}
          </View>
          <Text style={styles.commentText}>{item.text}</Text>
          <View style={styles.commentActionsRow}>
            <Pressable
              onPress={() => handleStartReply(item)}
              hitSlop={8}
              style={styles.replyActionBtn}
            >
              <Text style={styles.replyActionText}>Reply</Text>
            </Pressable>
            {canReport ? (
              <Pressable
                onPress={() => {
                  setReportTarget(item);
                  setReportReason(REPORT_REASONS[1]);
                  setReportDetails("");
                }}
                hitSlop={8}
                style={styles.inlineIconAction}
                accessibilityLabel="Report comment"
              >
                <Flag size={11} color={COLORS.textMuted} />
                <Text style={styles.replyActionText}>Report</Text>
              </Pressable>
            ) : null}
            {canDelete ? (
              <Pressable
                disabled={deletingIds.has(item.id)}
                onPress={() => confirmDeleteComment(item)}
                hitSlop={8}
                style={[
                  styles.inlineIconAction,
                  deletingIds.has(item.id) && { opacity: 0.45 },
                ]}
                accessibilityLabel="Delete comment"
              >
                <Trash2 size={11} color={COLORS.live} />
                <Text style={[styles.replyActionText, { color: COLORS.live }]}>
                  {deletingIds.has(item.id) ? "Deleting..." : "Delete"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        <Pressable
          onPress={() => void handleToggleCommentLike(item)}
          hitSlop={10}
          style={styles.commentLikeBtn}
          accessibilityLabel={liked ? "Unlike comment" : "Like comment"}
        >
          <Heart
            size={15}
            color={liked ? COLORS.live : COLORS.textMuted}
            fill={liked ? COLORS.live : "transparent"}
          />
          {likesCount > 0 ? (
            <Text
              style={[
                styles.commentLikeCount,
                liked && { color: COLORS.live },
              ]}
            >
              {likesCount}
            </Text>
          ) : null}
        </Pressable>
      </View>
    );
  };

  return (
    <Modal
      visible={Boolean(reel)}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
      statusBarTranslucent
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={dismissWithSlide}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetWrap}
        >
          <Pressable onPress={() => {}}>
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
                      {commentCount}{" "}
                      {commentCount === 1 ? "comment" : "comments"}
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
              ) : notice ? (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: COLORS.emeraldSoft,
                      borderColor: COLORS.emerald,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    },
                  ]}
                >
                  <Text
                    style={[styles.errorBannerText, { color: COLORS.emerald, flex: 1 }]}
                    numberOfLines={2}
                  >
                    {notice}
                  </Text>
                  <Pressable onPress={() => setNotice(null)} hitSlop={8}>
                    <X size={14} color={COLORS.emerald} />
                  </Pressable>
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
                  data={topLevel}
                  keyExtractor={(item) => item.id}
                  style={styles.list}
                  contentContainerStyle={
                    topLevel.length === 0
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
                  renderItem={({ item }) => {
                    const replies = repliesMap.get(item.id) || [];
                    const showReplies =
                      Boolean(expandedThreads[item.id]) || replies.length <= 2;
                    return (
                      <View style={styles.threadWrap}>
                        {renderCommentNode(item, false)}
                        {replies.length > 0 ? (
                          <View style={styles.repliesWrap}>
                            {showReplies ? (
                              replies.map((reply) =>
                                renderCommentNode(reply, true),
                              )
                            ) : (
                              <Pressable
                                onPress={() =>
                                  setExpandedThreads((prev) => ({
                                    ...prev,
                                    [item.id]: true,
                                  }))
                                }
                                style={styles.expandRepliesBtn}
                              >
                                <CornerDownRight
                                  size={13}
                                  color={COLORS.textMuted}
                                />
                                <Text style={styles.expandRepliesText}>
                                  View {replies.length}{" "}
                                  {replies.length === 1 ? "reply" : "replies"}
                                </Text>
                              </Pressable>
                            )}
                          </View>
                        ) : null}
                      </View>
                    );
                  }}
                />
              )}

              {/* @Mention Suggestions */}
              {mentionSuggestions.length > 0 || mentionBusy ? (
                <View
                  style={[
                    styles.mentionTray,
                    {
                      backgroundColor: COLORS.surfaceElevated,
                      borderTopColor: COLORS.border,
                    },
                  ]}
                >
                  {mentionBusy && mentionSuggestions.length === 0 ? (
                    <Text style={styles.mentionLoadingText}>
                      Searching users…
                    </Text>
                  ) : (
                    mentionSuggestions.map((m) => (
                      <Pressable
                        key={m.key}
                        onPress={() => handlePickMention(m)}
                        style={styles.mentionItem}
                      >
                        <TeamAvatar
                          name={m.name}
                          logoUrl={m.avatarUrl}
                          size={26}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.mentionName} numberOfLines={1}>
                            {m.username ? `@${m.username}` : m.name}
                          </Text>
                          {m.username ? (
                            <Text style={styles.mentionSub} numberOfLines={1}>
                              {m.name}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                    ))
                  )}
                </View>
              ) : null}

              {/* Reply context bar */}
              {replyTo ? (
                <View
                  style={[
                    styles.replyBanner,
                    {
                      backgroundColor: COLORS.surfaceElevated,
                      borderTopColor: COLORS.border,
                    },
                  ]}
                >
                  <Text style={styles.replyBannerText} numberOfLines={1}>
                    Replying to{" "}
                    <Text style={{ fontWeight: "800", color: COLORS.brand }}>
                      {replyTo.user?.username
                        ? `@${replyTo.user.username}`
                        : replyTo.user?.name || "comment"}
                    </Text>
                  </Text>
                  <Pressable
                    onPress={() => setReplyTo(null)}
                    hitSlop={8}
                    accessibilityLabel="Cancel reply"
                  >
                    <X size={15} color={COLORS.textMuted} />
                  </Pressable>
                </View>
              ) : null}

              {/* FIXED BOTTOM INPUT BAR */}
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
                    ref={inputRef}
                    value={draft}
                    onChangeText={setDraft}
                    placeholder={
                      signedIn
                        ? replyTo
                          ? "Write a reply... (@ to mention)"
                          : "Add a comment... (@ to mention)"
                        : "Sign in to comment"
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
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>

      {/* Report comment dialog */}
      <Modal
        visible={Boolean(reportTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!reportBusy) setReportTarget(null);
        }}
      >
        <Pressable
          style={styles.reportOverlay}
          onPress={() => {
            if (!reportBusy) setReportTarget(null);
          }}
        >
          <Pressable
            style={[
              styles.reportCard,
              {
                backgroundColor: COLORS.surface,
                borderColor: COLORS.borderStrong,
              },
            ]}
            onPress={() => {}}
          >
            <View style={styles.reportHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Flag size={16} color={COLORS.live} />
                <Text style={styles.title}>Report Comment</Text>
              </View>
              <Pressable
                disabled={reportBusy}
                onPress={() => setReportTarget(null)}
                hitSlop={8}
              >
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.reportChipRow}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReportReason(r)}
                  style={[
                    styles.reportChip,
                    {
                      backgroundColor:
                        reportReason === r ? COLORS.brand : COLORS.surfaceMuted,
                      borderColor:
                        reportReason === r ? COLORS.brand : COLORS.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.reportChipText,
                      {
                        color:
                          reportReason === r ? "#FFFFFF" : COLORS.textSecondary,
                      },
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Optional note for moderators..."
              placeholderTextColor={COLORS.textMuted}
              style={[
                styles.reportInput,
                {
                  color: COLORS.textPrimary,
                  backgroundColor: COLORS.surfaceElevated,
                  borderColor: COLORS.borderStrong,
                },
              ]}
              multiline
              maxLength={350}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                disabled={reportBusy}
                onPress={() => setReportTarget(null)}
                style={[
                  styles.reportActionBtn,
                  {
                    backgroundColor: COLORS.surfaceMuted,
                    borderWidth: 1,
                    borderColor: COLORS.borderStrong,
                  },
                ]}
              >
                <Text style={[styles.reportActionText, { color: COLORS.textPrimary }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                disabled={reportBusy}
                onPress={() => void handleSubmitCommentReport()}
                style={[
                  styles.reportActionBtn,
                  { backgroundColor: COLORS.live, opacity: reportBusy ? 0.6 : 1 },
                ]}
              >
                <Text style={[styles.reportActionText, { color: "#FFFFFF" }]}>
                  {reportBusy ? "Submitting..." : "Submit Report"}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    errorBanner: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexShrink: 0,
    },
    errorBannerText: {
      color: "#FCA5A5",
      fontSize: 12.5,
      fontWeight: "600",
    },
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
    list: {
      flex: 1,
    },
    listContent: {
      padding: 16,
      gap: 16,
    },
    listContentEmpty: {
      flexGrow: 1,
      padding: 16,
    },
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
    threadWrap: {
      gap: 10,
    },
    commentRow: {
      flexDirection: "row",
      gap: 10,
      alignItems: "flex-start",
    },
    replyRow: {
      gap: 8,
    },
    repliesWrap: {
      marginLeft: 40,
      paddingLeft: 10,
      borderLeftWidth: 1,
      borderLeftColor: COLORS.border,
      gap: 10,
    },
    expandRepliesBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 2,
    },
    expandRepliesText: {
      color: COLORS.textMuted,
      fontSize: 12,
      fontWeight: "700",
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
    commentActionsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      marginTop: 2,
    },
    replyActionBtn: {
      paddingVertical: 2,
    },
    inlineIconAction: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingVertical: 2,
    },
    replyActionText: {
      color: COLORS.textMuted,
      fontSize: 12,
      fontWeight: "700",
    },
    commentLikeBtn: {
      alignItems: "center",
      justifyContent: "center",
      minWidth: 28,
      paddingTop: 4,
      gap: 2,
    },
    commentLikeCount: {
      color: COLORS.textMuted,
      fontSize: 10.5,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    mentionTray: {
      borderTopWidth: StyleSheet.hairlineWidth,
      maxHeight: 170,
      paddingVertical: 6,
      paddingHorizontal: 12,
      gap: 2,
    },
    mentionLoadingText: {
      color: COLORS.textMuted,
      fontSize: 12,
      paddingVertical: 6,
    },
    mentionItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 6,
      paddingHorizontal: 6,
      borderRadius: 10,
    },
    mentionName: {
      color: COLORS.textPrimary,
      fontSize: 13,
      fontWeight: "700",
    },
    mentionSub: {
      color: COLORS.textMuted,
      fontSize: 11,
    },
    replyBanner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    replyBannerText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "600",
      flex: 1,
    },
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
    },
    reportOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.72)",
      justifyContent: "center",
      padding: 18,
    },
    reportCard: {
      borderRadius: 16,
      borderWidth: 1,
      padding: 16,
      gap: 12,
    },
    reportHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    reportChipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
    },
    reportChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
      borderWidth: 1,
    },
    reportChipText: {
      fontSize: 11.5,
      fontWeight: "700",
    },
    reportInput: {
      borderWidth: 1,
      borderRadius: 10,
      minHeight: 72,
      paddingHorizontal: 11,
      paddingVertical: 9,
      textAlignVertical: "top",
      fontSize: 13,
    },
    reportActionBtn: {
      flex: 1,
      height: 42,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    reportActionText: {
      fontSize: 13,
      fontWeight: "800",
    },
  });

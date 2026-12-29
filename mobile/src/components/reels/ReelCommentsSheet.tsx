import { useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Send, X } from 'lucide-react-native';
import { reelsApi } from '../../services/reelsApi';
import { extractApiError, getStoredToken } from '../../api/client';
import { ReelCommentItem, ReelItem } from '../../types/models';
import { COLORS } from '../../theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../theme/themedPalette';
import { TeamAvatar } from '../home/TeamAvatar';

interface ReelCommentsSheetProps {
  reel: ReelItem | null;
  onClose: () => void;
  onCommentsCountChange: (reelId: string, nextCount: number) => void;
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
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (!reel) return;
    setLoading(true);
    setError(null);
    setDraft('');
    void getStoredToken().then((tok) => setSignedIn(Boolean(tok)));
    reelsApi
      .listComments(reel.id)
      .then((list) => setComments(list))
      .catch((err) => setError(extractApiError(err, 'Could not load comments.')))
      .finally(() => setLoading(false));
  }, [reel]);

  const handleSubmit = async () => {
    if (!reel || !draft.trim() || submitting) return;
    if (!signedIn) {
      setError('Sign in from the Profile tab to post a comment.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await reelsApi.addComment(reel.id, draft.trim());
      setComments((prev) => [res.comment, ...prev]);
      setDraft('');
      onCommentsCountChange(reel.id, res.commentsCount);
    } catch (err) {
      setError(extractApiError(err, 'Could not post comment.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={Boolean(reel)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetWrap}
        >
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.header}>
              <Text style={styles.title}>
                Comments {reel ? `(${reel.commentsCount})` : ''}
              </Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

            {loading ? (
              <View style={styles.center}>
                <ActivityIndicator size="small" color={COLORS.brand} />
              </View>
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(item) => item.id}
                style={styles.list}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>
                    No comments yet. Be the first to reply.
                  </Text>
                }
                renderItem={({ item }) => (
                  <View style={styles.commentRow}>
                    <TeamAvatar
                      name={item.user?.name || 'User'}
                      logoUrl={item.user?.avatarUrl}
                      size={32}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.commentMeta}>
                        <Text style={styles.authorName}>
                          {item.user?.username
                            ? `@${item.user.username}`
                            : item.user?.name || 'Member'}
                        </Text>
                        {item.commentKind === 'COACH_FEEDBACK' ? (
                          <Text style={styles.coachBadge}>COACH</Text>
                        ) : null}
                      </View>
                      <Text style={styles.commentText}>{item.text}</Text>
                    </View>
                  </View>
                )}
              />
            )}

            <View style={styles.inputBar}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={signedIn ? 'Add a comment...' : 'Sign in to comment'}
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                maxLength={500}
              />
              <Pressable
                onPress={() => void handleSubmit()}
                disabled={submitting || !draft.trim()}
                style={[
                  styles.sendBtn,
                  (!draft.trim() || submitting) && styles.sendBtnDisabled,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send size={16} color={COLORS.white} />
                )}
              </Pressable>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.72)',
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    maxHeight: '78%',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.borderStrong,
    maxHeight: '100%',
    minHeight: 340,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  errorBanner: {
    color: '#FCA5A5',
    backgroundColor: COLORS.liveSoft,
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  center: {
    flex: 1,
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 14,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 32,
  },
  commentRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authorName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  coachBadge: {
    color: COLORS.brand,
    fontSize: 9,
    fontWeight: '800',
  },
  commentText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});

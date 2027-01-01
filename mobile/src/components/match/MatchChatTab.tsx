import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  BarChart3,
  CheckCircle2,
  Flag,
  Lock,
  MessageCircle,
  Send,
  Trophy,
} from 'lucide-react-native';
import {
  matchApi,
  type MatchChatMessage,
  type MatchPollItem,
  type PredictionStreakSummary,
} from '../../services/matchApi';
import { getSocketClient } from '../../socket/client';
import { extractApiError } from '../../api/client';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { ChatMessageSkeleton } from '../common/SkeletonLoader';
import { triggerLightHaptic } from '../../utils/haptics';

interface CheerBurst {
  id: number;
  emoji: string;
  anim: Animated.Value;
  offsetX: number;
}

const CHEER_EMOJIS = ['🔥', '👏', '🎉', '💪', '⚡'];
const MAX_ACTIVE_BURSTS = 12;

function formatChatTime(raw?: string): string {
  if (!raw) return '';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getPollTotal(poll: MatchPollItem): number {
  if (typeof poll.totalVotes === 'number' && poll.totalVotes >= 0) return poll.totalVotes;
  return poll.options.reduce((sum, opt) => sum + (Number(opt.votes) || 0), 0);
}

interface MatchChatTabProps {
  matchId: string;
  chatEnabled?: boolean;
  sportName?: string;
}

export function MatchChatTab({
  matchId,
  chatEnabled = true,
  sportName,
}: MatchChatTabProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [messages, setMessages] = useState<MatchChatMessage[]>([]);
  const [polls, setPolls] = useState<MatchPollItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [votingPollId, setVotingPollId] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});
  const [bursts, setBursts] = useState<CheerBurst[]>([]);
  const [streak, setStreak] = useState<PredictionStreakSummary | null>(null);

  const burstIdRef = useRef(0);
  const lastCheerRef = useRef(0);

  const cheerOptions = useMemo(() => {
    const s = (sportName || '').toLowerCase();
    if (s.includes('cricket')) return ['🔥', '🏏', '👏', '🎉', '⚡'];
    if (s.includes('football') || s.includes('soccer')) return ['🔥', '⚽', '👏', '🎉', '⚡'];
    if (s.includes('volley')) return ['🔥', '🏐', '👏', '🎉', '⚡'];
    return CHEER_EMOJIS;
  }, [sportName]);

  const loadInitial = useCallback(async () => {
    if (!matchId) return;
    setLoading(true);
    setError(null);
    try {
      const [chatList, pollList] = await Promise.all([
        matchApi.getMatchChat(matchId),
        matchApi.getMatchPolls(matchId),
      ]);
      setMessages(chatList);
      setPolls(pollList);
    } catch (err) {
      setError(extractApiError(err, tr('Unable to load match chat.', 'मैच चैट लोड नहीं हो सकी।')));
    } finally {
      setLoading(false);
    }
  }, [matchId, tr]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const resolvedPollsKey = useMemo(
    () => polls.map((p) => `${p.id}:${p.correctOptionId || ''}`).join('|'),
    [polls]
  );

  useEffect(() => {
    if (!user?.id) {
      setStreak(null);
      return;
    }
    let active = true;
    matchApi
      .getMyPredictionStreak()
      .then((res) => {
        if (active) setStreak(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id, resolvedPollsKey]);

  useEffect(() => {
    if (!matchId) return;
    const socket = getSocketClient();

    const handleChatMessage = (payload: { streamId?: string; message?: MatchChatMessage }) => {
      if (payload?.streamId && payload.streamId !== matchId) return;
      const incoming = payload?.message;
      if (!incoming?.id) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        const next = [...prev, incoming];
        return next.length > 100 ? next.slice(next.length - 100) : next;
      });
    };

    const handleChatDeleted = (payload: { streamId?: string; messageId?: string }) => {
      if (payload?.streamId && payload.streamId !== matchId) return;
      if (!payload?.messageId) return;
      setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
    };

    const handlePollUpdated = (payload: { streamId?: string; poll?: MatchPollItem }) => {
      if (payload?.streamId && payload.streamId !== matchId) return;
      const updated = payload?.poll;
      if (!updated?.id) return;
      setPolls((prev) => {
        const exists = prev.some((p) => p.id === updated.id);
        if (!exists) return [updated, ...prev];
        return prev.map((p) => {
          if (p.id !== updated.id) return p;
          return {
            ...updated,
            // Preserve the local viewer's voted selection across public broadcasts
            hasVoted: updated.hasVoted ?? p.hasVoted,
            myVoteOptionId: updated.myVoteOptionId ?? p.myVoteOptionId,
          };
        });
      });
    };

    socket.on('chat:message', handleChatMessage);
    socket.on('chat:deleted', handleChatDeleted);
    socket.on('poll:updated', handlePollUpdated);

    return () => {
      socket.off('chat:message', handleChatMessage);
      socket.off('chat:deleted', handleChatDeleted);
      socket.off('poll:updated', handlePollUpdated);
    };
  }, [matchId]);

  const spawnCheer = useCallback((emoji: string) => {
    const now = Date.now();
    if (now - lastCheerRef.current < 120) return;
    lastCheerRef.current = now;
    triggerLightHaptic();

    const id = ++burstIdRef.current;
    const anim = new Animated.Value(0);
    const offsetX = ((id * 29) % 140) - 70;

    setBursts((prev) => {
      const trimmed = prev.length >= MAX_ACTIVE_BURSTS ? prev.slice(1) : prev;
      return [...trimmed, { id, emoji, anim, offsetX }];
    });

    Animated.timing(anim, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: true,
    }).start(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    });
  }, []);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    if (!user) {
      showToast(tr('Sign in to join live match chat.', 'लाइव चैट में लिखने के लिए साइन इन करें।'), 'err');
      router.push('/login' as never);
      return;
    }
    setSending(true);
    try {
      const sent = await matchApi.sendMatchChatMessage(matchId, text);
      setDraft('');
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
    } catch (err) {
      showToast(extractApiError(err, tr('Could not send message.', 'मैसेज भेजा नहीं जा सका।')), 'err');
    } finally {
      setSending(false);
    }
  };

  const handleVote = async (poll: MatchPollItem, optionId: string) => {
    if (votingPollId || poll.status !== 'OPEN' || poll.hasVoted || poll.myVoteOptionId) return;
    if (!user) {
      showToast(tr('Sign in to vote in live polls.', 'पोल में वोट करने के लिए साइन इन करें।'), 'err');
      router.push('/login' as never);
      return;
    }
    triggerLightHaptic();
    setVotingPollId(poll.id);
    try {
      const updated = await matchApi.voteMatchPoll(poll.id, optionId);
      setPolls((prev) =>
        prev.map((p) =>
          p.id === updated.id
            ? { ...updated, hasVoted: true, myVoteOptionId: optionId }
            : p
        )
      );
      showToast(tr('Vote recorded!', 'आपका वोट दर्ज हो गया!'), 'ok');
    } catch (err) {
      showToast(extractApiError(err, tr('Could not submit vote.', 'वोट सबमिट नहीं हो सका।')), 'err');
    } finally {
      setVotingPollId(null);
    }
  };

  const handleReport = async (msg: MatchChatMessage) => {
    if (!user) {
      showToast(tr('Sign in to report messages.', 'मैसेज रिपोर्ट करने के लिए साइन इन करें।'), 'err');
      return;
    }
    if (reportedIds[msg.id]) return;
    try {
      await matchApi.reportChatMessage(msg.id);
      setReportedIds((prev) => ({ ...prev, [msg.id]: true }));
      showToast(tr('Message flagged for moderation.', 'मैसेज रिव्यू के लिए रिपोर्ट किया गया।'), 'ok');
    } catch (err) {
      showToast(extractApiError(err, tr('Could not report message.', 'रिपोर्ट नहीं हो सका।')), 'err');
    }
  };

  const activePolls = useMemo(() => polls.slice(0, 3), [polls]);

  if (loading) {
    return (
      <View style={styles.sectionWrap}>
        <ChatMessageSkeleton count={5} />
      </View>
    );
  }

  return (
    <View style={styles.sectionWrap}>
      {/* Floating Cheer Burst Layer */}
      <View pointerEvents="none" style={styles.burstOverlay}>
        {bursts.map((burst) => {
          const translateY = burst.anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -135],
          });
          const opacity = burst.anim.interpolate({
            inputRange: [0, 0.15, 0.8, 1],
            outputRange: [0, 1, 0.9, 0],
          });
          const scale = burst.anim.interpolate({
            inputRange: [0, 0.25, 1],
            outputRange: [0.6, 1.25, 0.9],
          });
          return (
            <Animated.Text
              key={burst.id}
              style={[
                styles.burstEmoji,
                {
                  transform: [
                    { translateX: burst.offsetX },
                    { translateY },
                    { scale },
                  ],
                  opacity,
                },
              ]}
            >
              {burst.emoji}
            </Animated.Text>
          );
        })}
      </View>

      {/* Quick Cheer Strip */}
      <View style={styles.cheerCard}>
        <Text style={styles.cheerLabel}>{tr('Quick Cheer', 'चीयर करें')}</Text>
        <View style={styles.cheerRow}>
          {cheerOptions.map((emoji) => (
            <Pressable
              key={emoji}
              onPress={() => spawnCheer(emoji)}
              style={({ pressed }) => [
                styles.cheerBtn,
                pressed && { transform: [{ scale: 0.9 }], backgroundColor: colors.brandSoft },
              ]}
              accessibilityLabel={`Cheer ${emoji}`}
              hitSlop={4}
            >
              <Text style={styles.cheerBtnEmoji}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Prediction Streak Summary */}
      {streak && streak.totalResolved > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 12,
            backgroundColor: '#ECFDF5',
            borderWidth: 1,
            borderColor: '#A7F3D0',
          }}
        >
          <Trophy size={15} color="#047857" />
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#065F46', flex: 1 }}>
            {streak.currentStreak > 0
              ? tr(
                  `${streak.currentStreak} win streak · ${streak.correctPicks}/${streak.totalResolved} predictions right`,
                  `${streak.currentStreak} लगातार सही · ${streak.correctPicks}/${streak.totalResolved} अनुमान सही`
                )
              : tr(
                  `${streak.correctPicks}/${streak.totalResolved} predictions right`,
                  `${streak.correctPicks}/${streak.totalResolved} अनुमान सही`
                )}
          </Text>
        </View>
      ) : null}

      {/* Active / Recent Live Polls */}
      {activePolls.map((poll) => {
        const totalVotes = getPollTotal(poll);
        const alreadyVoted = Boolean(poll.hasVoted || poll.myVoteOptionId);
        const isClosed = poll.status !== 'OPEN';
        const showPercentages = alreadyVoted || isClosed;
        const isBusy = votingPollId === poll.id;
        const hasWinner = Boolean(poll.correctOptionId);

        return (
          <View key={poll.id} style={styles.pollCard}>
            <View style={styles.pollHeader}>
              <View style={styles.pollTitleRow}>
                <BarChart3 size={15} color={colors.brand} />
                <Text style={styles.pollBadgeText}>
                  {hasWinner
                    ? tr('Result Declared', 'नतीजा घोषित')
                    : isClosed
                    ? tr('Poll Closed', 'पोल बंद')
                    : tr('Live Poll', 'लाइव पोल')}
                </Text>
              </View>
              <Text style={styles.pollMeta}>
                {totalVotes} {totalVotes === 1 ? tr('vote', 'वोट') : tr('votes', 'वोट')}
              </Text>
            </View>
            <Text style={styles.pollQuestion}>{poll.question}</Text>

            <View style={styles.pollOptions}>
              {poll.options.map((opt) => {
                const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                const isSelected = poll.myVoteOptionId === opt.id;
                const isWinner = hasWinner && poll.correctOptionId === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    disabled={isClosed || alreadyVoted || isBusy}
                    onPress={() => void handleVote(poll, opt.id)}
                    style={({ pressed }) => [
                      styles.pollOption,
                      isSelected && styles.pollOptionSelected,
                      isWinner && { borderColor: '#059669', backgroundColor: '#ECFDF5' },
                      pressed && !alreadyVoted && !isClosed && { opacity: 0.85 },
                    ]}
                  >
                    {showPercentages ? (
                      <View
                        style={[
                          styles.pollFill,
                          {
                            width: `${pct}%`,
                            backgroundColor: isWinner
                              ? '#A7F3D0'
                              : isSelected
                              ? colors.brandSoft
                              : colors.surfaceMuted,
                          },
                        ]}
                      />
                    ) : null}
                    <View style={styles.pollOptionContent}>
                      <View style={styles.pollOptionLeft}>
                        {isWinner ? (
                          <Trophy size={14} color="#047857" />
                        ) : isSelected ? (
                          <CheckCircle2 size={14} color={colors.brand} />
                        ) : null}
                        <Text
                          style={[
                            styles.pollOptionLabel,
                            isWinner && { color: '#065F46', fontWeight: '700' },
                          ]}
                          numberOfLines={2}
                        >
                          {opt.label}
                        </Text>
                      </View>
                      {showPercentages ? (
                        <Text
                          style={[
                            styles.pollOptionPct,
                            isSelected && { color: colors.brand },
                            isWinner && { color: '#065F46' },
                          ]}
                        >
                          {isWinner ? `${pct}% ✓` : `${pct}%`}
                        </Text>
                      ) : isBusy ? (
                        <ActivityIndicator size="small" color={colors.brand} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {hasWinner && poll.myVoteOptionId ? (
              <Text
                style={{
                  marginTop: 6,
                  fontSize: 11,
                  fontWeight: '600',
                  color:
                    poll.myVoteOptionId === poll.correctOptionId ? '#047857' : colors.textMuted,
                }}
              >
                {poll.myVoteOptionId === poll.correctOptionId
                  ? tr('Spot on! Your pick won.', 'सही जवाब! आपका अनुमान जीता।')
                  : tr('Missed this one — keep predicting!', 'इस बार चूक गए — अगला सही होगा!')}
              </Text>
            ) : null}
          </View>
        );
      })}

      {/* Live Chat Stream Card */}
      <View style={styles.chatCard}>
        <View style={styles.chatHeader}>
          <View style={styles.chatHeaderLeft}>
            <MessageCircle size={15} color={colors.brand} />
            <Text style={styles.chatHeaderTitle}>
              {tr('Live Match Chat', 'लाइव मैच चैट')}
            </Text>
          </View>
          <Text style={styles.chatCount}>
            {messages.length} {tr('msgs', 'मैसेज')}
          </Text>
        </View>

        {error ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadInitial()} style={styles.retryBtn}>
              <Text style={styles.retryText}>{tr('Retry', 'पुनः प्रयास करें')}</Text>
            </Pressable>
          </View>
        ) : messages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>
              {tr('Start the match buzz', 'मैच की चर्चा शुरू करें')}
            </Text>
            <Text style={styles.emptySub}>
              {tr(
                'Share predictions, cheer for your team, and react live.',
                'अपनी राय लिखें, टीम को चीयर करें और लाइव जुड़ें।'
              )}
            </Text>
          </View>
        ) : (
          <View style={styles.messagesList}>
            {messages.map((msg) => {
              const isMine = Boolean(user?.id && msg.userId && user.id === msg.userId);
              const isFlagged = Boolean(reportedIds[msg.id]);
              return (
                <View key={msg.id} style={styles.msgRow}>
                  <View style={styles.msgContent}>
                    <View style={styles.msgMetaRow}>
                      <Text
                        style={[
                          styles.msgAuthor,
                          isMine && { color: colors.brand },
                        ]}
                        numberOfLines={1}
                      >
                        {msg.userName || 'Fan'}
                      </Text>
                      <Text style={styles.msgDot}>·</Text>
                      <Text style={styles.msgTime}>{formatChatTime(msg.createdAt)}</Text>
                    </View>
                    <Text style={styles.msgBody}>{msg.message}</Text>
                  </View>
                  {!isMine ? (
                    <Pressable
                      onPress={() => void handleReport(msg)}
                      disabled={isFlagged}
                      hitSlop={8}
                      style={styles.reportBtn}
                      accessibilityLabel={tr('Report message', 'मैसेज रिपोर्ट करें')}
                    >
                      <Flag
                        size={13}
                        color={isFlagged ? colors.muted : colors.icon}
                        style={{ opacity: isFlagged ? 0.4 : 0.65 }}
                      />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        {/* Composer */}
        {!chatEnabled ? (
          <View style={styles.disabledBar}>
            <Lock size={14} color={colors.muted} />
            <Text style={styles.disabledText}>
              {tr('Chat is paused for this match.', 'इस मैच के लिए चैट अभी बंद है।')}
            </Text>
          </View>
        ) : user ? (
          <View style={styles.composerRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={tr('Write a live cheer or comment...', 'कुछ लिखें या चीयर करें...')}
              placeholderTextColor={colors.muted}
              style={styles.input}
              maxLength={400}
              returnKeyType="send"
              onSubmitEditing={() => void handleSend()}
              editable={!sending}
            />
            <Pressable
              onPress={() => void handleSend()}
              disabled={sending || !draft.trim()}
              style={[
                styles.sendBtn,
                (!draft.trim() || sending) && { opacity: 0.45 },
              ]}
              accessibilityLabel={tr('Send message', 'मैसेज भेजें')}
            >
              {sending ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Send size={16} color={colors.white} />
              )}
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => router.push('/login' as never)}
            style={styles.guestPrompt}
          >
            <Text style={styles.guestPromptText}>
              {tr('Sign in to send live messages & vote', 'मैसेज और वोट करने के लिए साइन इन करें')}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    sectionWrap: {
      paddingHorizontal: 14,
      paddingTop: 6,
      paddingBottom: 24,
      gap: 12,
      position: 'relative',
    },
    burstOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 150,
      alignItems: 'center',
      justifyContent: 'flex-end',
      zIndex: 20,
    },
    burstEmoji: {
      position: 'absolute',
      bottom: 8,
      fontSize: 28,
    },
    cheerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 10,
    },
    cheerLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textBody,
    },
    cheerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    cheerBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cheerBtnEmoji: {
      fontSize: 18,
    },
    pollCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 14,
      gap: 10,
    },
    pollHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    pollTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    pollBadgeText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.brand,
    },
    pollMeta: {
      fontSize: 12,
      color: colors.muted,
      fontVariant: ['tabular-nums'],
    },
    pollQuestion: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
      lineHeight: 20,
    },
    pollOptions: {
      gap: 8,
    },
    pollOption: {
      minHeight: 44,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      overflow: 'hidden',
      justifyContent: 'center',
    },
    pollOptionSelected: {
      borderColor: colors.brandBorder,
    },
    pollFill: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
    },
    pollOptionContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 8,
    },
    pollOptionLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
    },
    pollOptionLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
      flex: 1,
    },
    pollOptionPct: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.textBody,
      fontVariant: ['tabular-nums'],
    },
    chatCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      overflow: 'hidden',
    },
    chatHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    chatHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
    },
    chatHeaderTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    chatCount: {
      fontSize: 12,
      color: colors.muted,
      fontVariant: ['tabular-nums'],
    },
    messagesList: {
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    msgRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingVertical: 9,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.borderSoft,
      gap: 8,
    },
    msgContent: {
      flex: 1,
      gap: 2,
    },
    msgMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    msgAuthor: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    msgDot: {
      fontSize: 12,
      color: colors.muted,
    },
    msgTime: {
      fontSize: 11,
      color: colors.muted,
      fontVariant: ['tabular-nums'],
    },
    msgBody: {
      fontSize: 13.5,
      color: colors.textBody,
      lineHeight: 19,
    },
    reportBtn: {
      width: 30,
      height: 30,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyWrap: {
      padding: 24,
      alignItems: 'center',
      gap: 6,
    },
    emptyTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    emptySub: {
      fontSize: 12.5,
      color: colors.muted,
      textAlign: 'center',
      lineHeight: 18,
    },
    errorText: {
      fontSize: 13,
      color: colors.dangerText,
      textAlign: 'center',
    },
    retryBtn: {
      marginTop: 6,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.brand,
    },
    retryText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.white,
    },
    composerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    input: {
      flex: 1,
      minHeight: 42,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.inputBg,
      paddingHorizontal: 12,
      fontSize: 13.5,
      color: colors.text,
    },
    sendBtn: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
    },
    disabledBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      padding: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    disabledText: {
      fontSize: 12.5,
      color: colors.muted,
      fontWeight: '600',
    },
    guestPrompt: {
      margin: 12,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.brandBorder,
      backgroundColor: colors.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 14,
    },
    guestPromptText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.brand,
    },
  });

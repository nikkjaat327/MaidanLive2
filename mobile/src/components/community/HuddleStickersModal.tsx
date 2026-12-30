import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AtSign,
  BadgeCheck,
  BarChart3,
  Check,
  Eye,
  EyeOff,
  HelpCircle,
  Radio,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  communityApi,
  type HuddleMentionEntity,
  type HuddleStickerItem,
} from '../../services/communityApi';
import { homeApi } from '../../services/homeApi';
import { TeamAvatar } from '../home/TeamAvatar';

type DrawerTab = 'mentions' | 'poll' | 'question' | 'emoji' | 'scores';

const QUICK_EMOJIS = [
  '🔥', '🏏', '⚽', '🏐', '🤼', '🏆', '🥇', '💪', '⚡', '🎯', '🙌', '👏', '❤️', '🚀', '💯', '🎉',
];

export type HuddleStickerDrawerTab = DrawerTab;

export function HuddleStickersModal({
  visible,
  initialTab,
  selectedMentions,
  onRemoveMention,
  showMentionedPeople = true,
  onToggleShowMentionedPeople,
  onClose,
  onAddMention,
  onAddSticker,
}: {
  visible: boolean;
  initialTab?: DrawerTab;
  selectedMentions?: HuddleMentionEntity[];
  onRemoveMention?: (entityType: string, entityId: string) => void;
  showMentionedPeople?: boolean;
  onToggleShowMentionedPeople?: (show: boolean) => void;
  onClose: () => void;
  onAddMention: (mention: HuddleMentionEntity) => void;
  onAddSticker: (sticker: HuddleStickerItem) => void;
}) {
  const { colors } = useTheme();
  const [tab, setTab] = useState<DrawerTab>(initialTab || 'mentions');

  useEffect(() => {
    if (visible) {
      setTab(initialTab || 'mentions');
    }
  }, [visible, initialTab]);

  // Mentions state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<
    Array<{
      key: string;
      entityType: 'user' | 'player' | 'team' | 'academy' | 'tournament';
      entityId: string;
      name: string;
      username?: string;
      subtitle: string;
      sportType: string;
      avatarUrl: string;
      isVerified: boolean;
    }>
  >([]);
  const [searching, setSearching] = useState(false);

  // Poll state
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptA, setPollOptA] = useState('');
  const [pollOptB, setPollOptB] = useState('');

  // Question box state
  const [askPrompt, setAskPrompt] = useState('');

  // Live score stickers
  const [liveMatches, setLiveMatches] = useState<
    Array<{ id: string; title: string; subtitle: string; scoreLine: string }>
  >([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (tab === 'mentions') {
      const timer = setTimeout(() => {
        setSearching(true);
        communityApi
          .searchHuddleMentions(query, 'all')
          .then(setResults)
          .catch(() => setResults([]))
          .finally(() => setSearching(false));
      }, 220);
      return () => clearTimeout(timer);
    }
    if (tab === 'scores') {
      setLoadingMatches(true);
      homeApi
        .getStreams()
        .then((list) => {
          const mapped = (list || []).slice(0, 10).map((s) => {
            const teamA = s.teamAName || 'Team A';
            const teamB = s.teamBName || 'Team B';
            const title = s.matchTitle || `${teamA} vs ${teamB}`;
            const scoreA = s.score?.teamAScore;
            const scoreB = s.score?.teamBScore;
            return {
              id: s.id,
              title,
              subtitle: `${s.gameName || s.score?.sportType || 'Match'} · ${s.status || 'LIVE'}`,
              scoreLine:
                scoreA !== undefined && scoreB !== undefined
                  ? `${teamA} ${scoreA} - ${scoreB} ${teamB}`
                  : title,
            };
          });
          setLiveMatches(mapped);
        })
        .catch(() => setLiveMatches([]))
        .finally(() => setLoadingMatches(false));
    }
    return undefined;
  }, [visible, tab, query]);

  const handleAddPoll = () => {
    const q = pollQuestion.trim();
    const a = pollOptA.trim();
    const b = pollOptB.trim();
    if (!q || !a || !b) return;
    onAddSticker({
      id: `stk_poll_${Date.now()}`,
      type: 'poll',
      question: q,
      options: [
        { id: 'opt_a', text: a, votes: 0 },
        { id: 'opt_b', text: b, votes: 0 },
      ],
    });
    setPollQuestion('');
    setPollOptA('');
    setPollOptB('');
    onClose();
  };

  const handleAddQuestion = () => {
    const prompt = askPrompt.trim();
    if (!prompt) return;
    onAddSticker({
      id: `stk_q_${Date.now()}`,
      type: 'question',
      question: prompt,
      label: prompt,
    });
    setAskPrompt('');
    onClose();
  };

  const tabs: Array<{ key: DrawerTab; label: string; icon: React.ReactNode }> = [
    { key: 'mentions', label: 'Mention', icon: <AtSign size={14} color={tab === 'mentions' ? '#FFFFFF' : colors.muted} /> },
    { key: 'poll', label: 'Poll', icon: <BarChart3 size={14} color={tab === 'poll' ? '#FFFFFF' : colors.muted} /> },
    { key: 'question', label: 'Ask', icon: <HelpCircle size={14} color={tab === 'question' ? '#FFFFFF' : colors.muted} /> },
    { key: 'scores', label: 'Live Score', icon: <Radio size={14} color={tab === 'scores' ? '#FFFFFF' : colors.muted} /> },
    { key: 'emoji', label: 'Stickers', icon: <Sparkles size={14} color={tab === 'emoji' ? '#FFFFFF' : colors.muted} /> },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>
              Stickers & Mentions
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsRow}
          >
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  style={[
                    styles.tabChip,
                    {
                      backgroundColor: active ? colors.brand : colors.surfaceMuted,
                      borderColor: active ? colors.brand : colors.border,
                    },
                  ]}
                >
                  {t.icon}
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: active ? '#FFFFFF' : colors.text,
                    }}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView contentContainerStyle={styles.body}>
            {tab === 'mentions' ? (
              <>
                <View
                  style={[
                    styles.searchBox,
                    { backgroundColor: colors.inputBg, borderColor: colors.border },
                  ]}
                >
                  <Search size={15} color={colors.muted} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search players, teams, academies, tournaments..."
                    placeholderTextColor={colors.muted}
                    style={{ flex: 1, color: colors.text, fontSize: 13.5 }}
                  />
                </View>
                {onToggleShowMentionedPeople ? (
                  <Pressable
                    onPress={() => onToggleShowMentionedPeople(!showMentionedPeople)}
                    style={[
                      styles.privacyToggleRow,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {showMentionedPeople ? (
                      <Eye size={16} color={colors.brand} />
                    ) : (
                      <EyeOff size={16} color={colors.brand} />
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text }}>
                        Show Mentioned People to Others
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.muted, marginTop: 1 }}>
                        Teams, Academies &amp; Tournaments stay visible to all
                      </Text>
                    </View>
                    <Switch
                      value={showMentionedPeople}
                      onValueChange={onToggleShowMentionedPeople}
                      trackColor={{ false: '#64748B', true: colors.brand }}
                      thumbColor="#FFFFFF"
                    />
                  </Pressable>
                ) : null}

                {Array.isArray(selectedMentions) && selectedMentions.length > 0 ? (
                  <View style={{ marginBottom: 8 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.muted, marginBottom: 6 }}>
                      Mentioned ({selectedMentions.length})
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6, paddingBottom: 2 }}
                    >
                      {selectedMentions.map((m) => (
                        <Pressable
                          key={`sel-${m.entityType}:${m.entityId}`}
                          onPress={() => onRemoveMention?.(m.entityType, m.entityId)}
                          style={[
                            styles.selectedChip,
                            {
                              backgroundColor: colors.brandSoft,
                              borderColor: colors.brandBorder,
                            },
                          ]}
                        >
                          <Text
                            style={{ fontSize: 12, fontWeight: '700', color: colors.brand, maxWidth: 130 }}
                            numberOfLines={1}
                          >
                            @{m.username || m.name}
                          </Text>
                          <X size={12} color={colors.brand} />
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}
                {searching ? (
                  <ActivityIndicator size="small" color={colors.brand} style={{ marginTop: 18 }} />
                ) : results.length === 0 ? (
                  <Text style={[styles.empty, { color: colors.muted }]}>
                    No matching profiles found.
                  </Text>
                ) : (
                  results.map((r) => {
                    const isMulti = Array.isArray(selectedMentions);
                    const isSelected =
                      isMulti &&
                      selectedMentions.some(
                        (m) =>
                          m.entityType === r.entityType &&
                          m.entityId === r.entityId
                      );
                    return (
                      <Pressable
                        key={r.key}
                        onPress={() => {
                          if (isSelected && onRemoveMention) {
                            onRemoveMention(r.entityType, r.entityId);
                            return;
                          }
                          onAddMention({
                            entityType: r.entityType,
                            entityId: r.entityId,
                            name: r.name,
                            username: r.username,
                            avatarUrl: r.avatarUrl,
                            sportType: r.sportType,
                            isVerified: r.isVerified,
                          });
                          if (!isMulti) {
                            onClose();
                          }
                        }}
                        style={[styles.row, { borderBottomColor: colors.border }]}
                      >
                        <TeamAvatar name={r.name} logoUrl={r.avatarUrl} size={36} />
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                              {r.name}
                            </Text>
                            {r.isVerified ? (
                              <BadgeCheck size={14} color={colors.brand} />
                            ) : null}
                          </View>
                          <Text style={[styles.rowSub, { color: colors.muted }]} numberOfLines={1}>
                            {r.subtitle || r.entityType.toUpperCase()}
                          </Text>
                        </View>
                        {isMulti ? (
                          <View
                            style={[
                              styles.togglePill,
                              {
                                backgroundColor: isSelected ? colors.brand : colors.surfaceMuted,
                                borderColor: isSelected ? colors.brand : colors.border,
                              },
                            ]}
                          >
                            {isSelected ? (
                              <>
                                <Check size={12} color="#FFFFFF" />
                                <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
                                  Added
                                </Text>
                              </>
                            ) : (
                              <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700' }}>
                                Add
                              </Text>
                            )}
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })
                )}
                {Array.isArray(selectedMentions) ? (
                  <Pressable
                    onPress={onClose}
                    style={[styles.submitBtn, { backgroundColor: colors.brand, marginTop: 12 }]}
                  >
                    <Text style={styles.submitText}>
                      {selectedMentions.length > 0
                        ? `Done (${selectedMentions.length} mentioned)`
                        : 'Done'}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            ) : tab === 'poll' ? (
              <View style={{ gap: 10 }}>
                <TextInput
                  value={pollQuestion}
                  onChangeText={setPollQuestion}
                  placeholder="Ask a poll question (e.g. Who wins tonight?)"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                />
                <TextInput
                  value={pollOptA}
                  onChangeText={setPollOptA}
                  placeholder="Option 1"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                />
                <TextInput
                  value={pollOptB}
                  onChangeText={setPollOptB}
                  placeholder="Option 2"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                />
                <Pressable
                  disabled={!pollQuestion.trim() || !pollOptA.trim() || !pollOptB.trim()}
                  onPress={handleAddPoll}
                  style={[
                    styles.submitBtn,
                    {
                      backgroundColor: colors.brand,
                      opacity: pollQuestion.trim() && pollOptA.trim() && pollOptB.trim() ? 1 : 0.45,
                    },
                  ]}
                >
                  <Text style={styles.submitText}>Add Poll Sticker</Text>
                </Pressable>
              </View>
            ) : tab === 'question' ? (
              <View style={{ gap: 10 }}>
                <TextInput
                  value={askPrompt}
                  onChangeText={setAskPrompt}
                  placeholder="Ask viewers anything..."
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                />
                <Pressable
                  disabled={!askPrompt.trim()}
                  onPress={handleAddQuestion}
                  style={[
                    styles.submitBtn,
                    { backgroundColor: colors.brand, opacity: askPrompt.trim() ? 1 : 0.45 },
                  ]}
                >
                  <Text style={styles.submitText}>Add Question Box</Text>
                </Pressable>
              </View>
            ) : tab === 'scores' ? (
              loadingMatches ? (
                <ActivityIndicator size="small" color={colors.brand} style={{ marginTop: 18 }} />
              ) : liveMatches.length === 0 ? (
                <Text style={[styles.empty, { color: colors.muted }]}>
                  No matches available right now.
                </Text>
              ) : (
                liveMatches.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      onAddSticker({
                        id: `stk_score_${m.id}_${Date.now()}`,
                        type: 'live_score',
                        label: `🏏 ${m.scoreLine}`,
                        meta: { streamId: m.id, title: m.title },
                      });
                      onClose();
                    }}
                    style={[styles.row, { borderBottomColor: colors.border }]}
                  >
                    <Trophy size={18} color={colors.brand} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                        {m.scoreLine}
                      </Text>
                      <Text style={[styles.rowSub, { color: colors.muted }]} numberOfLines={1}>
                        {m.subtitle}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )
            ) : (
              <View style={styles.emojiGrid}>
                {QUICK_EMOJIS.map((em) => (
                  <Pressable
                    key={em}
                    onPress={() => {
                      onAddSticker({
                        id: `stk_em_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                        type: 'emoji',
                        label: em,
                      });
                      onClose();
                    }}
                    style={[styles.emojiCell, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
                  >
                    <Text style={{ fontSize: 28 }}>{em}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    height: '68%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 16, fontWeight: '800' },
  tabsRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8, maxHeight: 54 },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  body: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 6 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 12, marginTop: 1 },
  empty: { textAlign: 'center', paddingVertical: 26, fontSize: 13 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  submitBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  emojiCell: {
    width: '22%',
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  privacyToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
});

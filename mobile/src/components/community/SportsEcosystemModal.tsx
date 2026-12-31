import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Award,
  Film,
  Flame,
  History,
  Plus,
  Users,
  X,
} from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../api/client';
import {
  huddleEcosystemApi,
  type AchievementSuggestionItem,
  type HuddleChallengeItem,
  type MatchMemoryItem,
  type ReplayClipItem,
  type TeamHuddleItem,
} from '../../services/huddleEcosystemApi';
import { triggerLightHaptic } from '../../utils/haptics';

type HubTab = 'team' | 'memories' | 'challenges' | 'replays' | 'achievements';

interface SportsEcosystemModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectSuggestion?: (item: { title: string; subtitle?: string; kind: string }) => void;
}

export function SportsEcosystemModal({
  visible,
  onClose,
  onSelectSuggestion,
}: SportsEcosystemModalProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [tab, setTab] = useState<HubTab>('team');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [teamHuddles, setTeamHuddles] = useState<TeamHuddleItem[]>([]);
  const [memories, setMemories] = useState<MatchMemoryItem[]>([]);
  const [challenges, setChallenges] = useState<HuddleChallengeItem[]>([]);
  const [clips, setClips] = useState<ReplayClipItem[]>([]);
  const [achievements, setAchievements] = useState<AchievementSuggestionItem[]>([]);

  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const tabs: Array<{ key: HubTab; label: string; Icon: typeof Users }> = [
    { key: 'team', label: tr('Team', 'टीम'), Icon: Users },
    { key: 'memories', label: tr('Memories', 'यादें'), Icon: History },
    { key: 'challenges', label: tr('Challenges', 'चैलेंज'), Icon: Flame },
    { key: 'replays', label: tr('Replays', 'रीप्ले'), Icon: Film },
    { key: 'achievements', label: tr('Moments', 'उपलब्धि'), Icon: Award },
  ];

  const loadTab = useCallback(async (activeTab: HubTab) => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'team') {
        if (!user) {
          setTeamHuddles([]);
          return;
        }
        setTeamHuddles(await huddleEcosystemApi.getTeamHuddles());
      } else if (activeTab === 'memories') {
        setMemories(await huddleEcosystemApi.getMemories());
      } else if (activeTab === 'challenges') {
        setChallenges(await huddleEcosystemApi.getChallenges());
      } else if (activeTab === 'replays') {
        if (!user) {
          setClips([]);
          return;
        }
        setClips(await huddleEcosystemApi.getReplayClips());
      } else if (activeTab === 'achievements') {
        if (!user) {
          setAchievements([]);
          return;
        }
        setAchievements(await huddleEcosystemApi.getAchievementSuggestions());
      }
    } catch (err) {
      setError(extractApiError(err, tr('Unable to load data.', 'डेटा लोड नहीं हो सका।')));
    } finally {
      setLoading(false);
    }
  }, [user, tr]);

  useEffect(() => {
    if (visible) void loadTab(tab);
  }, [visible, tab, loadTab]);

  const handleCreateChallenge = async () => {
    const clean = newChallengeTitle.trim();
    if (!clean || creating) return;
    if (!user) {
      showToast(tr('Sign in to start a challenge.', 'चैलेंज शुरू करने के लिए साइन इन करें।'), 'err');
      return;
    }
    setCreating(true);
    try {
      await huddleEcosystemApi.createChallenge({ title: clean });
      setNewChallengeTitle('');
      showToast(tr('Challenge created!', 'चैलेंज बन गया!'), 'ok');
      void loadTab('challenges');
    } catch (err) {
      showToast(extractApiError(err, tr('Could not create challenge.', 'चैलेंज नहीं बन सका।')), 'err');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{tr('Sports Huddle Hub', 'स्पोर्ट्स हडल हब')}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabRow}
          >
            {tabs.map(({ key, label, Icon }) => {
              const active = tab === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    triggerLightHaptic();
                    setTab(key);
                  }}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Icon size={14} color={active ? colors.white : colors.textBody} />
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {tab === 'challenges' && user ? (
              <View style={styles.inlineCreate}>
                <TextInput
                  value={newChallengeTitle}
                  onChangeText={setNewChallengeTitle}
                  placeholder={tr('Start a new sports challenge...', 'नया चैलेंज शुरू करें...')}
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
                <Pressable
                  disabled={creating || !newChallengeTitle.trim()}
                  onPress={() => void handleCreateChallenge()}
                  style={[styles.addBtn, (!newChallengeTitle.trim() || creating) && { opacity: 0.45 }]}
                >
                  <Plus size={18} color={colors.white} />
                </Pressable>
              </View>
            ) : null}

            {loading ? (
              <View style={styles.center}>
                <ActivityIndicator size="small" color={colors.brand} />
              </View>
            ) : error ? (
              <View style={styles.center}>
                <Text style={styles.errText}>{error}</Text>
                <Pressable onPress={() => void loadTab(tab)} style={styles.retryBtn}>
                  <Text style={styles.retryText}>{tr('Retry', 'पुनः प्रयास')}</Text>
                </Pressable>
              </View>
            ) : tab === 'team' ? (
              teamHuddles.length === 0 ? (
                <EmptyState text={tr('No active team huddles yet.', 'अभी कोई टीम हडल नहीं है।')} colors={colors} />
              ) : (
                teamHuddles.map((th) => (
                  <View key={th.id} style={styles.itemCard}>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemTitle}>{th.title}</Text>
                      <Text style={styles.itemSub}>
                        {th.teamName || 'Squad'} · {th.contributionsCount ?? th.contributions?.length ?? 0} clips
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        onSelectSuggestion?.({ title: th.title, subtitle: th.teamName, kind: 'team_huddle' });
                        onClose();
                      }}
                      style={styles.actionPill}
                    >
                      <Text style={styles.actionPillText}>{tr('Open', 'खोलें')}</Text>
                    </Pressable>
                  </View>
                ))
              )
            ) : tab === 'memories' ? (
              memories.length === 0 ? (
                <EmptyState text={tr('No match memories published yet.', 'अभी कोई मैच मेमोरी नहीं है।')} colors={colors} />
              ) : (
                memories.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      onSelectSuggestion?.({ title: m.title, subtitle: m.scoreSummary || m.sportType, kind: 'memory' });
                      onClose();
                    }}
                    style={styles.itemCard}
                  >
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemTitle}>{m.title}</Text>
                      <Text style={styles.itemSub}>
                        {[m.sportType, m.scoreSummary].filter(Boolean).join(' · ') || 'Match Memory'}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )
            ) : tab === 'challenges' ? (
              challenges.length === 0 ? (
                <EmptyState text={tr('No active challenges right now.', 'अभी कोई चैलेंज उपलब्ध नहीं है।')} colors={colors} />
              ) : (
                challenges.map((ch) => (
                  <View key={ch.id} style={styles.itemCard}>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemTitle}>{ch.title}</Text>
                      <Text style={styles.itemSub}>
                        {[ch.sportType, `${ch.responsesCount ?? 0} entries`].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        onSelectSuggestion?.({ title: ch.title, subtitle: ch.prompt, kind: 'challenge' });
                        onClose();
                      }}
                      style={styles.actionPill}
                    >
                      <Text style={styles.actionPillText}>{tr('Join', 'जॉइन')}</Text>
                    </Pressable>
                  </View>
                ))
              )
            ) : tab === 'replays' ? (
              clips.length === 0 ? (
                <EmptyState text={tr('No replay clips available yet.', 'अभी कोई रीप्ले क्लिप उपलब्ध नहीं है।')} colors={colors} />
              ) : (
                clips.map((cl) => (
                  <Pressable
                    key={cl.id}
                    onPress={() => {
                      onSelectSuggestion?.({ title: cl.title, subtitle: cl.eventType || cl.sportType, kind: 'replay' });
                      onClose();
                    }}
                    style={styles.itemCard}
                  >
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemTitle}>{cl.title}</Text>
                      <Text style={styles.itemSub}>
                        {[cl.eventType, cl.sportType].filter(Boolean).join(' · ') || 'Replay Clip'}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )
            ) : achievements.length === 0 ? (
              <EmptyState text={tr('No new verified milestones suggested yet.', 'अभी कोई नई उपलब्धि उपलब्ध नहीं है।')} colors={colors} />
            ) : (
              achievements.map((ach) => (
                <Pressable
                  key={ach.id}
                  onPress={() => {
                    onSelectSuggestion?.({
                      title: ach.title,
                      subtitle: ach.metricValue || ach.subtitle,
                      kind: 'achievement',
                    });
                    onClose();
                  }}
                  style={styles.itemCard}
                >
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{ach.title}</Text>
                    <Text style={styles.itemSub}>
                      {[ach.sport, ach.metricValue || ach.subtitle].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <View style={styles.actionPill}>
                    <Text style={styles.actionPillText}>{tr('Use', 'लगाएं')}</Text>
                  </View>
                </Pressable>
              ))
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function EmptyState({ text, colors }: { text: string; colors: ThemePalette }) {
  return (
    <View style={{ padding: 28, alignItems: 'center' }}>
      <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.scrim,
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      borderTopWidth: 1,
      borderColor: colors.borderStrong,
      maxHeight: '80%',
      paddingBottom: 24,
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginTop: 10,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingVertical: 12,
    },
    title: {
      fontSize: 17,
      fontWeight: '800',
      color: colors.text,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tabRow: {
      paddingHorizontal: 14,
      paddingBottom: 10,
      gap: 8,
    },
    tabBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.surfaceMuted,
    },
    tabBtnActive: {
      backgroundColor: colors.brand,
    },
    tabText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: colors.textBody,
    },
    tabTextActive: {
      color: colors.white,
    },
    body: {
      paddingHorizontal: 14,
      paddingTop: 6,
      gap: 10,
    },
    inlineCreate: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 4,
    },
    input: {
      flex: 1,
      minHeight: 42,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.inputBg,
      paddingHorizontal: 12,
      color: colors.text,
      fontSize: 13.5,
    },
    addBtn: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 14,
      borderRadius: 14,
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    itemInfo: {
      flex: 1,
      gap: 3,
    },
    itemTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    itemSub: {
      fontSize: 12,
      color: colors.muted,
    },
    actionPill: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: colors.brandSoft,
    },
    actionPillText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.brand,
    },
    center: {
      padding: 28,
      alignItems: 'center',
      gap: 10,
    },
    errText: {
      fontSize: 13,
      color: colors.dangerText,
      textAlign: 'center',
    },
    retryBtn: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.brand,
    },
    retryText: {
      color: colors.white,
      fontSize: 13,
      fontWeight: '700',
    },
  });

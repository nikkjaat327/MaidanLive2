import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import {
  ArrowLeft,
  ChevronRight,
  Monitor,
  Radio,
  RotateCcw,
  Shield,
  Sliders,
  Trophy,
  Users,
} from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../src/context/ThemeContext';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useToast } from '../src/context/ToastContext';
import { customerApi, extractApiError } from '../src/api/client';
import { triggerLightHaptic } from '../src/utils/haptics';

interface MatchRow {
  id: string;
  teamAName: string;
  teamBName: string;
  gameName?: string;
  status: string;
  tournamentName?: string;
  score?: {
    teamAScore?: number;
    teamBScore?: number;
  };
}

const STUDIO_PORTALS = [
  {
    key: 'scorer',
    title: 'Live Scoreboard Controller',
    subtitle: 'Score Cricket, Football, Kabaddi & Volleyball live from the ground',
    Icon: Trophy,
  },
  {
    key: 'broadcaster',
    title: 'Broadcaster Studio',
    subtitle: 'Monitor active streams, viewer health, and broadcast controls',
    Icon: Radio,
  },
  {
    key: 'obs',
    title: 'OBS Control Room & Graphics',
    subtitle: 'Control overlays, Preview/Program graphics, and OBS status',
    Icon: Monitor,
  },
  {
    key: 'admin',
    title: 'Admin Operations & Moderation',
    subtitle: 'Review reports, player/academy verifications, sponsors, and logs',
    Icon: Shield,
  },
];

export default function StudioHubScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [tab, setTab] = useState<'scorer' | 'portals'>('scorer');
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<MatchRow | null>(null);
  const [scoreBusy, setScoreBusy] = useState(false);

  const loadMatches = useCallback(async () => {
    try {
      const { data } = await customerApi.get('/live');
      const raw = Array.isArray(data?.streams) ? data.streams : Array.isArray(data) ? data : [];
      setMatches(
        raw.map((m: any) => ({
          id: String(m.id || m._id || ''),
          teamAName: m.teamAName || 'Team A',
          teamBName: m.teamBName || 'Team B',
          gameName: m.gameName || 'Match',
          status: m.status || 'UPCOMING',
          tournamentName: m.tournamentName || '',
          score: m.score || {},
        }))
      );
    } catch {
      setMatches([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  const handleQuickScore = async (team: 'A' | 'B', delta: number) => {
    if (!selected || scoreBusy) return;
    triggerLightHaptic();
    setScoreBusy(true);
    try {
      const nextA = Math.max(0, Number(selected.score?.teamAScore || 0) + (team === 'A' ? delta : 0));
      const nextB = Math.max(0, Number(selected.score?.teamBScore || 0) + (team === 'B' ? delta : 0));
      await customerApi.patch(`/live/${encodeURIComponent(selected.id)}/score`, {
        teamAScore: nextA,
        teamBScore: nextB,
      });
      setSelected((prev) =>
        prev ? { ...prev, score: { teamAScore: nextA, teamBScore: nextB } } : null
      );
      showToast(tr('Score updated live!', 'स्कोर लाइव अपडेट हो गया!'), 'ok');
      void loadMatches();
    } catch (err) {
      showToast(
        extractApiError(
          err,
          tr('Admin/scorer role required to update live scores.', 'स्कोर बदलने के लिए ऑर्गनाइज़र/स्कोरर परमिशन ज़रूरी है।')
        ),
        'err'
      );
    } finally {
      setScoreBusy(false);
    }
  };

  const handleUndo = async () => {
    if (!selected || scoreBusy) return;
    triggerLightHaptic();
    setScoreBusy(true);
    try {
      await customerApi.post(`/live/${encodeURIComponent(selected.id)}/score/undo`);
      showToast(tr('Last score action undone.', 'पिछला स्कोर अपडेट हटा दिया गया।'), 'ok');
      void loadMatches();
    } catch (err) {
      showToast(
        extractApiError(err, tr('Unable to undo right now.', 'अभी अनडू नहीं हो सका।')),
        'err'
      );
    } finally {
      setScoreBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{tr('Broadcast & Scorer Studio', 'ब्रॉडकास्ट और स्कोरर स्टूडियो')}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {user?.role ? `Role · ${user.role}` : tr('Organizer tools', 'ऑर्गनाइज़र टूल्स')}
          </Text>
        </View>
      </View>

      <View style={styles.switchRow}>
        <Pressable
          onPress={() => setTab('scorer')}
          style={[styles.switchBtn, tab === 'scorer' && styles.switchActive]}
        >
          <Trophy size={14} color={tab === 'scorer' ? colors.white : colors.textBody} />
          <Text style={[styles.switchText, tab === 'scorer' && styles.switchTextActive]}>
            {tr('Live Scorer', 'लाइव स्कोरर')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('portals')}
          style={[styles.switchBtn, tab === 'portals' && styles.switchActive]}
        >
          <Sliders size={14} color={tab === 'portals' ? colors.white : colors.textBody} />
          <Text style={[styles.switchText, tab === 'portals' && styles.switchTextActive]}>
            {tr('Portals', 'पोर्टल्स')}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadMatches();
            }}
            tintColor={colors.brand}
          />
        }
      >
        {tab === 'scorer' ? (
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : matches.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.muted}>
                {tr('No matches available for live scoring.', 'लाइव स्कोरिंग के लिए अभी कोई मैच नहीं है।')}
              </Text>
            </View>
          ) : (
            matches.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => setSelected(m)}
                style={styles.card}
              >
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {m.teamAName} vs {m.teamBName}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={1}>
                    {[m.gameName, m.status, m.tournamentName].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <Text style={styles.scoreBadge}>
                  {m.score?.teamAScore ?? 0} - {m.score?.teamBScore ?? 0}
                </Text>
              </Pressable>
            ))
          )
        ) : (
          STUDIO_PORTALS.map(({ key, title, subtitle, Icon }) => (
            <View key={key} style={styles.portalCard}>
              <View style={styles.portalIcon}>
                <Icon size={20} color={colors.brand} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.cardTitle}>{title}</Text>
                <Text style={styles.cardSub}>{subtitle}</Text>
              </View>
              <ChevronRight size={18} color={colors.muted} />
            </View>
          ))
        )}
      </ScrollView>

      {/* Quick Mobile Scoring Sheet */}
      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSelected(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            {selected ? (
              <>
                <Text style={styles.sheetTitle}>
                  {selected.teamAName} vs {selected.teamBName}
                </Text>
                <Text style={styles.sheetSub}>
                  {selected.gameName} · {selected.status}
                </Text>

                <View style={styles.scorePad}>
                  <View style={styles.teamPad}>
                    <Text style={styles.padTeamName} numberOfLines={1}>{selected.teamAName}</Text>
                    <Text style={styles.padScore}>{selected.score?.teamAScore ?? 0}</Text>
                    <View style={styles.deltaRow}>
                      {[1, 2, 4, 6].map((d) => (
                        <Pressable
                          key={`A-${d}`}
                          disabled={scoreBusy}
                          onPress={() => void handleQuickScore('A', d)}
                          style={styles.deltaBtn}
                        >
                          <Text style={styles.deltaText}>+{d}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  <View style={styles.teamPad}>
                    <Text style={styles.padTeamName} numberOfLines={1}>{selected.teamBName}</Text>
                    <Text style={styles.padScore}>{selected.score?.teamBScore ?? 0}</Text>
                    <View style={styles.deltaRow}>
                      {[1, 2, 4, 6].map((d) => (
                        <Pressable
                          key={`B-${d}`}
                          disabled={scoreBusy}
                          onPress={() => void handleQuickScore('B', d)}
                          style={styles.deltaBtn}
                        >
                          <Text style={styles.deltaText}>+{d}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                </View>

                <Pressable
                  disabled={scoreBusy}
                  onPress={() => void handleUndo()}
                  style={styles.undoBtn}
                >
                  <RotateCcw size={15} color={colors.text} />
                  <Text style={styles.undoText}>{tr('Undo Last Event', 'पिछला स्कोर अनडू करें')}</Text>
                </Pressable>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      backgroundColor: colors.headerBg,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: { fontSize: 16.5, fontWeight: '800', color: colors.text },
    headerSub: { fontSize: 12, color: colors.muted },
    switchRow: {
      flexDirection: 'row',
      margin: 14,
      padding: 4,
      borderRadius: 12,
      backgroundColor: colors.surfaceMuted,
      gap: 4,
    },
    switchBtn: {
      flex: 1,
      minHeight: 38,
      borderRadius: 9,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    switchActive: { backgroundColor: colors.brand },
    switchText: { fontSize: 13, fontWeight: '700', color: colors.textBody },
    switchTextActive: { color: colors.white },
    content: { paddingHorizontal: 14, paddingBottom: 32, gap: 10 },
    center: { padding: 32, alignItems: 'center' },
    muted: { fontSize: 13, color: colors.muted, textAlign: 'center' },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTitle: { fontSize: 14.5, fontWeight: '700', color: colors.text },
    cardSub: { fontSize: 12, color: colors.muted, lineHeight: 16 },
    scoreBadge: {
      fontSize: 15,
      fontWeight: '900',
      color: colors.brand,
      fontVariant: ['tabular-nums'],
    },
    portalCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    portalIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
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
      padding: 18,
      paddingBottom: 32,
      gap: 12,
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
    },
    sheetTitle: { fontSize: 16.5, fontWeight: '800', color: colors.text, textAlign: 'center' },
    sheetSub: { fontSize: 12, color: colors.muted, textAlign: 'center' },
    scorePad: { gap: 12, marginTop: 4 },
    teamPad: {
      backgroundColor: colors.surfaceElevated,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      alignItems: 'center',
      gap: 8,
    },
    padTeamName: { fontSize: 14, fontWeight: '700', color: colors.text },
    padScore: {
      fontSize: 32,
      fontWeight: '900',
      color: colors.brand,
      fontVariant: ['tabular-nums'],
    },
    deltaRow: { flexDirection: 'row', gap: 8 },
    deltaBtn: {
      minWidth: 52,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deltaText: { fontSize: 14, fontWeight: '800', color: colors.white },
    undoBtn: {
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surfaceElevated,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    undoText: { fontSize: 13.5, fontWeight: '700', color: colors.text },
  });

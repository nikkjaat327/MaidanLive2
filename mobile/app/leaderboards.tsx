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
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  Shield,
  Star,
  Target,
  Trophy,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react-native';
import { homeApi } from '../src/services/homeApi';
import { useLanguage } from '../src/context/LanguageContext';
import {
  LeaderboardEntry,
  leaderboardsApi,
} from '../src/services/leaderboardsApi';
import { extractApiError } from '../src/api/client';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';
import { SPORT_KEYS } from '../src/utils/formatters';
import { TeamAvatar } from '../src/components/home/TeamAvatar';

type BoardMode = 'players' | 'teams';

type MetricKey =
  | 'runs'
  | 'wickets'
  | 'totalKabaddiPoints'
  | 'raidPoints'
  | 'tacklePoints'
  | 'goals'
  | 'assists'
  | 'attackPoints'
  | 'blockPoints'
  | 'serveAces'
  | 'mvpAwards'
  | 'matches';

interface MetricConfig {
  key: MetricKey;
  label: string;
  unit: string;
  icon: typeof BarChart3;
}

const METRICS_BY_SPORT: Record<string, MetricConfig[]> = {
  Cricket: [
    { key: 'runs', label: 'Most Runs', unit: 'Runs', icon: BarChart3 },
    { key: 'wickets', label: 'Most Wickets', unit: 'Wickets', icon: Target },
    { key: 'mvpAwards', label: 'MVP', unit: 'MVP', icon: Star },
    { key: 'matches', label: 'Matches', unit: 'Matches', icon: Calendar },
  ],
  Kabaddi: [
    { key: 'totalKabaddiPoints', label: 'Total Pts', unit: 'Pts', icon: BarChart3 },
    { key: 'raidPoints', label: 'Raid Pts', unit: 'Raid', icon: Zap },
    { key: 'tacklePoints', label: 'Tackle Pts', unit: 'Tackle', icon: Shield },
    { key: 'mvpAwards', label: 'MVP', unit: 'MVP', icon: Star },
  ],
  Football: [
    { key: 'goals', label: 'Most Goals', unit: 'Goals', icon: BarChart3 },
    { key: 'assists', label: 'Assists', unit: 'Assists', icon: Users },
    { key: 'mvpAwards', label: 'MVP', unit: 'MVP', icon: Star },
    { key: 'matches', label: 'Matches', unit: 'Matches', icon: Calendar },
  ],
  Volleyball: [
    { key: 'attackPoints', label: 'Attack Pts', unit: 'Pts', icon: BarChart3 },
    { key: 'blockPoints', label: 'Blocks', unit: 'Blocks', icon: Shield },
    { key: 'serveAces', label: 'Aces', unit: 'Aces', icon: Zap },
    { key: 'mvpAwards', label: 'MVP', unit: 'MVP', icon: Star },
  ],
};

interface TeamRankRow {
  key: string;
  teamId?: string | null;
  teamName: string;
  logoUrl: string;
  city: string;
  playersCount: number;
  matches: number;
  runs: number;
  wickets: number;
  totalKabaddiPoints: number;
  raidPoints: number;
  tacklePoints: number;
  goals: number;
  assists: number;
  attackPoints: number;
  blockPoints: number;
  serveAces: number;
  mvpAwards: number;
}

function getMetricValue(row: LeaderboardEntry | TeamRankRow, key: MetricKey): number {
  return Number(row[key] ?? 0);
}

function CrownBadge({ rank }: { rank: 1 | 2 | 3 }) {
  const styles = useScreenStyles();
  const fill = rank === 1 ? '#F5B82E' : rank === 2 ? '#B5C0CE' : '#C97D45';
  const stroke = rank === 1 ? '#D99214' : rank === 2 ? '#8D9BAE' : '#A25C2A';
  return (
    <View style={styles.crownWrap}>
      <Svg width={36} height={31} viewBox="0 0 40 34">
        <Path
          d="M5 27L2 10L12 17L20 6L28 17L38 10L35 27Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <Rect
          x={5}
          y={27}
          width={30}
          height={4.5}
          rx={2}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.2}
        />
        <Circle cx={2} cy={8.5} r={2.2} fill={fill} stroke={stroke} strokeWidth={1} />
        <Circle cx={20} cy={4.2} r={2.4} fill={fill} stroke={stroke} strokeWidth={1} />
        <Circle cx={38} cy={8.5} r={2.2} fill={fill} stroke={stroke} strokeWidth={1} />
      </Svg>
      <Text style={styles.crownRankText}>{rank}</Text>
    </View>
  );
}

function LaurelWreath({ rank }: { rank: 1 | 2 | 3 }) {
  const color = rank === 1 ? '#E0A519' : rank === 2 ? '#94A3B8' : '#B86E38';
  return (
    <Svg width={32} height={27} viewBox="0 0 44 36">
      <G fill={color} opacity={0.92}>
        <Ellipse cx={9} cy={11} rx={4.2} ry={2} transform="rotate(-40 9 11)" />
        <Ellipse cx={7} cy={17.5} rx={4.2} ry={2} transform="rotate(-12 7 17.5)" />
        <Ellipse cx={9} cy={24} rx={4.2} ry={2} transform="rotate(24 9 24)" />
        <Ellipse cx={14.5} cy={29} rx={4.2} ry={2} transform="rotate(42 14.5 29)" />
        <Ellipse cx={35} cy={11} rx={4.2} ry={2} transform="rotate(40 35 11)" />
        <Ellipse cx={37} cy={17.5} rx={4.2} ry={2} transform="rotate(12 37 17.5)" />
        <Ellipse cx={35} cy={24} rx={4.2} ry={2} transform="rotate(-24 35 24)" />
        <Ellipse cx={29.5} cy={29} rx={4.2} ry={2} transform="rotate(-42 29.5 29)" />
      </G>
      <Path
        d="M15 30c3.5 3 10.5 3 14 0"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function LeaderboardsScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const [boardMode, setBoardMode] = useState<BoardMode>('players');
  const [sportType, setSportType] = useState<string>('Cricket');
  const [tournamentId, setTournamentId] = useState<string>('');
  const [activeMetric, setActiveMetric] = useState<MetricKey>('runs');
  const [showAll, setShowAll] = useState(false);
  const [tournamentModalOpen, setTournamentModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const tournamentsQuery = useQuery({
    queryKey: ['leaderboards', 'tournaments'],
    queryFn: () => homeApi.getTournaments(),
    staleTime: 60_000,
  });

  const teamsQuery = useQuery({
    queryKey: ['leaderboards', 'teams'],
    queryFn: () => leaderboardsApi.listTeams(),
    staleTime: 60_000,
  });

  const leaderboardsQuery = useQuery({
    queryKey: ['leaderboards', sportType, tournamentId || 'all'],
    queryFn: () =>
      leaderboardsApi.getLeaderboards({
        sportType,
        ...(tournamentId ? { tournamentId } : {}),
      }),
    staleTime: 30_000,
  });

  const metricOptions = useMemo(
    () => METRICS_BY_SPORT[sportType] || METRICS_BY_SPORT.Cricket,
    [sportType]
  );

  useEffect(() => {
    const first = (METRICS_BY_SPORT[sportType] || METRICS_BY_SPORT.Cricket)[0];
    setActiveMetric(first.key);
    setShowAll(false);
  }, [sportType]);

  const activeMetricConfig = useMemo(
    () => metricOptions.find((m) => m.key === activeMetric) || metricOptions[0],
    [metricOptions, activeMetric]
  );

  const tournaments = tournamentsQuery.data ?? [];
  const allTeams = teamsQuery.data ?? [];
  const entries = leaderboardsQuery.data?.entries ?? [];
  const insufficientData = Boolean(leaderboardsQuery.data?.insufficientData);
  const infoMessage = leaderboardsQuery.data?.message;
  const loading = leaderboardsQuery.isPending && !leaderboardsQuery.data;
  const errorMsg = leaderboardsQuery.isError
    ? extractApiError(leaderboardsQuery.error, 'Failed to load leaderboards.')
    : null;

  const { refetch: refetchBoard } = leaderboardsQuery;
  const { refetch: refetchTournaments } = tournamentsQuery;
  const { refetch: refetchTeams } = teamsQuery;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchBoard(), refetchTournaments(), refetchTeams()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchBoard, refetchTournaments, refetchTeams]);

  const teamMetaMap = useMemo(() => {
    const map = new Map<string, { logoUrl: string; city: string }>();
    for (const tm of allTeams) {
      map.set(tm.id, { logoUrl: tm.logoUrl || '', city: tm.city || '' });
    }
    return map;
  }, [allTeams]);

  const sortedPlayers = useMemo(
    () =>
      [...entries].sort((a, b) => {
        const diff =
          getMetricValue(b, activeMetricConfig.key) -
          getMetricValue(a, activeMetricConfig.key);
        if (diff !== 0) return diff;
        return (b.mvpAwards || 0) - (a.mvpAwards || 0);
      }),
    [entries, activeMetricConfig.key]
  );

  const sortedTeams = useMemo(() => {
    const map = new Map<string, TeamRankRow>();
    for (const entry of entries) {
      const tKey = entry.teamId || entry.teamName?.trim() || 'unassigned';
      const meta = entry.teamId ? teamMetaMap.get(entry.teamId) : undefined;
      const existing = map.get(tKey);
      if (!existing) {
        map.set(tKey, {
          key: tKey,
          teamId: entry.teamId || null,
          teamName: entry.teamName || 'Independent Squad',
          logoUrl: meta?.logoUrl || '',
          city: meta?.city || '',
          playersCount: 1,
          matches: entry.matches || 0,
          runs: entry.runs || 0,
          wickets: entry.wickets || 0,
          totalKabaddiPoints: entry.totalKabaddiPoints || 0,
          raidPoints: entry.raidPoints || 0,
          tacklePoints: entry.tacklePoints || 0,
          goals: entry.goals || 0,
          assists: entry.assists || 0,
          attackPoints: entry.attackPoints || 0,
          blockPoints: entry.blockPoints || 0,
          serveAces: entry.serveAces || 0,
          mvpAwards: entry.mvpAwards || 0,
        });
      } else {
        existing.playersCount += 1;
        existing.matches = Math.max(existing.matches, entry.matches || 0);
        existing.runs += entry.runs || 0;
        existing.wickets += entry.wickets || 0;
        existing.totalKabaddiPoints += entry.totalKabaddiPoints || 0;
        existing.raidPoints += entry.raidPoints || 0;
        existing.tacklePoints += entry.tacklePoints || 0;
        existing.goals += entry.goals || 0;
        existing.assists += entry.assists || 0;
        existing.attackPoints += entry.attackPoints || 0;
        existing.blockPoints += entry.blockPoints || 0;
        existing.serveAces += entry.serveAces || 0;
        existing.mvpAwards += entry.mvpAwards || 0;
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const diff =
        getMetricValue(b, activeMetricConfig.key) -
        getMetricValue(a, activeMetricConfig.key);
      if (diff !== 0) return diff;
      return b.mvpAwards - a.mvpAwards;
    });
  }, [entries, teamMetaMap, activeMetricConfig.key]);

  const totalListLength =
    boardMode === 'players' ? sortedPlayers.length : sortedTeams.length;
  const visiblePlayers = showAll ? sortedPlayers : sortedPlayers.slice(0, 5);
  const visibleTeams = showAll ? sortedTeams : sortedTeams.slice(0, 5);

  const selectedTournamentLabel = useMemo(
    () => tournaments.find((t) => t.id === tournamentId)?.name || 'All Tournaments',
    [tournaments, tournamentId]
  );

  const ActiveHeadingIcon = activeMetricConfig.icon;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroEyebrowRow}>
            <Trophy size={15} color="#F5B82E" />
            <Text style={styles.heroEyebrowGold}>MAIDAN</Text>
            <Text style={styles.heroEyebrowOrange}>LIVE</Text>
          </View>
          <Text style={styles.heroTitle}>{tr('Leaderboards', 'लीडरबोर्ड')}</Text>
          <Text style={styles.heroDesc}>
            {tr(
              'Official player and team rankings based on verified match statistics and events.',
              'सत्यापित मैच आंकड़ों और आयोजनों के आधार पर आधिकारिक खिलाड़ी व टीम रैंकिंग।'
            )}
          </Text>
        </View>

        {/* Player / Team Segmented Switch */}
        <View style={styles.segmented}>
          <Pressable
            onPress={() => {
              setBoardMode('players');
              setShowAll(false);
            }}
            style={[styles.segBtn, boardMode === 'players' && styles.segBtnActive]}
          >
            <User
              size={15}
              color={boardMode === 'players' ? COLORS.white : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.segText,
                boardMode === 'players' && styles.segTextActive,
              ]}
            >
              {tr('Players', 'खिलाड़ी')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setBoardMode('teams');
              setShowAll(false);
            }}
            style={[styles.segBtn, boardMode === 'teams' && styles.segBtnActive]}
          >
            <Users
              size={15}
              color={boardMode === 'teams' ? COLORS.white : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.segText,
                boardMode === 'teams' && styles.segTextActive,
              ]}
            >
              {tr('Teams', 'टीमें')}
            </Text>
          </Pressable>
        </View>

        {/* Sport Quick Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sportRow}
        >
          {SPORT_KEYS.map((sp) => {
            const active = sportType === sp;
            return (
              <Pressable
                key={sp}
                onPress={() => setSportType(sp)}
                style={[styles.sportChip, active && styles.sportChipActive]}
              >
                <Text
                  style={[
                    styles.sportChipText,
                    active && styles.sportChipTextActive,
                  ]}
                >
                  {sp}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Tournament Selector */}
        <Pressable
          onPress={() => setTournamentModalOpen(true)}
          style={styles.tournamentSelect}
        >
          <View style={styles.tournamentSelectLeft}>
            <Trophy size={15} color={COLORS.brand} />
            <Text style={styles.tournamentSelectText} numberOfLines={1}>
              {selectedTournamentLabel}
            </Text>
          </View>
          <ChevronDown size={16} color={COLORS.textMuted} />
        </Pressable>

        {/* 4-Column Metric Tiles */}
        <View style={styles.metricsGrid}>
          {metricOptions.map((m) => {
            const active = activeMetricConfig.key === m.key;
            const Icon = m.icon;
            return (
              <Pressable
                key={m.key}
                onPress={() => setActiveMetric(m.key)}
                style={[styles.metricTile, active && styles.metricTileActive]}
              >
                <Icon
                  size={17}
                  color={active ? COLORS.brand : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.metricTileText,
                    active && styles.metricTileTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Error banner when stale data exists */}
        {errorMsg && totalListLength > 0 ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorMsg}</Text>
            <Pressable onPress={() => void refetchBoard()}>
              <Text style={styles.errorRetry}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Content */}
        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.mutedText}>{tr('Loading verified rankings...', 'सत्यापित रैंकिंग लोड हो रही है...')}</Text>
          </View>
        ) : errorMsg && totalListLength === 0 ? (
          <View style={styles.stateBox}>
            <Award size={28} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>{tr('Could not load leaderboards', 'लीडरबोर्ड लोड नहीं हो सका')}</Text>
            <Text style={styles.mutedText}>{errorMsg}</Text>
            <Pressable onPress={() => void refetchBoard()} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{tr('Retry', 'पुनः प्रयास करें')}</Text>
            </Pressable>
          </View>
        ) : insufficientData || totalListLength === 0 ? (
          <View style={styles.stateBox}>
            <Award size={28} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>{tr('No verified stats available yet', 'अभी कोई सत्यापित आंकड़े उपलब्ध नहीं हैं')}</Text>
            <Text style={styles.mutedText}>
              {infoMessage ||
                tr(
                  'Leaderboards stay hidden until verified player match statistics are recorded for this sport or tournament.',
                  'इस खेल या टूर्नामेंट के सत्यापित मैच आंकड़े दर्ज होने तक लीडरबोर्ड छिपा रहेगा।'
                )}
            </Text>
          </View>
        ) : (
          <View style={styles.boardSection}>
            <View style={styles.boardHeader}>
              <View style={styles.boardTitleRow}>
                <ActiveHeadingIcon size={16} color={COLORS.brand} />
                <Text style={styles.boardTitle} numberOfLines={1}>
                  {boardMode === 'players'
                    ? `${tr('Top Players', 'शीर्ष खिलाड़ी')} · ${activeMetricConfig.label}`
                    : `${tr('Top Teams', 'शीर्ष टीमें')} · ${activeMetricConfig.label}`}
                </Text>
              </View>
              {totalListLength > 5 ? (
                <Pressable
                  onPress={() => setShowAll((v) => !v)}
                  style={styles.viewAllBtn}
                >
                  <Text style={styles.viewAllText}>
                    {showAll ? tr('Top 5', 'शीर्ष 5') : tr('View All', 'सभी देखें')}
                  </Text>
                  <ArrowRight size={13} color={COLORS.brand} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.rowsWrap}>
              {boardMode === 'players'
                ? visiblePlayers.map((entry, idx) => (
                    <RankRow
                      key={entry.playerId || `${entry.playerName}-${idx}`}
                      rank={idx + 1}
                      name={entry.playerName}
                      subtitle={entry.teamName || sportType}
                      avatarUrl={entry.avatarUrl}
                      value={getMetricValue(entry, activeMetricConfig.key)}
                      unit={activeMetricConfig.unit}
                      onPress={
                        entry.playerId
                          ? () => router.push(`/players/${entry.playerId}`)
                          : undefined
                      }
                    />
                  ))
                : visibleTeams.map((team, idx) => (
                    <RankRow
                      key={team.key}
                      rank={idx + 1}
                      name={team.teamName}
                      subtitle={[
                        team.city,
                        `${team.playersCount} player${team.playersCount === 1 ? '' : 's'}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                      avatarUrl={team.logoUrl}
                      value={getMetricValue(team, activeMetricConfig.key)}
                      unit={activeMetricConfig.unit}
                      onPress={
                        team.teamId ? () => router.push(`/teams/${team.teamId}`) : undefined
                      }
                    />
                  ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Tournament Picker Modal */}
      <Modal
        visible={tournamentModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTournamentModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setTournamentModalOpen(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Tournament</Text>
              <Pressable
                onPress={() => setTournamentModalOpen(false)}
                hitSlop={10}
              >
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalList}>
              <Pressable
                onPress={() => {
                  setTournamentId('');
                  setShowAll(false);
                  setTournamentModalOpen(false);
                }}
                style={styles.modalOption}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    !tournamentId && styles.modalOptionTextActive,
                  ]}
                >
                  All Tournaments
                </Text>
                {!tournamentId ? <Check size={16} color={COLORS.brand} /> : null}
              </Pressable>

              {tournaments.map((tr) => {
                const selected = tournamentId === tr.id;
                return (
                  <Pressable
                    key={tr.id}
                    onPress={() => {
                      setTournamentId(tr.id);
                      setShowAll(false);
                      setTournamentModalOpen(false);
                    }}
                    style={styles.modalOption}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.modalOptionText,
                          selected && styles.modalOptionTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {tr.name}
                      </Text>
                      {tr.sportType ? (
                        <Text style={styles.modalOptionSub}>{tr.sportType}</Text>
                      ) : null}
                    </View>
                    {selected ? <Check size={16} color={COLORS.brand} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function RankRow({
  rank,
  name,
  subtitle,
  avatarUrl,
  value,
  unit,
  onPress,
}: {
  rank: number;
  name: string;
  subtitle: string;
  avatarUrl?: string;
  value: number;
  unit: string;
  onPress?: () => void;
}) {
  const styles = useScreenStyles();
  const isPodium = rank <= 3;
  const podiumStyle =
    rank === 1
      ? styles.podiumGold
      : rank === 2
      ? styles.podiumSilver
      : rank === 3
      ? styles.podiumBronze
      : null;

  const content = (
    <>
      {isPodium ? (
        <CrownBadge rank={rank as 1 | 2 | 3} />
      ) : (
        <View style={styles.rankSquare}>
          <Text style={styles.rankSquareText}>{rank}</Text>
        </View>
      )}

      <TeamAvatar name={name} logoUrl={avatarUrl} size={isPodium ? 42 : 38} />

      <View style={styles.rankInfo}>
        <Text style={styles.rankName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.rankSub} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      {isPodium ? (
        <View style={styles.podiumRight}>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.podiumVal}>{value}</Text>
            <Text style={styles.podiumUnit}>{unit}</Text>
          </View>
          <LaurelWreath rank={rank as 1 | 2 | 3} />
        </View>
      ) : (
        <View style={styles.stdRight}>
          <Text style={styles.stdVal}>{value}</Text>
          <Text style={styles.stdUnit}>{unit}</Text>
        </View>
      )}
    </>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={[styles.rankRow, isPodium && podiumStyle]}>
        {content}
      </Pressable>
    );
  }
  return <View style={[styles.rankRow, isPodium && podiumStyle]}>{content}</View>;
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  heroCard: {
    backgroundColor: '#0E1526',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(245,184,46,0.28)',
    padding: 18,
    gap: 6,
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  heroEyebrowGold: {
    color: '#F5B82E',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginLeft: 3,
  },
  heroEyebrowOrange: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 26,
    fontWeight: '800',
    fontStyle: 'italic',
  },
  heroDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segBtnActive: {
    backgroundColor: COLORS.brand,
  },
  segText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  segTextActive: {
    color: COLORS.white,
  },
  sportRow: {
    gap: 8,
  },
  sportChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sportChipActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  sportChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  sportChipTextActive: {
    color: COLORS.brand,
  },
  tournamentSelect: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  tournamentSelectLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  tournamentSelectText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  metricTile: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  metricTileActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  metricTileText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  metricTileTextActive: {
    color: COLORS.brand,
  },
  errorBanner: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorBannerText: {
    flex: 1,
    color: '#FCA5A5',
    fontSize: 12,
  },
  errorRetry: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  stateBox: {
    marginTop: 12,
    paddingVertical: 36,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  mutedText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  boardSection: {
    gap: 10,
    marginTop: 2,
  },
  boardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  boardTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minWidth: 0,
  },
  boardTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
  },
  rowsWrap: {
    gap: 8,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  podiumGold: {
    backgroundColor: 'rgba(245,184,46,0.12)',
    borderColor: 'rgba(245,184,46,0.38)',
  },
  podiumSilver: {
    backgroundColor: 'rgba(148,163,184,0.12)',
    borderColor: 'rgba(148,163,184,0.32)',
  },
  podiumBronze: {
    backgroundColor: 'rgba(201,125,69,0.14)',
    borderColor: 'rgba(201,125,69,0.36)',
  },
  crownWrap: {
    width: 36,
    height: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownRankText: {
    position: 'absolute',
    top: 10,
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  rankSquare: {
    width: 36,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankSquareText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  rankInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  rankName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  rankSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  podiumRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  podiumVal: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 20,
  },
  podiumUnit: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  stdRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  stdVal: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  stdUnit: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '72%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  modalList: {
    padding: 12,
    paddingBottom: 28,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalOptionText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOptionTextActive: {
    color: COLORS.brand,
    fontWeight: '800',
  },
  modalOptionSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
});

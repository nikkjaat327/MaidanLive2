import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Calendar,
  ExternalLink,
  ListOrdered,
  MapPin,
  Radio,
  RefreshCw,
  Share2,
  Trophy,
  Users,
} from 'lucide-react-native';
import {
  PointsTableRow,
  TournamentFixtureItem,
  tournamentsApi,
} from '../../src/services/tournamentsApi';
import { leaderboardsApi } from '../../src/services/leaderboardsApi';
import { extractApiError, resolveApiMediaUrl } from '../../src/api/client';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import {
  formatMatchTime,
  formatTournamentDateRange,
} from '../../src/utils/formatters';
import { SportGlyph } from '../../src/components/home/SportGlyph';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { MatchListRow } from '../../src/components/home/HomeCards';
import { TournamentBracket } from '../../src/components/tournaments/TournamentBracket';
import { ApplyTournamentModal } from '../../src/components/tournaments/ApplyTournamentModal';
import { openLocationInMaps } from '../../src/utils/mapLink';

type TabKey = 'matches' | 'fixtures' | 'bracket' | 'standings' | 'leaderboards' | 'teams';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

function extractStreamId(ref: TournamentFixtureItem['liveStreamId']): string {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  return String(ref.id || ref._id || '');
}

export default function TournamentDetailScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tournamentId = typeof id === 'string' ? id : '';

  const [activeTab, setActiveTab] = useState<TabKey>('matches');
  const [fixtureStage, setFixtureStage] = useState<'ALL' | 'LEAGUE' | 'KNOCKOUT'>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);

  const leaderboardQuery = useQuery({
    queryKey: ['tournaments', 'leaderboards', tournamentId],
    queryFn: () => leaderboardsApi.getLeaderboards({ tournamentId }),
    enabled: Boolean(tournamentId) && activeTab === 'leaderboards',
    staleTime: 30_000,
  });

  const detailQuery = useQuery({
    queryKey: ['tournament-detail', tournamentId],
    queryFn: () => tournamentsApi.getTournamentDetail(tournamentId),
    enabled: Boolean(tournamentId),
    staleTime: 30_000,
  });

  const data = detailQuery.data;
  const tournament = data?.tournament || null;
  const streams = data?.streams || [];
  const fixtures = data?.fixtures || [];
  const pointsTable = data?.pointsTable || [];
  const teams = data?.teams || [];
  const venue = data?.venue || null;

  const groupedPoints = useMemo(() => {
    const map = new Map<string, PointsTableRow[]>();
    for (const row of pointsTable) {
      const key = (row.groupName || '').trim() || 'Standings';
      const arr = map.get(key) || [];
      arr.push(row);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [pointsTable]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await detailQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [detailQuery]);

  const handleShare = async () => {
    if (!tournament) return;
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/tournaments/${tournament.id}` : '';
    try {
      await Share.share({
        title: tournament.name,
        message: url ? `${tournament.name} · MaidanLive\n${url}` : `${tournament.name} · MaidanLive`,
      });
    } catch {
      // Dismissed
    }
  };

  if (detailQuery.isPending && !tournament) {
    return (
      <>
        <Stack.Screen options={{ title: 'Tournament' }} />
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.stateText}>Loading tournament...</Text>
        </View>
      </>
    );
  }

  if (detailQuery.isError || !tournament) {
    return (
      <>
        <Stack.Screen options={{ title: 'Tournament' }} />
        <View style={styles.centerState}>
          <AlertCircle size={24} color={COLORS.live} />
          <Text style={styles.errorTitle}>Tournament unavailable</Text>
          <Text style={styles.stateText}>
            {extractApiError(detailQuery.error, 'Could not load tournament details.')}
          </Text>
          <Pressable onPress={() => void detailQuery.refetch()} style={styles.retryBtn}>
            <RefreshCw size={14} color={COLORS.white} />
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      </>
    );
  }

  const logo = resolveApiMediaUrl(tournament.logoUrl);
  const locationText =
    tournament.location ||
    (venue ? [venue.name, venue.city].filter(Boolean).join(', ') : '');
  const mapsUrl = (tournament.googleMapsUrl || '').trim();
  const isOngoing = tournament.status === 'ONGOING';
  const isCricket = tournament.sportType === 'Cricket';

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'matches', label: `Matches (${streams.length})` },
    { key: 'fixtures', label: `Fixtures (${fixtures.length})` },
    { key: 'bracket', label: 'Bracket' },
    { key: 'standings', label: `Table (${pointsTable.length})` },
    { key: 'leaderboards', label: 'Stats' },
    { key: 'teams', label: `Teams (${teams.length})` },
  ];

  return (
    <>
      <Stack.Screen
        options={{
          title: tournament.name,
          headerRight: () => (
            <Pressable onPress={() => void handleShare()} hitSlop={10}>
              <Share2 size={18} color={COLORS.textPrimary} />
            </Pressable>
          ),
        }}
      />

      <ScrollView
        style={styles.container}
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
          <View style={styles.heroTop}>
            {logo ? (
              <Image source={{ uri: logo }} style={styles.logo} resizeMode="cover" />
            ) : (
              <View style={[styles.logo, styles.logoFallback]}>
                <Trophy size={26} color={COLORS.brand} />
              </View>
            )}
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.sportRow}>
                <SportGlyph sport={tournament.sportType} size={15} />
                <Text style={styles.sportLabel}>{tournament.sportType}</Text>
                <Text
                  style={[
                    styles.statusTag,
                    isOngoing && { color: COLORS.emerald },
                  ]}
                >
                  {tournament.status}
                </Text>
              </View>
              <Text style={styles.name}>{tournament.name}</Text>
              {tournament.organizerName ? (
                <Text style={styles.organizer}>By {tournament.organizerName}</Text>
              ) : null}
            </View>
          </View>

          <View style={styles.metaList}>
            <View style={styles.metaLine}>
              <Calendar size={14} color={COLORS.textMuted} />
              <Text style={styles.metaText}>
                {formatTournamentDateRange(tournament.startDate, tournament.endDate)}
              </Text>
            </View>
            {locationText ? (
              <Pressable
                onPress={() =>
                  void openLocationInMaps({
                    name: venue?.name || tournament.name,
                    googleMapsUrl: mapsUrl,
                    location: locationText,
                    city: venue?.city,
                  })
                }
                style={styles.metaLine}
                hitSlop={6}
              >
                <MapPin size={14} color={COLORS.brand} />
                <Text style={[styles.metaText, { flex: 1, textDecorationLine: 'underline' }]}>
                  {locationText}
                </Text>
                <ExternalLink size={13} color={COLORS.brand} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.heroFooter}>
            {tournament.format ? (
              <Text style={styles.formatText}>{tournament.format.replace(/_/g, ' ')}</Text>
            ) : (
              <View />
            )}
            {tournament.prizeMoney ? (
              <Text style={styles.prizeText}>Prize: {tournament.prizeMoney}</Text>
            ) : null}
          </View>

          {tournament.description ? (
            <Text style={styles.description}>{tournament.description}</Text>
          ) : null}

          {tournament.status !== 'COMPLETED' ? (
            <Pressable
              onPress={() => setApplyOpen(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                backgroundColor: COLORS.brand,
                borderRadius: 12,
                paddingVertical: 11,
                marginTop: 4,
              }}
            >
              <Trophy size={15} color={COLORS.white} />
              <Text style={{ color: COLORS.white, fontSize: 13.5, fontWeight: '800' }}>
                Register Team
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Tab Body */}
        {activeTab === 'matches' ? (
          streams.length === 0 ? (
            <View style={styles.emptyCard}>
              <Radio size={20} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No broadcasts yet</Text>
              <Text style={styles.emptyDesc}>
                Live and completed matches for this tournament will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {streams.map((stream) => (
                <MatchListRow
                  key={stream.id}
                  stream={stream}
                  onPress={() => router.push(`/match/${stream.id}`)}
                />
              ))}
            </View>
          )
        ) : activeTab === 'fixtures' ? (
          fixtures.length === 0 ? (
            <View style={styles.emptyCard}>
              <Calendar size={20} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No fixtures scheduled</Text>
              <Text style={styles.emptyDesc}>
                The match schedule will appear once published by the organizer.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
                {(['ALL', 'LEAGUE', 'KNOCKOUT'] as const).map((st) => {
                  const active = fixtureStage === st;
                  return (
                    <Pressable
                      key={st}
                      onPress={() => setFixtureStage(st)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 16,
                        backgroundColor: active ? COLORS.brand : COLORS.surface,
                        borderWidth: 1,
                        borderColor: active ? COLORS.brand : COLORS.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: active ? COLORS.white : COLORS.textSecondary,
                        }}
                      >
                        {st === 'ALL' ? 'All' : st === 'LEAGUE' ? 'League' : 'Knockout'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {fixtures
                .filter((fx) => {
                  if (fixtureStage === 'ALL') return true;
                  const stageRaw = `${fx.stage || ''} ${fx.roundName || ''}`.toUpperCase();
                  if (fixtureStage === 'KNOCKOUT') {
                    return /FINAL|SEMI|QUARTER|KNOCKOUT|ELIMINATOR|PLAYOFF/.test(stageRaw);
                  }
                  return !/FINAL|SEMI|QUARTER|KNOCKOUT|ELIMINATOR|PLAYOFF/.test(stageRaw);
                })
                .map((fx, idx) => {
                const streamId = extractStreamId(fx.liveStreamId);
                return (
                  <Pressable
                    key={fx.id || fx._id || `fx-${idx}`}
                    disabled={!streamId}
                    onPress={() => {
                      if (streamId) router.push(`/match/${streamId}`);
                    }}
                    style={styles.fixtureCard}
                  >
                    <View style={styles.fxTop}>
                      <Text style={styles.fxRound}>
                        {[fx.roundName, fx.groupName].filter(Boolean).join(' · ') ||
                          `Match ${fx.matchNumber ?? idx + 1}`}
                      </Text>
                      <Text
                        style={[
                          styles.fxStatus,
                          fx.status === 'LIVE' && { color: COLORS.live },
                          fx.status === 'COMPLETED' && { color: COLORS.emerald },
                        ]}
                      >
                        {fx.status}
                      </Text>
                    </View>

                    <View style={styles.fxTeamsRow}>
                      <View style={styles.fxTeam}>
                        <TeamAvatar name={fx.teamAName} logoUrl={fx.teamALogo} size={26} />
                        <Text style={styles.fxTeamName} numberOfLines={1}>
                          {fx.teamAName}
                        </Text>
                      </View>
                      <Text style={styles.fxVs}>VS</Text>
                      <View style={[styles.fxTeam, { justifyContent: 'flex-end' }]}>
                        <Text style={styles.fxTeamName} numberOfLines={1}>
                          {fx.teamBName}
                        </Text>
                        <TeamAvatar name={fx.teamBName} logoUrl={fx.teamBLogo} size={26} />
                      </View>
                    </View>

                    <Text style={styles.fxFooter}>
                      {fx.resultSummary ||
                        (fx.winnerTeamName ? `Winner: ${fx.winnerTeamName}` : '') ||
                        (fx.scheduledAt ? formatMatchTime(fx.scheduledAt) : fx.location || 'Schedule TBA')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )
        ) : activeTab === 'bracket' ? (
          <TournamentBracket fixtures={fixtures} />
        ) : activeTab === 'standings' ? (
          groupedPoints.length === 0 ? (
            <View style={styles.emptyCard}>
              <ListOrdered size={20} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No points table yet</Text>
              <Text style={styles.emptyDesc}>
                Standings update automatically as group/league matches finish.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {groupedPoints.map(([groupName, rows]) => (
                <View key={groupName} style={styles.tableCard}>
                  <Text style={styles.tableTitle}>{groupName}</Text>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.th, { flex: 1 }]}>Team</Text>
                    <Text style={styles.thNum}>P</Text>
                    <Text style={styles.thNum}>W</Text>
                    <Text style={styles.thNum}>L</Text>
                    <Text style={styles.thNum}>Pts</Text>
                    <Text style={[styles.thNum, { width: 46 }]}>
                      {isCricket ? 'NRR' : 'Diff'}
                    </Text>
                  </View>
                  {rows.map((row, idx) => (
                    <View key={`${groupName}-${row.teamId || row.teamName}-${idx}`} style={styles.tableRow}>
                      <View style={styles.tdTeam}>
                        <Text style={styles.tdRank}>{idx + 1}</Text>
                        <TeamAvatar name={row.teamName} logoUrl={row.logoUrl} size={22} />
                        <Text style={styles.tdTeamName} numberOfLines={1}>
                          {row.shortName || row.teamName}
                        </Text>
                      </View>
                      <Text style={styles.tdNum}>{row.played}</Text>
                      <Text style={styles.tdNum}>{row.won}</Text>
                      <Text style={styles.tdNum}>{row.lost}</Text>
                      <Text style={[styles.tdNum, styles.tdPts]}>{row.points}</Text>
                      <Text style={[styles.tdNum, { width: 46 }]}>
                        {isCricket
                          ? typeof row.netRunRate === 'number'
                            ? row.netRunRate >= 0
                              ? `+${row.netRunRate.toFixed(2)}`
                              : row.netRunRate.toFixed(2)
                            : '—'
                          : typeof row.scoreDiff === 'number'
                          ? row.scoreDiff > 0
                            ? `+${row.scoreDiff}`
                            : String(row.scoreDiff)
                          : '0'}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )
        ) : activeTab === 'leaderboards' ? (
          leaderboardQuery.isLoading ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator size="small" color={COLORS.brand} />
              <Text style={styles.emptyDesc}>Loading tournament stats...</Text>
            </View>
          ) : (leaderboardQuery.data?.entries || []).length === 0 ? (
            <View style={styles.emptyCard}>
              <Trophy size={20} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No leaderboard stats yet</Text>
              <Text style={styles.emptyDesc}>
                Player stats will populate automatically as tournament matches are scored.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {(leaderboardQuery.data?.entries || []).slice(0, 25).map((entry, idx) => (
                <View key={`${entry.playerId}-${idx}`} style={styles.teamRowCard}>
                  <Text style={[styles.tdRank, { width: 22 }]}>{idx + 1}</Text>
                  <TeamAvatar name={entry.playerName} logoUrl={entry.avatarUrl} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.teamRowName} numberOfLines={1}>{entry.playerName}</Text>
                    <Text style={styles.teamRowMeta} numberOfLines={1}>
                      {[entry.teamShortName || entry.teamName, `${entry.matches} M`].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <Text style={[styles.tdPts, { fontSize: 13 }]}>
                    {isCricket
                      ? `${entry.runs ?? 0} R · ${entry.wickets ?? 0} W`
                      : tournament.sportType === 'Kabaddi'
                      ? `${entry.totalKabaddiPoints ?? 0} Pts`
                      : tournament.sportType === 'Football'
                      ? `${entry.goals ?? 0} G · ${entry.assists ?? 0} A`
                      : `${entry.attackPoints ?? 0} Att · ${entry.blockPoints ?? 0} Blk`}
                  </Text>
                </View>
              ))}
            </View>
          )
        ) : teams.length === 0 ? (
          <View style={styles.emptyCard}>
            <Users size={20} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No teams listed yet</Text>
            <Text style={styles.emptyDesc}>
              Approved teams will appear here once added to the tournament.
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {teams.map((team, idx) => (
              <View key={team.id || team._id || `team-${idx}`} style={styles.teamRowCard}>
                <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.teamRowName}>{team.name}</Text>
                  {team.city || team.shortName ? (
                    <Text style={styles.teamRowMeta}>
                      {[team.shortName, team.city].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <ApplyTournamentModal
        visible={applyOpen}
        tournamentId={tournament.id}
        tournamentName={tournament.name}
        onClose={() => setApplyOpen(false)}
        onSubmitted={() => {
          void detailQuery.refetch();
        }}
      />
    </>
  );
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
    paddingTop: 14,
    paddingBottom: 32,
    gap: 16,
  },
  centerState: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  errorTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  stateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceMuted,
  },
  logoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  sportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sportLabel: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '700',
  },
  statusTag: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  name: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 23,
  },
  organizer: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  metaList: {
    gap: 6,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  formatText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  prizeText: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '800',
  },
  description: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  tabsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tabBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabBtnActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.white,
  },
  listGap: {
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyCard: {
    marginHorizontal: 16,
    padding: 24,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  fixtureCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 13,
    gap: 10,
  },
  fxTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fxRound: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  fxStatus: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  fxTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fxTeam: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minWidth: 0,
  },
  fxTeamName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  fxVs: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  fxFooter: {
    color: COLORS.textMuted,
    fontSize: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  tableCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  tableTitle: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '800',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderStrong,
    paddingBottom: 6,
  },
  th: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  thNum: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    width: 30,
    textAlign: 'right',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tdTeam: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  tdRank: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    width: 14,
  },
  tdTeamName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  tdNum: {
    color: COLORS.textSecondary,
    fontSize: 12,
    width: 30,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  tdPts: {
    color: COLORS.white,
    fontWeight: '800',
  },
  teamRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
  },
  teamRowName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  teamRowMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});

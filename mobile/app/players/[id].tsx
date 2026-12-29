import { useCallback, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BadgeCheck,
  BarChart3,
  BellPlus,
  Check,
  Share2,
  User,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { playersApi } from '../../src/services/playersApi';
import { extractApiError } from '../../src/api/client';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

export default function PlayerDetailScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const playerId = String(id || '').trim();
  const { user, setUser } = useAuth();
  const qc = useQueryClient();

  const [refreshing, setRefreshing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const playerQuery = useQuery({
    queryKey: ['players', 'detail', playerId],
    queryFn: () => playersApi.getRosterPlayerProfile(playerId),
    enabled: Boolean(playerId),
    staleTime: 30_000,
  });

  const { refetch } = playerQuery;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setBannerError(null);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const player = playerQuery.data?.player ?? null;
  const totals = playerQuery.data?.totals ?? {};
  const matchStats = playerQuery.data?.matchStats ?? [];
  const isFollowing = Boolean(player && user?.followedPlayerIds?.includes(player.id));

  const teamObj =
    player && typeof player.teamId === 'object' && player.teamId ? player.teamId : null;
  const teamId = teamObj ? String(teamObj.id || teamObj._id || '') : '';

  const handleShare = async () => {
    if (!player) return;
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/players/${player.id}` : '';
    try {
      await Share.share({
        title: player.name,
        message: url
          ? `View ${player.name}'s stats on MaidanLive\n${url}`
          : `View ${player.name}'s stats on MaidanLive`,
      });
    } catch {
      // Dismissed
    }
  };

  const handleToggleFollow = async () => {
    if (!player) return;
    if (!user) {
      setBannerError('Sign in to follow this player and receive match alerts.');
      return;
    }
    if (followBusy) return;

    const prevIds = user.followedPlayerIds || [];
    const nextIds = isFollowing
      ? prevIds.filter((x) => x !== player.id)
      : Array.from(new Set([...prevIds, player.id]));
    const prevCache = qc.getQueryData<any>(['players', 'detail', playerId]);

    setFollowBusy(true);
    setBannerError(null);
    setUser({ ...user, followedPlayerIds: nextIds });
    try {
      const res = isFollowing
        ? await playersApi.unfollowPlayer(player.id)
        : await playersApi.followPlayer(player.id);
      setUser({ ...user, followedPlayerIds: res.followedPlayerIds });
      qc.setQueryData(['players', 'detail', playerId], (old: any) =>
        old?.player
          ? { ...old, player: { ...old.player, followersCount: res.followersCount } }
          : old
      );
      void qc.invalidateQueries({ queryKey: ['players', 'rosters'] });
    } catch (err) {
      setUser({ ...user, followedPlayerIds: prevIds });
      if (prevCache) qc.setQueryData(['players', 'detail', playerId], prevCache);
      setBannerError(extractApiError(err, 'Failed to update follow status.'));
    } finally {
      setFollowBusy(false);
    }
  };

  const sport = player?.sportType || 'Cricket';
  const statSummary =
    sport === 'Cricket'
      ? [
          { label: 'Matches', val: totals.matches || 0 },
          { label: 'Runs', val: totals.runs || 0 },
          { label: 'Wickets', val: totals.wickets || 0 },
          { label: 'MVP', val: totals.mvpAwards || 0 },
        ]
      : sport === 'Kabaddi'
      ? [
          { label: 'Matches', val: totals.matches || 0 },
          { label: 'Raid Pts', val: totals.raidPoints || 0 },
          { label: 'Tackle Pts', val: totals.tacklePoints || 0 },
          { label: 'MVP', val: totals.mvpAwards || 0 },
        ]
      : sport === 'Football'
      ? [
          { label: 'Matches', val: totals.matches || 0 },
          { label: 'Goals', val: totals.goals || 0 },
          { label: 'Assists', val: totals.assists || 0 },
          { label: 'MVP', val: totals.mvpAwards || 0 },
        ]
      : [
          { label: 'Matches', val: totals.matches || 0 },
          { label: 'Attack Pts', val: totals.attackPoints || 0 },
          {
            label: 'Blk / Ace',
            val: (totals.blockPoints || 0) + (totals.serveAces || 0),
          },
          { label: 'MVP', val: totals.mvpAwards || 0 },
        ];

  const mvpMatches = matchStats.filter((st) => Boolean(st.isMvp));

  const getMatchMeta = (st: Record<string, any>) => {
    const streamObj =
      typeof st.liveStreamId === 'object' && st.liveStreamId ? st.liveStreamId : null;
    const streamId = String(streamObj?._id || streamObj?.id || st.liveStreamId || '');
    const title =
      streamObj?.matchTitle ||
      [streamObj?.teamAName, streamObj?.teamBName].filter(Boolean).join(' vs ') ||
      'Match';
    return { streamId, title };
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: player?.name || 'Player',
          headerRight: () => (
            <Pressable onPress={() => void handleShare()} hitSlop={10}>
              <Share2 size={18} color={COLORS.textPrimary} />
            </Pressable>
          ),
        }}
      />

      {playerQuery.isPending && !player ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.mutedText}>Loading player profile...</Text>
        </View>
      ) : !player ? (
        <View style={styles.center}>
          <User size={28} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>Player unavailable</Text>
          <Text style={styles.mutedText}>
            {playerQuery.isError
              ? extractApiError(playerQuery.error, 'Unable to load player profile.')
              : 'Player not found.'}
          </Text>
          <Pressable onPress={() => void refetch()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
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
          {bannerError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{bannerError}</Text>
            </View>
          ) : null}

          {/* Hero Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroRow}>
              <TeamAvatar name={player.name} logoUrl={player.avatarUrl} size={66} />
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={styles.metaTop} numberOfLines={1}>
                  {[
                    player.sportType,
                    player.role || player.position,
                    player.jerseyNumber !== null && player.jerseyNumber !== undefined
                      ? `#${player.jerseyNumber}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <View style={styles.nameLine}>
                  <Text style={styles.playerName} numberOfLines={2}>
                    {player.name}
                  </Text>
                  {player.isVerified ? (
                    <BadgeCheck size={17} color={COLORS.emerald} />
                  ) : null}
                </View>
                {teamObj?.name ? (
                  <Pressable
                    disabled={!teamId}
                    onPress={() => {
                      if (teamId) router.push(`/teams/${teamId}`);
                    }}
                  >
                    <Text style={styles.teamLink}>{teamObj.name}</Text>
                  </Pressable>
                ) : null}
                <Text style={styles.followersText}>
                  {player.followersCount || 0} follower
                  {(player.followersCount || 0) === 1 ? '' : 's'}
                </Text>
              </View>
            </View>

            {player.battingStyle || player.bowlingStyle ? (
              <Text style={styles.styleText}>
                {[player.battingStyle, player.bowlingStyle].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
            {player.bio ? <Text style={styles.bioText}>{player.bio}</Text> : null}

            <Pressable
              onPress={() => void handleToggleFollow()}
              disabled={followBusy}
              style={[styles.followBtn, isFollowing && styles.followBtnActive]}
            >
              {isFollowing ? (
                <Check size={16} color={COLORS.white} />
              ) : (
                <BellPlus size={16} color={COLORS.white} />
              )}
              <Text style={styles.followBtnText}>
                {isFollowing ? 'Following Player' : 'Follow Player'}
              </Text>
            </Pressable>
          </View>

          {/* Verified Stats */}
          {matchStats.length === 0 ? (
            <View style={styles.emptyBox}>
              <BarChart3 size={24} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No verified match statistics yet</Text>
              <Text style={styles.mutedText}>
                Statistics appear automatically once scorers record verified match events or stat sheets.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.statsGrid}>
                {statSummary.map((c) => (
                  <View key={c.label} style={styles.statCell}>
                    <Text style={styles.statVal}>{c.val}</Text>
                    <Text style={styles.statLabel}>{c.label}</Text>
                  </View>
                ))}
              </View>

              {mvpMatches.length > 0 ? (
                <View style={styles.mvpCard}>
                  <View style={styles.mvpHeader}>
                    <Award size={15} color={COLORS.amber} />
                    <Text style={styles.mvpTitle}>
                      Player of the Match Honours ({mvpMatches.length})
                    </Text>
                  </View>
                  <View style={styles.mvpWrap}>
                    {mvpMatches.map((st, idx) => {
                      const { streamId, title } = getMatchMeta(st);
                      return (
                        <Pressable
                          key={st._id || st.id || `mvp-${idx}`}
                          disabled={!streamId}
                          onPress={() => {
                            if (streamId) router.push(`/match/${streamId}`);
                          }}
                          style={styles.mvpChip}
                        >
                          <Text style={styles.mvpChipText} numberOfLines={1}>
                            {title}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <View style={styles.historyCard}>
                <View style={styles.historyHeader}>
                  <Award size={15} color={COLORS.emerald} />
                  <Text style={styles.historyTitle}>Match-by-Match History</Text>
                </View>
                <View style={styles.tableHead}>
                  <Text style={[styles.th, { flex: 1 }]}>Match</Text>
                  <Text style={[styles.th, styles.thNum]}>
                    {sport === 'Cricket'
                      ? 'Runs'
                      : sport === 'Kabaddi'
                      ? 'Raid'
                      : sport === 'Football'
                      ? 'Goals'
                      : 'Atk'}
                  </Text>
                  <Text style={[styles.th, styles.thNum]}>
                    {sport === 'Cricket'
                      ? 'Wkts'
                      : sport === 'Kabaddi'
                      ? 'Tkl'
                      : sport === 'Football'
                      ? 'Ast'
                      : 'B/A'}
                  </Text>
                  <Text style={[styles.th, styles.thMvp]}>MVP</Text>
                </View>

                {matchStats.map((st, idx) => {
                  const { streamId, title } = getMatchMeta(st);
                  const col1 =
                    sport === 'Cricket'
                      ? st.runs ?? 0
                      : sport === 'Kabaddi'
                      ? st.raidPoints ?? 0
                      : sport === 'Football'
                      ? st.goals ?? 0
                      : st.attackPoints ?? 0;
                  const col2 =
                    sport === 'Cricket'
                      ? st.wickets ?? 0
                      : sport === 'Kabaddi'
                      ? st.tacklePoints ?? 0
                      : sport === 'Football'
                      ? st.assists ?? 0
                      : `${st.blockPoints ?? 0}/${st.serveAces ?? 0}`;

                  return (
                    <Pressable
                      key={st._id || st.id || `ms-${idx}`}
                      disabled={!streamId}
                      onPress={() => {
                        if (streamId) router.push(`/match/${streamId}`);
                      }}
                      style={[
                        styles.tableRow,
                        idx < matchStats.length - 1 && styles.tableRowBorder,
                      ]}
                    >
                      <Text style={[styles.tdMatch, { flex: 1 }]} numberOfLines={1}>
                        {title}
                      </Text>
                      <Text style={[styles.tdNum, styles.thNum]}>{col1}</Text>
                      <Text style={[styles.tdNum, styles.thNum]}>{col2}</Text>
                      <Text
                        style={[
                          styles.tdMvp,
                          styles.thMvp,
                          st.isMvp && { color: COLORS.amber },
                        ]}
                      >
                        {st.isMvp ? 'YES' : '—'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  scrollContent: { padding: 16, paddingBottom: 34, gap: 12 },
  errorBanner: {
    padding: 11,
    borderRadius: 12,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  errorBannerText: { color: '#FCA5A5', fontSize: 12, fontWeight: '600' },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
    gap: 11,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  metaTop: { color: COLORS.brand, fontSize: 11, fontWeight: '700' },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  playerName: { color: COLORS.textPrimary, fontSize: 20, fontWeight: '800', flexShrink: 1 },
  teamLink: { color: COLORS.emerald, fontSize: 13, fontWeight: '700' },
  followersText: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600' },
  styleText: { color: COLORS.textSecondary, fontSize: 12 },
  bioText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  followBtn: {
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 2,
  },
  followBtnActive: { backgroundColor: COLORS.emerald },
  followBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', gap: 8 },
  statCell: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '700' },
  mvpCard: {
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.32)',
    borderRadius: 14,
    padding: 13,
    gap: 8,
  },
  mvpHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mvpTitle: { color: '#FDE68A', fontSize: 12, fontWeight: '800' },
  mvpWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  mvpChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
  },
  mvpChipText: { color: COLORS.textPrimary, fontSize: 11, fontWeight: '700' },
  historyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    overflow: 'hidden',
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  historyTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COLORS.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  th: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  thNum: { width: 46, textAlign: 'right' },
  thMvp: { width: 42, textAlign: 'right' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  tableRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tdMatch: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700', paddingRight: 8 },
  tdNum: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  tdMvp: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  emptyBox: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  mutedText: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
});

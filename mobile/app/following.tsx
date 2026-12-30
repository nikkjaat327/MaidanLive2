import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Heart,
  LogIn,
  MapPin,
  Radio,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { extractApiError } from '../src/api/client';
import {
  followingApi,
  type FollowingFeedPayload,
} from '../src/services/followingApi';
import { getSocketClient, retainFeedRoom } from '../src/socket/client';
import { MatchListRow } from '../src/components/home/HomeCards';
import { TeamAvatar } from '../src/components/home/TeamAvatar';
import type { LiveStreamData } from '../src/types/models';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';
import { openLocationInMaps } from '../src/utils/mapLink';

function matchStreamId(s: LiveStreamData, targetId?: string): boolean {
  return Boolean(targetId && (s.id === targetId || s._id === targetId));
}

export default function FollowingScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { user, loading: authLoading, setUser } = useAuth();
  const queryClient = useQueryClient();
  const feedKey = ['following-feed', user?.id || 'guest'] as const;

  const feedQuery = useQuery<FollowingFeedPayload>({
    queryKey: feedKey,
    queryFn: () => followingApi.getFollowingFeed(),
    enabled: Boolean(user),
    staleTime: 25_000,
  });

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const feedData = feedQuery.data;
  const teams = feedData?.teams || [];
  const players = feedData?.players || [];
  const tournaments = feedData?.tournaments || [];
  const liveMatches = feedData?.liveMatches || [];
  const upcomingMatches = feedData?.upcomingMatches || [];
  const recentResults = feedData?.recentResults || [];

  const queryError =
    actionError ||
    (feedQuery.isError
      ? extractApiError(feedQuery.error, 'Failed to load your favorites feed.')
      : null);

  const onRefresh = useCallback(async () => {
    setActionError(null);
    await feedQuery.refetch();
  }, [feedQuery]);

  // Real-time Socket.IO updates for live/upcoming/completed matches of followed entities
  useEffect(() => {
    if (!user) return;
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    const key = ['following-feed', user.id] as const;

    const handleEnded = (ended: LiveStreamData & { streamId?: string }) => {
      const targetId = ended?.id || ended?._id || ended?.streamId;
      if (!targetId) return;
      queryClient.setQueryData<FollowingFeedPayload>(key, (prev: FollowingFeedPayload | undefined) => {
        if (!prev) return prev;
        let capturedItem: LiveStreamData | null = null;
        const nextLive = prev.liveMatches.filter((s) => {
          if (matchStreamId(s, targetId)) {
            capturedItem = s;
            return false;
          }
          return true;
        });
        const nextUpcoming = prev.upcomingMatches.filter((s) => {
          if (matchStreamId(s, targetId)) {
            if (!capturedItem) capturedItem = s;
            return false;
          }
          return true;
        });
        const applyPatch = (base: LiveStreamData): LiveStreamData => ({
          ...base,
          ...ended,
          status: 'ENDED',
          score:
            ended.score ??
            (base.score && base.score.matchStatus === 'Live'
              ? { ...base.score, matchStatus: 'Completed' }
              : base.score),
        });
        const already = prev.recentResults.some((s) => matchStreamId(s, targetId));
        const nextRecent = already
          ? prev.recentResults.map((s) => (matchStreamId(s, targetId) ? applyPatch(s) : s))
          : capturedItem
            ? [applyPatch(capturedItem), ...prev.recentResults]
            : prev.recentResults;
        return {
          ...prev,
          liveMatches: nextLive,
          upcomingMatches: nextUpcoming,
          recentResults: nextRecent,
        };
      });
    };

    const handleUpdated = (updated: LiveStreamData & { streamId?: string }) => {
      const targetId = updated?.id || updated?._id || updated?.streamId;
      if (!targetId) return;
      const patch = (s: LiveStreamData) =>
        matchStreamId(s, targetId) ? { ...s, ...updated, score: updated.score ?? s.score } : s;
      queryClient.setQueryData<FollowingFeedPayload>(key, (prev: FollowingFeedPayload | undefined) =>
        prev
          ? {
              ...prev,
              liveMatches: prev.liveMatches.map(patch),
              upcomingMatches: prev.upcomingMatches.map(patch),
              recentResults: prev.recentResults.map(patch),
            }
          : prev
      );
    };

    const handleStarted = (started: LiveStreamData & { streamId?: string }) => {
      const targetId = started?.id || started?._id || started?.streamId;
      if (!targetId) {
        void queryClient.invalidateQueries({ queryKey: key });
        return;
      }
      queryClient.setQueryData<FollowingFeedPayload>(key, (prev: FollowingFeedPayload | undefined) =>
        prev
          ? {
              ...prev,
              upcomingMatches: prev.upcomingMatches.filter(
                (s) => !matchStreamId(s, targetId)
              ),
            }
          : prev
      );
      void queryClient.invalidateQueries({ queryKey: key });
    };

    const handleDeleted = (deleted: { id?: string; _id?: string; streamId?: string }) => {
      const targetId = deleted?.id || deleted?._id || deleted?.streamId;
      if (!targetId) return;
      queryClient.setQueryData<FollowingFeedPayload>(key, (prev: FollowingFeedPayload | undefined) =>
        prev
          ? {
              ...prev,
              liveMatches: prev.liveMatches.filter((s) => !matchStreamId(s, targetId)),
              upcomingMatches: prev.upcomingMatches.filter(
                (s) => !matchStreamId(s, targetId)
              ),
              recentResults: prev.recentResults.filter((s) => !matchStreamId(s, targetId)),
            }
          : prev
      );
    };

    const updateScore = (payload: {
      streamId?: string;
      score?: LiveStreamData['score'];
    }) => {
      if (!payload?.streamId || !payload?.score) return;
      const patch = (s: LiveStreamData) =>
        matchStreamId(s, payload.streamId) ? { ...s, score: payload.score } : s;
      queryClient.setQueryData<FollowingFeedPayload>(key, (prev: FollowingFeedPayload | undefined) =>
        prev
          ? {
              ...prev,
              liveMatches: prev.liveMatches.map(patch),
              upcomingMatches: prev.upcomingMatches.map(patch),
              recentResults: prev.recentResults.map(patch),
            }
          : prev
      );
    };

    let hasConnectedOnce = socket.connected;
    const handleConnect = () => {
      if (hasConnectedOnce) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
      hasConnectedOnce = true;
    };

    socket.on('connect', handleConnect);
    socket.on('live:started', handleStarted);
    socket.on('live:updated', handleUpdated);
    socket.on('live:ended', handleEnded);
    socket.on('live:deleted', handleDeleted);
    socket.on('score:updated', updateScore);
    socket.on('match:result:declared', updateScore);
    socket.on('match:result:updated', updateScore);

    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
      socket.off('live:started', handleStarted);
      socket.off('live:updated', handleUpdated);
      socket.off('live:ended', handleEnded);
      socket.off('live:deleted', handleDeleted);
      socket.off('score:updated', updateScore);
      socket.off('match:result:declared', updateScore);
      socket.off('match:result:updated', updateScore);
    };
  }, [user, queryClient]);

  const handleUnfollowTeam = async (teamId: string) => {
    if (!user) return;
    setBusyId(teamId);
    setActionError(null);
    try {
      const res = await followingApi.unfollowTeam(teamId);
      setUser({ ...user, followedTeamIds: res.followedTeamIds });
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev: FollowingFeedPayload | undefined) =>
        prev ? { ...prev, teams: prev.teams.filter((t) => t.id !== teamId) } : prev
      );
      void queryClient.invalidateQueries({ queryKey: feedKey });
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to unfollow team.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUnfollowPlayer = async (playerId: string) => {
    if (!user) return;
    setBusyId(playerId);
    setActionError(null);
    try {
      const res = await followingApi.unfollowPlayer(playerId);
      setUser({ ...user, followedPlayerIds: res.followedPlayerIds });
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev: FollowingFeedPayload | undefined) =>
        prev ? { ...prev, players: prev.players.filter((p) => p.id !== playerId) } : prev
      );
      void queryClient.invalidateQueries({ queryKey: feedKey });
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to unfollow player.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUnfollowTournament = async (tournamentId: string) => {
    if (!user) return;
    setBusyId(tournamentId);
    setActionError(null);
    try {
      const res = await followingApi.unfollowTournament(tournamentId);
      setUser({ ...user, followedTournamentIds: res.followedTournamentIds });
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev: FollowingFeedPayload | undefined) =>
        prev
          ? {
              ...prev,
              tournaments: prev.tournaments.filter((t) => t.id !== tournamentId),
            }
          : prev
      );
      void queryClient.invalidateQueries({ queryKey: feedKey });
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to unfollow tournament.'));
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || (Boolean(user) && feedQuery.isLoading && !feedData)) {
    return (
      <SafeAreaView style={styles.center} edges={['bottom']}>
        <Stack.Screen options={{ title: tr('Following', 'फ़ॉलोइंग') }} />
        <ActivityIndicator size="small" color={COLORS.brand} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.center} edges={['bottom']}>
        <Stack.Screen options={{ title: tr('Following', 'फ़ॉलोइंग') }} />
        <View style={styles.guestCard}>
          <Bell size={32} color={COLORS.brand} />
          <Text style={styles.guestTitle}>{tr('Sign in for My Favorites', 'पसंदीदा फ़ीड के लिए साइन इन करें')}</Text>
          <Text style={styles.guestDesc}>
            {tr(
              'Follow your favorite local teams, players, and tournaments to get a personalized hub of live streams, schedules, and results.',
              'लाइव स्ट्रीम, शेड्यूल और परिणामों के पर्सनलाइज़्ड हब के लिए अपनी पसंदीदा टीमों, खिलाड़ियों और टूर्नामेंट्स को फ़ॉलो करें।'
            )}
          </Text>
          <Pressable onPress={() => router.push('/login')} style={styles.primaryBtn}>
            <LogIn size={16} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>{tr('Sign In', 'साइन इन')}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/teams')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>{tr('Explore Teams', 'टीमें देखें')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const hasAnyFollowed =
    teams.length > 0 || players.length > 0 || tournaments.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: tr('Following', 'फ़ॉलोइंग') }} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={feedQuery.isRefetching && !feedQuery.isLoading}
            onRefresh={() => void onRefresh()}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {/* Header */}
        <View style={styles.heroCard}>
          <View style={styles.eyebrowRow}>
            <Heart size={14} color={COLORS.brand} />
            <Text style={styles.eyebrow}>{tr('PERSONALIZED FEED', 'पर्सनलाइज़्ड फ़ीड')}</Text>
          </View>
          <Text style={styles.title}>{tr('My Favorites & Following', 'मेरे पसंदीदा और फ़ॉलोइंग')}</Text>
          <Text style={styles.subtitle}>
            {tr(
              'Matches, stats, and schedules for your followed teams, players, and tournaments.',
              'आपकी फ़ॉलो की गई टीमों, खिलाड़ियों और टूर्नामेंट्स के मैच, आंकड़े और शेड्यूल।'
            )}
          </Text>

          <View style={styles.quickNavRow}>
            <Pressable
              onPress={() => router.push('/teams')}
              style={styles.quickNavBtn}
            >
              <Users size={14} color={COLORS.textPrimary} />
              <Text style={styles.quickNavText}>{tr('Teams', 'टीमें')}</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/players')}
              style={styles.quickNavBtn}
            >
              <UserCheck size={14} color={COLORS.textPrimary} />
              <Text style={styles.quickNavText}>{tr('Players', 'खिलाड़ी')}</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/tournaments')}
              style={styles.quickNavBtn}
            >
              <Trophy size={14} color={COLORS.textPrimary} />
              <Text style={styles.quickNavText}>{tr('Tournaments', 'टूर्नामेंट')}</Text>
            </Pressable>
          </View>
        </View>

        {queryError ? (
          <Pressable
            onPress={() => setActionError(null)}
            style={styles.errBanner}
          >
            <AlertTriangle size={15} color={COLORS.live} />
            <Text style={styles.errBannerText}>{queryError}</Text>
          </Pressable>
        ) : null}

        {queryError && !hasAnyFollowed ? (
          <View style={styles.emptyCard}>
            <AlertTriangle size={28} color={COLORS.live} />
            <Text style={styles.emptyTitle}>{tr('Could not load your feed', 'आपकी फ़ीड लोड नहीं हो सकी')}</Text>
            <Pressable
              onPress={() => void onRefresh()}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{tr('Retry', 'पुनः प्रयास करें')}</Text>
            </Pressable>
          </View>
        ) : !hasAnyFollowed ? (
          <View style={styles.emptyCard}>
            <Heart size={32} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>
              {tr('Not following anything yet', 'अभी कुछ भी फ़ॉलो नहीं किया है')}
            </Text>
            <Text style={styles.emptyDesc}>
              {tr(
                'Tap Follow on any team, player profile, or tournament page to build your personalized sports feed.',
                'अपनी पर्सनलाइज़्ड स्पोर्ट्स फ़ीड बनाने के लिए किसी भी टीम, खिलाड़ी या टूर्नामेंट पर फ़ॉलो दबाएं।'
              )}
            </Text>
            <View style={styles.emptyBtnRow}>
              <Pressable
                onPress={() => router.push('/(tabs)/tournaments')}
                style={[styles.primaryBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryBtnText}>{tr('Tournaments', 'टूर्नामेंट')}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/teams')}
                style={[styles.secondaryBtn, { flex: 1 }]}
              >
                <Text style={styles.secondaryBtnText}>{tr('Teams', 'टीमें')}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <>
            {/* Followed Teams */}
            {teams.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>
                  FOLLOWED TEAMS ({teams.length})
                </Text>
                <View style={styles.chipGrid}>
                  {teams.map((t) => (
                    <View key={t.id} style={styles.entityChip}>
                      <Pressable
                        onPress={() => router.push(`/teams/${t.id}`)}
                        style={styles.entityLink}
                      >
                        <TeamAvatar
                          name={t.name}
                          logoUrl={t.logoUrl}
                          size={28}
                        />
                        <Text style={styles.entityName} numberOfLines={1}>
                          {t.name}
                        </Text>
                      </Pressable>
                      <Pressable
                        disabled={busyId === t.id}
                        onPress={() => void handleUnfollowTeam(t.id)}
                        hitSlop={8}
                        accessibilityLabel={`Unfollow ${t.name}`}
                        style={[
                          styles.removeBtn,
                          busyId === t.id && { opacity: 0.4 },
                        ]}
                      >
                        <X size={14} color={COLORS.textMuted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Followed Players */}
            {players.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>
                  FOLLOWED PLAYERS ({players.length})
                </Text>
                <View style={styles.chipGrid}>
                  {players.map((p) => (
                    <View key={p.id} style={styles.entityChip}>
                      <Pressable
                        onPress={() => router.push(`/players/${p.id}`)}
                        style={styles.entityLink}
                      >
                        <TeamAvatar
                          name={p.name}
                          logoUrl={p.avatarUrl}
                          size={28}
                        />
                        <View style={{ maxWidth: 150 }}>
                          <Text style={styles.entityName} numberOfLines={1}>
                            {p.name}
                          </Text>
                          {p.sportType ? (
                            <Text style={styles.entitySub} numberOfLines={1}>
                              {p.sportType}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                      <Pressable
                        disabled={busyId === p.id}
                        onPress={() => void handleUnfollowPlayer(p.id)}
                        hitSlop={8}
                        accessibilityLabel={`Unfollow ${p.name}`}
                        style={[
                          styles.removeBtn,
                          busyId === p.id && { opacity: 0.4 },
                        ]}
                      >
                        <X size={14} color={COLORS.textMuted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Followed Tournaments */}
            {tournaments.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>
                  FOLLOWED TOURNAMENTS ({tournaments.length})
                </Text>
                <View style={styles.listGap}>
                  {tournaments.map((t) => (
                    <View key={t.id} style={styles.tournamentCard}>
                      <Pressable
                        onPress={() => router.push(`/tournament/${t.id}`)}
                        style={styles.tournamentLink}
                      >
                        <TeamAvatar
                          name={t.name}
                          logoUrl={t.logoUrl}
                          size={42}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.tournamentMeta} numberOfLines={1}>
                            {t.sportType} · {t.status}
                          </Text>
                          <Text style={styles.tournamentName} numberOfLines={1}>
                            {t.name}
                          </Text>
                          {t.location ? (
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                void openLocationInMaps(t.location!);
                              }}
                              style={styles.locRow}
                              hitSlop={6}
                            >
                              <MapPin size={11} color={COLORS.textMuted} />
                              <Text
                                style={[styles.locText, { textDecorationLine: 'underline' }]}
                                numberOfLines={1}
                              >
                                {t.location}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      </Pressable>
                      <Pressable
                        disabled={busyId === t.id}
                        onPress={() => void handleUnfollowTournament(t.id)}
                        hitSlop={8}
                        accessibilityLabel={`Unfollow ${t.name}`}
                        style={[
                          styles.removeBtn,
                          busyId === t.id && { opacity: 0.4 },
                        ]}
                      >
                        <X size={16} color={COLORS.textMuted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Live Now */}
            {liveMatches.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionTitleRow}>
                  <Radio size={17} color={COLORS.live} />
                  <Text style={styles.sectionHeading}>Live Now</Text>
                </View>
                <View style={styles.listGap}>
                  {liveMatches.map((s) => (
                    <MatchListRow
                      key={s.id}
                      stream={s}
                      onPress={() => router.push(`/match/${s.id}`)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Upcoming Matches */}
            {upcomingMatches.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionTitleRow}>
                  <Calendar size={17} color={COLORS.amber} />
                  <Text style={styles.sectionHeading}>Upcoming Matches</Text>
                </View>
                <View style={styles.listGap}>
                  {upcomingMatches.map((s) => (
                    <MatchListRow
                      key={s.id}
                      stream={s}
                      onPress={() => router.push(`/match/${s.id}`)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Recent Results */}
            {recentResults.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionTitleRow}>
                  <Trophy size={17} color={COLORS.emerald} />
                  <Text style={styles.sectionHeading}>
                    Recent Matches &amp; Results
                  </Text>
                </View>
                <View style={styles.listGap}>
                  {recentResults.map((s) => (
                    <MatchListRow
                      key={s.id}
                      stream={s}
                      onPress={() => router.push(`/match/${s.id}`)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    gap: 18,
  },
  guestCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  guestTitle: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  guestDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrow: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 21,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
  },
  quickNavRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  quickNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickNavText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  errBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  errBannerText: {
    color: COLORS.live,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionHeading: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  entityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingLeft: 8,
    paddingRight: 6,
    paddingVertical: 7,
    maxWidth: '100%',
  },
  entityLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  entityName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    maxWidth: 140,
  },
  entitySub: {
    color: COLORS.textMuted,
    fontSize: 10.5,
  },
  removeBtn: {
    padding: 5,
    borderRadius: 6,
  },
  listGap: {
    gap: 10,
  },
  tournamentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 14,
    padding: 12,
  },
  tournamentLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  tournamentMeta: {
    color: COLORS.brand,
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tournamentName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locText: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    flexShrink: 1,
  },
});

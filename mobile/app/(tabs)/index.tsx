import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  AlertCircle,
  Bell,
  LogIn,
  MapPin,
  Radio,
  RefreshCw,
  Search,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { homeApi } from '../../src/services/homeApi';
import { notificationsApi } from '../../src/services/notificationsApi';
import { extractApiError } from '../../src/api/client';
import { getSocketClient, retainFeedRoom } from '../../src/socket/client';
import { LiveStreamData, ReelItem, SportKey } from '../../src/types/models';
import { COLORS } from '../../src/theme/colors';
import { SPORT_KEYS, resolveStreamThumbnailUrl } from '../../src/utils/formatters';
import { SportGlyph } from '../../src/components/home/SportGlyph';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import {
  HeroMatchCard,
  MatchListRow,
  MatchRailCard,
  ReelRailCard,
  SectionHeader,
  SponsorCard,
  TournamentRailCard,
} from '../../src/components/home/HomeCards';

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const heroWidth = Math.max(280, width - 32);

  const [selectedSport, setSelectedSport] = useState<'ALL' | SportKey>('ALL');
  const [heroIndex, setHeroIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const trackedSponsorsRef = useRef<Set<string>>(new Set());

  const notificationsQuery = useQuery({
    queryKey: ['notifications', 'unreadCount', user?.id || 'guest'],
    queryFn: () => notificationsApi.list(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
  const unreadNotifCount = user ? (notificationsQuery.data?.unreadCount ?? 0) : 0;

  const streamsQuery = useQuery({
    queryKey: ['streams', 'home'],
    queryFn: () => homeApi.getStreams(),
    staleTime: 20_000,
  });

  const tournamentsQuery = useQuery({
    queryKey: ['tournaments', 'home'],
    queryFn: () => homeApi.getTournaments(),
    staleTime: 60_000,
  });

  const sponsorsQuery = useQuery({
    queryKey: ['sponsors', 'home_feed'],
    queryFn: () => homeApi.getSponsors('home_feed'),
    staleTime: 120_000,
  });

  const reelsQuery = useQuery({
    queryKey: ['reels', 'for-you', selectedSport],
    queryFn: () =>
      homeApi.getReels({
        feedMode: 'for-you',
        sportType: selectedSport,
        limit: 12,
      }),
    staleTime: 30_000,
  });

  const streams = streamsQuery.data ?? [];
  const tournaments = tournamentsQuery.data ?? [];
  const sponsors = sponsorsQuery.data ?? [];
  const reelsList: ReelItem[] = reelsQuery.data?.reels ?? [];

  const streamsRefetchRef = useRef(streamsQuery.refetch);
  streamsRefetchRef.current = streamsQuery.refetch;

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) {
        void streamsRefetchRef.current();
      }
      hasConnectedOnce = true;
    };

    const handleFeedUpdate = () => {
      void streamsRefetchRef.current();
    };

    socket.on('connect', handleConnect);
    socket.on('stream:updated', handleFeedUpdate);
    socket.on('stream:status', handleFeedUpdate);
    socket.on('score:updated', handleFeedUpdate);

    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
      socket.off('stream:updated', handleFeedUpdate);
      socket.off('stream:status', handleFeedUpdate);
      socket.off('score:updated', handleFeedUpdate);
    };
  }, []);

  useEffect(() => {
    if (!sponsorsQuery.data) return;
    sponsorsQuery.data.forEach((sp) => {
      if (sp.id && !trackedSponsorsRef.current.has(sp.id)) {
        trackedSponsorsRef.current.add(sp.id);
        void homeApi.trackSponsorImpression(sp.id);
      }
    });
  }, [sponsorsQuery.data]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        streamsQuery.refetch(),
        tournamentsQuery.refetch(),
        sponsorsQuery.refetch(),
        reelsQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [streamsQuery, tournamentsQuery, sponsorsQuery, reelsQuery]);

  const filterBySport = useCallback(
    (s: LiveStreamData) =>
      selectedSport === 'ALL' ||
      s.gameName === selectedSport ||
      s.score?.sportType === selectedSport,
    [selectedSport]
  );

  const liveNow = useMemo(
    () => streams.filter((s) => s.status === 'LIVE' && filterBySport(s)),
    [streams, filterBySport]
  );

  const upcoming = useMemo(
    () => streams.filter((s) => s.status === 'UPCOMING' && filterBySport(s)),
    [streams, filterBySport]
  );

  const completed = useMemo(
    () => streams.filter((s) => s.status === 'ENDED' && filterBySport(s)).slice(0, 6),
    [streams, filterBySport]
  );

  const todaysMatches = useMemo(() => {
    const todayStr = new Date().toDateString();
    return streams
      .filter((s) => {
        if (!filterBySport(s)) return false;
        const d = s.matchDate || s.startedAt;
        return d ? new Date(d).toDateString() === todayStr : s.status === 'LIVE';
      })
      .slice(0, 4);
  }, [streams, filterBySport]);

  const upcomingTournaments = useMemo(
    () =>
      tournaments
        .filter(
          (tour) =>
            tour.status !== 'COMPLETED' &&
            (selectedSport === 'ALL' || tour.sportType === selectedSport)
        )
        .slice(0, 6),
    [tournaments, selectedSport]
  );

  const heroSlides = useMemo(() => {
    const allLive = streams.filter((s) => s.status === 'LIVE');
    if (allLive.length > 0) return allLive.slice(0, 4);
    const ended = streams.filter((s) => s.status === 'ENDED');
    const withThumb = ended.filter((s) => Boolean(resolveStreamThumbnailUrl(s, true)));
    const pool = withThumb.length > 0 ? withThumb : ended;
    return [...pool]
      .sort((a, b) => {
        const aTime =
          new Date(a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0).getTime() || 0;
        const bTime =
          new Date(b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0).getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, 4);
  }, [streams]);

  const handleHeroScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.round(x / (heroWidth + 12));
      setHeroIndex(Math.max(0, Math.min(heroSlides.length - 1, idx)));
    },
    [heroWidth, heroSlides.length]
  );

  const totalLiveCount = useMemo(
    () => streams.filter((s) => s.status === 'LIVE').length,
    [streams]
  );

  const isLoading = streamsQuery.isPending && streams.length === 0;
  const errorMessage =
    streamsQuery.isError && streams.length === 0
      ? extractApiError(streamsQuery.error, 'Unable to load broadcasts from server.')
      : null;

  const openMatch = (id: string) => {
    router.push(`/match/${id}`);
  };

  const openTournament = (id: string) => {
    router.push(`/tournament/${id}`);
  };

  const quickNavItems = [
    { key: 'for-you', label: 'For You', active: true, onPress: () => {} },
    {
      key: 'live',
      label: 'Live Now',
      showLiveDot: totalLiveCount > 0,
      onPress: () => router.push('/(tabs)/live'),
    },
    {
      key: 'tournaments',
      label: 'Tournaments',
      onPress: () => router.push('/(tabs)/tournaments'),
    },
    {
      key: 'teams',
      label: 'Teams',
      onPress: () => router.push('/teams'),
    },
    {
      key: 'players',
      label: 'Players',
      onPress: () => router.push('/players'),
    },
    {
      key: 'academies',
      label: 'Academy',
      onPress: () => router.push('/academies'),
    },
    {
      key: 'leaderboards',
      label: 'Leaderboard',
      onPress: () => router.push('/leaderboards'),
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Website-parity Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => setSelectedSport('ALL')}
          style={styles.brandRow}
          accessibilityLabel="MaidanLive Home"
        >
          <View style={styles.brandLogoMark}>
            <Radio size={15} color={COLORS.white} />
          </View>
          <Text style={styles.brandText}>
            Maidan<Text style={styles.brandAccent}>Live</Text>
          </Text>
        </Pressable>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/search')}
            style={styles.iconBtn}
            hitSlop={6}
            accessibilityLabel="Near Me / Location"
          >
            <MapPin size={17} color="#334155" />
          </Pressable>
          <Pressable
            onPress={() => router.push('/search')}
            style={styles.iconBtn}
            hitSlop={6}
            accessibilityLabel="Search MaidanLive"
          >
            <Search size={17} color="#334155" />
          </Pressable>
          {user ? (
            <>
              <Pressable
                onPress={() => router.push('/notifications')}
                style={styles.iconBtn}
                hitSlop={6}
                accessibilityLabel="Notifications"
              >
                <Bell size={17} color="#334155" />
                {unreadNotifCount > 0 ? (
                  <View style={styles.notifBadge}>
                    <Text style={styles.notifBadgeText}>
                      {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
              <Pressable
                onPress={() => router.push('/(tabs)/profile')}
                style={styles.avatarBtn}
                hitSlop={6}
                accessibilityLabel="Account Profile"
              >
                <TeamAvatar name={user.name} logoUrl={user.avatarUrl} size={32} />
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => router.push('/login')}
              style={styles.signInBtn}
              hitSlop={6}
              accessibilityLabel="Sign In"
            >
              <LogIn size={14} color={COLORS.white} />
              <Text style={styles.signInBtnText}>Sign In</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Horizontal Quick Navigation Pills (matches CustomerQuickNavBar.tsx) */}
      <View style={styles.quickNavWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickNavContent}
        >
          {quickNavItems.map((item) => (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.quickPill,
                item.active ? styles.quickPillActive : styles.quickPillInactive,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text
                style={[
                  styles.quickPillText,
                  item.active
                    ? styles.quickPillTextActive
                    : styles.quickPillTextInactive,
                ]}
              >
                {item.label}
              </Text>
              {item.showLiveDot ? (
                <View
                  style={[
                    styles.quickLiveDot,
                    item.active && { backgroundColor: COLORS.white },
                  ]}
                />
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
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
        {/* Featured Hero Carousel */}
        {isLoading ? (
          <View style={[styles.heroSkeleton, { width: heroWidth }]}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.skeletonLabel}>Loading live arena...</Text>
          </View>
        ) : heroSlides.length > 0 ? (
          <View>
            <FlatList
              data={heroSlides}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              snapToInterval={heroWidth + 12}
              decelerationRate="fast"
              contentContainerStyle={styles.heroListContent}
              ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
              onMomentumScrollEnd={handleHeroScroll}
              renderItem={({ item }) => (
                <HeroMatchCard
                  stream={item}
                  width={heroWidth}
                  onPress={() => openMatch(item.id)}
                />
              )}
            />
            {heroSlides.length > 1 ? (
              <View style={styles.dotsRow}>
                {heroSlides.map((slide, idx) => (
                  <View
                    key={slide.id}
                    style={[styles.dot, idx === heroIndex && styles.dotActive]}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Sport Filter Shortcuts */}
        <View style={styles.sportRow}>
          {SPORT_KEYS.map((sp) => {
            const active = selectedSport === sp;
            return (
              <Pressable
                key={sp}
                onPress={() => setSelectedSport(active ? 'ALL' : sp)}
                style={styles.sportItem}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <View style={[styles.sportIconBox, active && styles.sportIconBoxActive]}>
                  <SportGlyph sport={sp} size={26} />
                </View>
                <Text style={[styles.sportLabel, active && styles.sportLabelActive]}>
                  {sp}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Error Banner */}
        {errorMessage ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={18} color={COLORS.live} />
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable onPress={() => void streamsQuery.refetch()} style={styles.retryBtn}>
              <RefreshCw size={14} color={COLORS.white} />
              <Text style={styles.retryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Live Now */}
        <View style={styles.section}>
          <SectionHeader
            title="Live Now"
            count={liveNow.length}
            actionLabel="See all"
            onAction={() => router.push('/(tabs)/live')}
          />
          {isLoading ? (
            <ActivityIndicator color={COLORS.brand} style={styles.sectionSpinner} />
          ) : liveNow.length > 0 ? (
            <FlatList
              data={liveNow}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.railContent}
              ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
              renderItem={({ item }) => (
                <MatchRailCard stream={item} onPress={() => openMatch(item.id)} />
              )}
            />
          ) : (
            <View style={styles.emptyBox}>
              <Radio size={18} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>
                {selectedSport === 'ALL'
                  ? 'No live matches right now. Pull down to refresh.'
                  : `No live ${selectedSport} matches right now.`}
              </Text>
            </View>
          )}
        </View>

        {/* Upcoming Matches */}
        {upcoming.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title="Upcoming Matches"
              count={upcoming.length}
              actionLabel="Live tab"
              onAction={() => router.push('/(tabs)/live')}
            />
            <FlatList
              data={upcoming}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.railContent}
              ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
              renderItem={({ item }) => (
                <MatchRailCard stream={item} onPress={() => openMatch(item.id)} />
              )}
            />
          </View>
        ) : null}

        {/* Reels For You */}
        <View style={styles.section}>
          <SectionHeader
            title="Reels For You"
            count={reelsList.length}
            actionLabel="Watch"
            onAction={() => router.push('/(tabs)/reels')}
          />
          {reelsQuery.isPending && reelsList.length === 0 ? (
            <ActivityIndicator color={COLORS.brand} style={styles.sectionSpinner} />
          ) : reelsList.length > 0 ? (
            <FlatList
              data={reelsList}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.railContent}
              ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
              renderItem={({ item }) => (
                <ReelRailCard
                  reel={item}
                  onPress={() => router.push('/(tabs)/reels')}
                />
              )}
            />
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                {reelsQuery.isError
                  ? 'Could not load reels right now.'
                  : 'No reels published yet for this sport.'}
              </Text>
            </View>
          )}
        </View>

        {/* Upcoming Tournaments */}
        {upcomingTournaments.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title="Tournaments"
              count={upcomingTournaments.length}
              actionLabel="All events"
              onAction={() => router.push('/(tabs)/tournaments')}
            />
            <FlatList
              data={upcomingTournaments}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.railContent}
              ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
              renderItem={({ item }) => (
                <TournamentRailCard
                  tournament={item}
                  onPress={() => openTournament(item.id)}
                />
              )}
            />
          </View>
        ) : null}

        {/* Today's Matches */}
        {todaysMatches.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Today's Matches" count={todaysMatches.length} />
            <View style={styles.verticalList}>
              {todaysMatches.map((m) => (
                <MatchListRow key={m.id} stream={m} onPress={() => openMatch(m.id)} />
              ))}
            </View>
          </View>
        ) : null}

        {/* Recent Results */}
        {completed.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Recent Results" count={completed.length} />
            <View style={styles.verticalList}>
              {completed.map((m) => (
                <MatchListRow key={m.id} stream={m} onPress={() => openMatch(m.id)} />
              ))}
            </View>
          </View>
        ) : null}

        {/* Sponsors */}
        {sponsors.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Official Partners" />
            <FlatList
              data={sponsors}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.railContent}
              ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
              renderItem={({ item }) => (
                <SponsorCard
                  sponsor={item}
                  onClick={() => void homeApi.trackSponsorClick(item.id)}
                />
              )}
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightBorder,
    backgroundColor: COLORS.white,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandLogoMark: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    color: COLORS.lightText,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandAccent: {
    color: COLORS.brand,
  },
  liveCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.live,
  },
  liveCountText: {
    color: COLORS.live,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.live,
    borderWidth: 1.5,
    borderColor: COLORS.white,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
  },
  avatarBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: COLORS.brandOrangeBorder,
  },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
  },
  signInBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  quickNavWrap: {
    backgroundColor: COLORS.lightBg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.lightBorder,
    paddingVertical: 10,
  },
  quickNavContent: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: 'center',
  },
  quickPill: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickPillActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  quickPillInactive: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.lightBorder,
  },
  quickPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  quickPillTextActive: {
    color: COLORS.white,
  },
  quickPillTextInactive: {
    color: '#1E293B',
  },
  quickLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.live,
  },
  searchIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearFilterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.brandOrangeSoft,
    borderWidth: 1,
    borderColor: COLORS.brandOrangeBorder,
  },
  clearFilterText: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    paddingTop: 14,
    paddingBottom: 28,
    gap: 22,
  },
  heroSkeleton: {
    height: 196,
    marginHorizontal: 16,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  skeletonLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  heroListContent: {
    paddingHorizontal: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.borderStrong,
  },
  dotActive: {
    width: 18,
    backgroundColor: COLORS.brand,
  },
  sportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    gap: 10,
  },
  sportItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  sportIconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sportIconBoxActive: {
    backgroundColor: COLORS.brandOrangeSoft,
    borderColor: COLORS.brand,
  },
  sportLabel: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  sportLabelActive: {
    color: COLORS.brand,
    fontWeight: '700',
  },
  errorBanner: {
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    flex: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.live,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    gap: 0,
  },
  sectionSpinner: {
    marginVertical: 18,
  },
  railContent: {
    paddingHorizontal: 16,
  },
  verticalList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyBox: {
    marginHorizontal: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    flex: 1,
  },
});

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  AlertCircle,
  Bell,
  CalendarDays,
  Compass,
  LogIn,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  Users,
} from "lucide-react-native";
import { useAuth } from "../../src/context/AuthContext";
import { useTheme } from "../../src/context/ThemeContext";
import { useLanguage } from "../../src/context/LanguageContext";
import { useNearMe } from "../../src/context/LocationContext";
import { homeApi } from "../../src/services/homeApi";
import { notificationsApi } from "../../src/services/notificationsApi";
import { extractApiError } from "../../src/api/client";
import { getSocketClient, retainFeedRoom } from "../../src/socket/client";
import { LiveStreamData, ReelItem, SportKey } from "../../src/types/models";
import {
  SPORT_KEYS,
  resolveStreamThumbnailUrl,
} from "../../src/utils/formatters";
import { SportGlyph } from "../../src/components/home/SportGlyph";
import { TeamAvatar } from "../../src/components/home/TeamAvatar";
import { SwipeTabWrapper } from "../../src/components/layout/SwipeTabWrapper";
import {
  IndependentHorizontalFlatList,
  IndependentHorizontalScroll,
} from "../../src/components/common/IndependentHorizontalScroll";
import { scrollTabIntoSmartView } from "../../src/utils/smartTabScroll";
import { useIsInsidePagerSlot } from "../../src/context/PrimaryPagerContext";
import { triggerLightHaptic } from "../../src/utils/haptics";
import {
  HeroMatchCard,
  MatchListRow,
  MatchRailCard,
  ReelRailCard,
  SectionHeader,
  SponsorCard,
  TournamentRailCard,
} from "../../src/components/home/HomeCards";
import { ForYouWelcomeSlide } from "../../src/components/home/TopNavHeroBanner";
import { HeroMatchSkeleton } from "../../src/components/common/SkeletonLoader";
import {
  type HomeSectionKey,
  InlineAcademiesSection,
  InlineLeaderboardSection,
  InlineLiveSection,
  InlinePlayersSection,
  InlineTeamsSection,
  InlineTournamentsSection,
} from "../../src/components/home/HomeInlineSections";

const QUICK_NAV_ITEMS: Array<{
  key: HomeSectionKey;
  label: string;
  labelHi: string;
  showLiveDot?: boolean;
}> = [
  { key: "for-you", label: "For You", labelHi: "आपके लिए" },
  { key: "live", label: "Live Now", labelHi: "लाइव अभी", showLiveDot: true },
  { key: "tournaments", label: "Tournaments", labelHi: "टूर्नामेंट" },
  { key: "teams", label: "Teams", labelHi: "टीमें" },
  { key: "players", label: "Players", labelHi: "खिलाड़ी" },
  { key: "academies", label: "Academy", labelHi: "एकेडमी" },
  { key: "leaderboards", label: "Leaderboard", labelHi: "लीडरबोर्ड" },
];

export function HomeScreenContent() {
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { isHi, tr } = useLanguage();
  const {
    pref: nearMePref,
    isActive: nearMeActive,
    openPicker: openNearMe,
  } = useNearMe();
  const heroWidth = Math.max(280, width - 32);

  const [activeSection, setActiveSection] = useState<HomeSectionKey>("for-you");
  const [selectedSport, setSelectedSport] = useState<"ALL" | SportKey>("ALL");
  const [heroIndex, setHeroIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const mainScrollRef = useRef<ScrollView | null>(null);
  const heroListRef = useRef<FlatList<any> | null>(null);
  const heroManualPausedRef = useRef(false);
  const quickNavScrollRef = useRef<ScrollView | null>(null);
  const quickNavViewportRef = useRef(0);
  const quickNavContentWidthRef = useRef(0);
  const pillLayoutsRef = useRef<Record<string, { x: number; width: number }>>(
    {},
  );
  const trackedSponsorsRef = useRef<Set<string>>(new Set());

  const scrollPillIntoView = useCallback(
    (key: HomeSectionKey, animated = true) => {
      scrollTabIntoSmartView(
        quickNavScrollRef,
        quickNavViewportRef.current || width,
        quickNavContentWidthRef.current,
        pillLayoutsRef.current,
        QUICK_NAV_ITEMS.map((i) => i.key),
        key,
        animated,
      );
    },
    [width],
  );

  const handleSelectSection = useCallback(
    (key: HomeSectionKey) => {
      setActiveSection(key);
      // Smoothly auto-scroll the selected pill into the center of the quick nav bar
      requestAnimationFrame(() => scrollPillIntoView(key, true));
      // Smoothly scroll main content back to the top of the newly rendered section
      mainScrollRef.current?.scrollTo({ y: 0, animated: true });
    },
    [scrollPillIntoView],
  );

  const handlePillLayout = (key: HomeSectionKey, e: LayoutChangeEvent) => {
    const { x, width: pillW } = e.nativeEvent.layout;
    pillLayoutsRef.current[key] = { x, width: pillW };
    if (key === activeSection) {
      scrollPillIntoView(key, false);
    }
  };

  const notificationsQuery = useQuery({
    queryKey: ["notifications", "unreadCount", user?.id || "guest"],
    queryFn: () => notificationsApi.list(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
  const unreadNotifCount = user ? notificationsQuery.data?.unreadCount ?? 0 : 0;

  const streamsQuery = useQuery({
    queryKey: ["streams", "home"],
    queryFn: () => homeApi.getStreams(),
    staleTime: 20_000,
  });

  const tournamentsQuery = useQuery({
    queryKey: ["tournaments", "home"],
    queryFn: () => homeApi.getTournaments(),
    staleTime: 60_000,
  });

  const sponsorsQuery = useQuery({
    queryKey: ["sponsors", "home_feed"],
    queryFn: () => homeApi.getSponsors("home_feed"),
    staleTime: 120_000,
  });

  const reelsQuery = useQuery({
    queryKey: ["reels", "for-you", selectedSport],
    queryFn: () =>
      homeApi.getReels({
        feedMode: "for-you",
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
      if (hasConnectedOnce) void streamsRefetchRef.current();
      hasConnectedOnce = true;
    };
    const handleFeedUpdate = () => void streamsRefetchRef.current();

    socket.on("connect", handleConnect);
    socket.on("stream:updated", handleFeedUpdate);
    socket.on("stream:status", handleFeedUpdate);
    socket.on("score:updated", handleFeedUpdate);

    return () => {
      releaseFeed();
      socket.off("connect", handleConnect);
      socket.off("stream:updated", handleFeedUpdate);
      socket.off("stream:status", handleFeedUpdate);
      socket.off("score:updated", handleFeedUpdate);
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
      selectedSport === "ALL" ||
      s.gameName === selectedSport ||
      s.score?.sportType === selectedSport,
    [selectedSport],
  );

  const liveNow = useMemo(
    () => streams.filter((s) => s.status === "LIVE" && filterBySport(s)),
    [streams, filterBySport],
  );
  const upcoming = useMemo(
    () => streams.filter((s) => s.status === "UPCOMING" && filterBySport(s)),
    [streams, filterBySport],
  );
  const completed = useMemo(
    () =>
      streams
        .filter((s) => s.status === "ENDED" && filterBySport(s))
        .slice(0, 6),
    [streams, filterBySport],
  );
  const todaysMatches = useMemo(() => {
    const todayStr = new Date().toDateString();
    return streams
      .filter((s) => {
        if (!filterBySport(s)) return false;
        const d = s.matchDate || s.startedAt;
        return d
          ? new Date(d).toDateString() === todayStr
          : s.status === "LIVE";
      })
      .slice(0, 4);
  }, [streams, filterBySport]);

  const activeCity = (nearMePref.city || user?.city || "").trim().toLowerCase();

  const upcomingTournaments = useMemo(() => {
    const filtered = tournaments.filter(
      (tour) =>
        tour.status !== "COMPLETED" &&
        (selectedSport === "ALL" || tour.sportType === selectedSport),
    );
    if (!activeCity) return filtered.slice(0, 6);
    const scoreLocation = (location?: string) => {
      const c = (location || "").trim().toLowerCase();
      if (!c) return 2;
      if (c === activeCity) return 0;
      if (c.includes(activeCity) || activeCity.includes(c)) return 1;
      return 2;
    };
    return [...filtered]
      .sort((a, b) => scoreLocation(a.location) - scoreLocation(b.location))
      .slice(0, 6);
  }, [tournaments, selectedSport, activeCity]);

  const hasNearbyTournament = useMemo(() => {
    if (!activeCity) return false;
    return upcomingTournaments.some((tour) => {
      const c = (tour.location || "").trim().toLowerCase();
      return Boolean(
        c &&
          (c === activeCity ||
            c.includes(activeCity) ||
            activeCity.includes(c)),
      );
    });
  }, [upcomingTournaments, activeCity]);

  const heroSlides = useMemo(() => {
    const allLive = streams.filter((s) => s.status === "LIVE");
    if (allLive.length > 0) return allLive.slice(0, 4);
    const ended = streams.filter((s) => s.status === "ENDED");
    const withThumb = ended.filter((s) =>
      Boolean(resolveStreamThumbnailUrl(s, true)),
    );
    const pool = withThumb.length > 0 ? withThumb : ended;
    return [...pool]
      .sort((a, b) => {
        const aTime =
          new Date(
            a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0,
          ).getTime() || 0;
        const bTime =
          new Date(
            b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0,
          ).getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, 4);
  }, [streams]);

  const heroLiveSlides = useMemo(
    () => heroSlides.filter((s) => s.status === "LIVE"),
    [heroSlides],
  );
  const featuredHeroSlide = heroLiveSlides[0] || heroSlides[0] || null;

  const carouselSlides = useMemo(
    () => [
      { kind: "welcome" as const, id: "welcome" },
      ...heroSlides.map((stream) => ({
        kind: "match" as const,
        id: stream.id,
        stream,
      })),
    ],
    [heroSlides],
  );

  const handleHeroScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.round(x / (heroWidth + 12));
      setHeroIndex(Math.max(0, Math.min(carouselSlides.length - 1, idx)));
    },
    [heroWidth, carouselSlides.length],
  );

  const jumpToHeroSlide = useCallback(
    (idx: number) => {
      heroManualPausedRef.current = true;
      setHeroIndex(idx);
      heroListRef.current?.scrollToOffset({
        offset: idx * (heroWidth + 12),
        animated: true,
      });
    },
    [heroWidth],
  );

  useEffect(() => {
    if (heroIndex >= carouselSlides.length) {
      setHeroIndex(0);
    }
  }, [heroIndex, carouselSlides.length]);

  useEffect(() => {
    if (activeSection !== "for-you" || carouselSlides.length <= 1) return;
    const timer = setInterval(() => {
      if (heroManualPausedRef.current) return;
      setHeroIndex((prev) => {
        const next = (prev + 1) % carouselSlides.length;
        heroListRef.current?.scrollToOffset({
          offset: next * (heroWidth + 12),
          animated: true,
        });
        return next;
      });
    }, 6500);
    return () => clearInterval(timer);
  }, [activeSection, carouselSlides.length, heroWidth]);

  const totalLiveCount = useMemo(
    () => streams.filter((s) => s.status === "LIVE").length,
    [streams],
  );

  const isLoading = streamsQuery.isPending && streams.length === 0;
  const errorMessage =
    streamsQuery.isError && streams.length === 0
      ? extractApiError(
          streamsQuery.error,
          "Unable to load broadcasts from server.",
        )
      : null;

  const openMatch = (id: string) => router.push(`/match/${id}`);
  const openTournament = (id: string) => router.push(`/tournament/${id}`);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={["top"]}
    >
      <SwipeTabWrapper currentTab="home">
        {/* Website-parity Top Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.headerBg,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => {
              setSelectedSport("ALL");
              handleSelectSection("for-you");
            }}
            style={styles.brandRow}
            accessibilityLabel="MaidanLive Home"
          >
            <View
              style={[styles.brandLogoMark, { backgroundColor: colors.brand }]}
            >
              <Radio size={15} color="#FFFFFF" />
            </View>
            <Text style={[styles.brandText, { color: colors.text }]}>
              Maidan<Text style={{ color: colors.brand }}>Live</Text>
            </Text>
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable
              onPress={openNearMe}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: nearMeActive ? colors.emerald : colors.border,
                },
              ]}
              hitSlop={6}
              accessibilityLabel={tr("Near Me / Location", "मेरे पास / स्थान")}
            >
              {nearMePref.useCurrentLocation && nearMeActive ? (
                <Navigation size={17} color={colors.emerald} />
              ) : (
                <MapPin
                  size={17}
                  color={nearMeActive ? colors.emerald : colors.icon}
                />
              )}
              {nearMeActive ? (
                <View
                  style={[
                    styles.notifBadge,
                    {
                      backgroundColor: colors.emerald,
                      borderColor: colors.headerBg,
                      minWidth: 9,
                      height: 9,
                      paddingHorizontal: 0,
                      borderRadius: 5,
                    },
                  ]}
                />
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => router.push("/search")}
              style={[
                styles.iconBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              hitSlop={6}
              accessibilityLabel="Search MaidanLive"
            >
              <Search size={17} color={colors.icon} />
            </Pressable>
            {user ? (
              <>
                <Pressable
                  onPress={() => router.push("/notifications")}
                  style={[
                    styles.iconBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  hitSlop={6}
                  accessibilityLabel="Notifications"
                >
                  <Bell size={17} color={colors.icon} />
                  {unreadNotifCount > 0 ? (
                    <View
                      style={[
                        styles.notifBadge,
                        {
                          backgroundColor: colors.live,
                          borderColor: colors.headerBg,
                        },
                      ]}
                    >
                      <Text style={styles.notifBadgeText}>
                        {unreadNotifCount > 99 ? "99+" : unreadNotifCount}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
                <Pressable
                  onPress={() => router.push("/(tabs)/profile")}
                  style={[
                    styles.avatarBtn,
                    { borderColor: colors.brandBorder },
                  ]}
                  hitSlop={6}
                  accessibilityLabel="Account Profile"
                >
                  <TeamAvatar
                    name={user.name}
                    logoUrl={user.avatarUrl}
                    size={32}
                  />
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => router.push("/login")}
                style={[styles.signInBtn, { backgroundColor: colors.brand }]}
                hitSlop={6}
                accessibilityLabel="Sign In"
              >
                <LogIn size={14} color="#FFFFFF" />
                <Text style={styles.signInBtnText}>Sign In</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Always-Visible Horizontal Quick Nav Bar with Auto-Scroll */}
        <View
          style={[
            styles.quickNavWrap,
            { backgroundColor: colors.bg, borderBottomColor: colors.border },
          ]}
        >
          <IndependentHorizontalScroll
            ref={quickNavScrollRef}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickNavContent}
            onLayout={(e) => {
              quickNavViewportRef.current = e.nativeEvent.layout.width;
            }}
            onContentSizeChange={(w) => {
              quickNavContentWidthRef.current = w;
            }}
          >
            {QUICK_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.key;
              return (
                <Pressable
                  key={item.key}
                  onLayout={(e) => handlePillLayout(item.key, e)}
                  onPress={() => handleSelectSection(item.key)}
                  style={({ pressed }) => [
                    styles.quickPill,
                    isActive
                      ? {
                          backgroundColor: colors.brand,
                          borderColor: colors.brand,
                          shadowColor: colors.brand,
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: 0.24,
                          shadowRadius: 6,
                          elevation: 3,
                        }
                      : {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                    pressed && { opacity: 0.86 },
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                >
                  <Text
                    style={[
                      styles.quickPillText,
                      { color: isActive ? "#FFFFFF" : colors.textBody },
                    ]}
                  >
                    {isHi ? item.labelHi : item.label}
                  </Text>
                  {item.showLiveDot && totalLiveCount > 0 ? (
                    <View
                      style={[
                        styles.quickLiveDot,
                        { backgroundColor: isActive ? "#FFFFFF" : colors.live },
                      ]}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </IndependentHorizontalScroll>
        </View>

        {/* Inline Active View — Renders RIGHT HERE on the Home Page */}
        <ScrollView
          ref={mainScrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.brand}
              colors={[colors.brand]}
              progressBackgroundColor={colors.surface}
            />
          }
        >
          {activeSection === "for-you" ? (
            <>
              {/* Unified Featured Hero Carousel (Slide 0: Welcome Banner, Slides 1+: Live / Replay Cards) */}
              {isLoading ? (
                <View style={styles.heroWrap}>
                  <HeroMatchSkeleton width={heroWidth} />
                </View>
              ) : (
                <View style={styles.heroWrap}>
                  <IndependentHorizontalFlatList
                    ref={heroListRef as any}
                    data={carouselSlides}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item: any) => item.id}
                    snapToInterval={heroWidth + 12}
                    decelerationRate="fast"
                    contentContainerStyle={styles.heroListContent}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: 12 }} />
                    )}
                    onScrollBeginDrag={() => {
                      heroManualPausedRef.current = true;
                    }}
                    onMomentumScrollEnd={handleHeroScroll}
                    renderItem={({ item }: any) =>
                      item.kind === "welcome" ? (
                        <ForYouWelcomeSlide
                          width={heroWidth}
                          liveSlides={heroLiveSlides}
                          featuredSlide={featuredHeroSlide}
                          onWatchLive={() => handleSelectSection("live")}
                          onExploreTournaments={() =>
                            handleSelectSection("tournaments")
                          }
                        />
                      ) : (
                        <HeroMatchCard
                          stream={item.stream}
                          width={heroWidth}
                          onPress={() => openMatch(item.stream.id)}
                        />
                      )
                    }
                  />
                  {carouselSlides.length > 1 ? (
                    <View style={styles.dotsRow}>
                      {carouselSlides.map((slide, idx) => (
                        <Pressable
                          key={slide.id}
                          onPress={() => jumpToHeroSlide(idx)}
                          hitSlop={8}
                          style={styles.dotHit}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: idx === heroIndex }}
                          accessibilityLabel={
                            idx === 0
                              ? tr("Welcome banner", "वेलकम बैनर")
                              : `${tr("Featured match", "प्रमुख मैच")} ${idx}`
                          }
                        >
                          <View
                            style={[
                              styles.dot,
                              {
                                backgroundColor:
                                  idx === heroIndex
                                    ? colors.brand
                                    : isDark
                                    ? "rgba(255,255,255,0.22)"
                                    : "#CBD5E1",
                                width: idx === heroIndex ? 18 : 6,
                              },
                            ]}
                          />
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              )}

              {/* Sport Filter Shortcuts */}
              <View style={styles.sportRow}>
                {SPORT_KEYS.map((sp) => {
                  const active = selectedSport === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => setSelectedSport(active ? "ALL" : sp)}
                      style={styles.sportItem}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <View
                        style={[
                          styles.sportIconBox,
                          {
                            backgroundColor: active
                              ? colors.brandSoft
                              : colors.surface,
                            borderColor: active ? colors.brand : colors.border,
                          },
                        ]}
                      >
                        <SportGlyph sport={sp} size={26} />
                      </View>
                      <Text
                        style={[
                          styles.sportLabel,
                          {
                            color: active ? colors.brand : colors.textBody,
                            fontWeight: active ? "700" : "600",
                          },
                        ]}
                      >
                        {sp}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Personal Quick Actions Strip */}
              <IndependentHorizontalScroll
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickActionsContent}
              >
                <Pressable
                  onPress={() => router.push("/my-player-id")}
                  style={({ pressed }) => [
                    styles.quickActionChip,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Shield size={14} color={colors.emerald} />
                  <Text
                    style={[styles.quickActionText, { color: colors.text }]}
                  >
                    {tr("My Player ID", "मेरी प्लेयर ID")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/teams")}
                  style={({ pressed }) => [
                    styles.quickActionChip,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Users size={14} color={colors.brand} />
                  <Text
                    style={[styles.quickActionText, { color: colors.text }]}
                  >
                    {tr("My Teams", "मेरी टीमें")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/calendar")}
                  style={({ pressed }) => [
                    styles.quickActionChip,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <CalendarDays size={14} color={colors.brand} />
                  <Text
                    style={[styles.quickActionText, { color: colors.text }]}
                  >
                    {tr("Calendar", "कैलेंडर")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/following")}
                  style={({ pressed }) => [
                    styles.quickActionChip,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <UserCheck size={14} color={colors.textBody} />
                  <Text
                    style={[styles.quickActionText, { color: colors.text }]}
                  >
                    {tr("Following", "फ़ॉलोइंग")}
                  </Text>
                </Pressable>
              </IndependentHorizontalScroll>

              {/* Error Banner */}
              {errorMessage ? (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: colors.dangerBg,
                      borderColor: colors.dangerBorder,
                    },
                  ]}
                >
                  <AlertCircle size={18} color={colors.live} />
                  <Text style={[styles.errorText, { color: colors.text }]}>
                    {errorMessage}
                  </Text>
                  <Pressable
                    onPress={() => void streamsQuery.refetch()}
                    style={[styles.retryBtn, { backgroundColor: colors.live }]}
                  >
                    <RefreshCw size={14} color="#FFFFFF" />
                    <Text style={styles.retryBtnText}>Retry</Text>
                  </Pressable>
                </View>
              ) : null}

              {/* Live Now */}
              <View>
                <SectionHeader
                  title="Live Now"
                  count={liveNow.length}
                  actionLabel="See all"
                  onAction={() => handleSelectSection("live")}
                />
                {isLoading ? (
                  <ActivityIndicator
                    color={colors.brand}
                    style={styles.sectionSpinner}
                  />
                ) : liveNow.length > 0 ? (
                  <IndependentHorizontalFlatList
                    data={liveNow}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.railContent}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: 12 }} />
                    )}
                    renderItem={({ item }) => (
                      <MatchRailCard
                        stream={item}
                        onPress={() => openMatch(item.id)}
                      />
                    )}
                  />
                ) : (
                  <View
                    style={[
                      styles.emptyBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Radio size={18} color={colors.muted} />
                    <Text style={[styles.emptyText, { color: colors.muted }]}>
                      {selectedSport === "ALL"
                        ? "No live matches right now. Pull down to refresh."
                        : `No live ${selectedSport} matches right now.`}
                    </Text>
                  </View>
                )}
              </View>

              {/* Upcoming Matches */}
              {upcoming.length > 0 ? (
                <View>
                  <SectionHeader
                    title="Upcoming Matches"
                    count={upcoming.length}
                    actionLabel="See all"
                    onAction={() => handleSelectSection("live")}
                  />
                  <IndependentHorizontalFlatList
                    data={upcoming}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.railContent}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: 12 }} />
                    )}
                    renderItem={({ item }) => (
                      <MatchRailCard
                        stream={item}
                        onPress={() => openMatch(item.id)}
                      />
                    )}
                  />
                </View>
              ) : null}

              {/* Reels For You */}
              <View>
                <SectionHeader
                  title="Reels For You"
                  count={reelsList.length}
                  actionLabel="Watch"
                  onAction={() => router.replace("/(tabs)/reels")}
                />
                {reelsQuery.isPending && reelsList.length === 0 ? (
                  <ActivityIndicator
                    color={colors.brand}
                    style={styles.sectionSpinner}
                  />
                ) : reelsList.length > 0 ? (
                  <IndependentHorizontalFlatList
                    data={reelsList}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.railContent}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: 10 }} />
                    )}
                    renderItem={({ item }) => (
                      <ReelRailCard
                        reel={item}
                        onPress={() =>
                          router.push(`/skills/${encodeURIComponent(item.id)}`)
                        }
                      />
                    )}
                  />
                ) : (
                  <View
                    style={[
                      styles.emptyBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.emptyText, { color: colors.muted }]}>
                      {reelsQuery.isError
                        ? "Could not load reels right now."
                        : "No reels published yet for this sport."}
                    </Text>
                  </View>
                )}
              </View>

              {/* Nearby City & Open Grounds Strip */}
              <View
                style={{
                  marginHorizontal: 16,
                  padding: 12,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    openNearMe();
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    flex: 1,
                    minHeight: 38,
                  }}
                >
                  <MapPin size={16} color={colors.brand} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: "800",
                        color: colors.text,
                      }}
                      numberOfLines={1}
                    >
                      {nearMePref.city || user?.city
                        ? tr(
                            `Near ${nearMePref.city || user?.city}`,
                            `${nearMePref.city || user?.city} के पास`,
                          )
                        : tr("Pick your city", "अपना शहर चुनें")}
                    </Text>
                    <Text
                      style={{ fontSize: 11, color: colors.muted }}
                      numberOfLines={1}
                    >
                      {tr(
                        "Tap to change local feed",
                        "लोकल फ़ीड बदलने के लिए टैप करें",
                      )}
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    router.push("/grounds");
                  }}
                  style={({ pressed }) => ({
                    minHeight: 38,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    backgroundColor: colors.brand,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Compass size={14} color="#FFFFFF" />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "800",
                      color: "#FFFFFF",
                    }}
                  >
                    {tr("Open Grounds", "ओपन ग्राउंड")}
                  </Text>
                </Pressable>
              </View>

              {/* Upcoming Tournaments */}
              {upcomingTournaments.length > 0 ? (
                <View>
                  <SectionHeader
                    title={
                      hasNearbyTournament
                        ? tr(
                            `Tournaments · Near ${
                              nearMePref.city || user?.city
                            }`,
                            `टूर्नामेंट · ${
                              nearMePref.city || user?.city
                            } के पास`,
                          )
                        : tr("Tournaments", "टूर्नामेंट")
                    }
                    count={upcomingTournaments.length}
                    actionLabel={tr("All events", "सभी")}
                    onAction={() => handleSelectSection("tournaments")}
                  />
                  <IndependentHorizontalFlatList
                    data={upcomingTournaments}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.railContent}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: 12 }} />
                    )}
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
                <View>
                  <SectionHeader
                    title="Today's Matches"
                    count={todaysMatches.length}
                  />
                  <View style={styles.verticalList}>
                    {todaysMatches.map((m) => (
                      <MatchListRow
                        key={m.id}
                        stream={m}
                        onPress={() => openMatch(m.id)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Recent Results */}
              {completed.length > 0 ? (
                <View>
                  <SectionHeader
                    title="Recent Results"
                    count={completed.length}
                  />
                  <View style={styles.verticalList}>
                    {completed.map((m) => (
                      <MatchListRow
                        key={m.id}
                        stream={m}
                        onPress={() => openMatch(m.id)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Sponsors */}
              {sponsors.length > 0 ? (
                <View>
                  <SectionHeader title="Official Partners" />
                  <IndependentHorizontalFlatList
                    data={sponsors}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.railContent}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: 10 }} />
                    )}
                    renderItem={({ item }) => (
                      <SponsorCard
                        sponsor={item}
                        onClick={() => void homeApi.trackSponsorClick(item.id)}
                      />
                    )}
                  />
                </View>
              ) : null}
            </>
          ) : activeSection === "live" ? (
            <InlineLiveSection streams={streams} />
          ) : activeSection === "tournaments" ? (
            <InlineTournamentsSection />
          ) : activeSection === "teams" ? (
            <InlineTeamsSection
              tournamentsCount={tournaments.length}
              liveMatchesCount={totalLiveCount}
            />
          ) : activeSection === "players" ? (
            <InlinePlayersSection />
          ) : activeSection === "academies" ? (
            <View style={{ paddingTop: 12 }}>
              <InlineAcademiesSection />
            </View>
          ) : (
            <InlineLeaderboardSection />
          )}
        </ScrollView>
      </SwipeTabWrapper>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandLogoMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.65,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  notifBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  notifBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  avatarBtn: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1.5,
  },
  signInBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 13,
  },
  signInBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  quickNavWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 11,
  },
  quickNavContent: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: "center",
  },
  quickPill: {
    minHeight: 39,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  quickPillText: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.05,
  },
  quickLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  scrollContent: {
    paddingTop: 0,
    paddingBottom: 36,
    gap: 20,
  },
  heroSkeleton: {
    height: 208,
    marginHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  skeletonLabel: {
    fontSize: 13,
  },
  heroWrap: {
    paddingTop: 12,
  },
  heroListContent: {
    paddingHorizontal: 16,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
    marginTop: 8,
  },
  dotHit: {
    minWidth: 20,
    minHeight: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  sportRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    gap: 8,
  },
  sportItem: {
    flex: 1,
    alignItems: "center",
    gap: 7,
    paddingVertical: 2,
  },
  sportIconBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sportLabel: {
    fontSize: 12,
    letterSpacing: 0.1,
  },
  quickActionsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickActionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickActionText: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: 0.05,
  },
  errorBanner: {
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  errorText: {
    fontSize: 13,
    flex: 1,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  sectionSpinner: {
    marginVertical: 18,
  },
  railContent: {
    paddingHorizontal: 16,
    paddingVertical: 2,
  },
  verticalList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  emptyBox: {
    marginHorizontal: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 17,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  emptyText: {
    fontSize: 13,
    flex: 1,
  },
});

export default function HomeScreenRoute() {
  const inPager = useIsInsidePagerSlot();
  if (!inPager) return null;
  return <HomeScreenContent />;
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  AlertCircle,
  Calendar,
  Radio,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import { homeApi } from "../../src/services/homeApi";
import { extractApiError } from "../../src/api/client";
import { getSocketClient, retainFeedRoom } from "../../src/socket/client";
import { LiveStreamData } from "../../src/types/models";
import { COLORS } from "../../src/theme/colors";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../src/theme/themedPalette";
import { useLanguage } from "../../src/context/LanguageContext";
import { useToast } from "../../src/context/ToastContext";
import {
  LiveBroadcastCard,
  UpcomingFixtureCard,
} from "../../src/components/live/LiveMatchCards";
import {
  cancelMatchReminderNotifications,
  loadSavedMatchReminders,
  saveMatchReminders,
  scheduleMatchReminderNotifications,
} from "../../src/utils/matchReminders";
import {
  formatCacheAge,
  readOfflineCache,
  writeOfflineCache,
} from "../../src/utils/offlineCache";

const ALL_SPORTS = [
  "Cricket",
  "Kabaddi",
  "Football",
  "Volleyball",
  "Other",
] as const;
const QUICK_SPORTS = ["Cricket", "Kabaddi", "Football", "Volleyball"] as const;

type HeroViewMode = "ALL" | "LIVE" | "UPCOMING";

export default function LiveStreamsScreen() {
  const { COLORS } = useThemedColors();
  const { tr, language } = useLanguage();
  const { showToast } = useToast();
  const styles = useScreenStyles();
  const { width } = useWindowDimensions();
  const liveRailCardWidth = Math.min(
    320,
    Math.max(256, Math.round(width * 0.76)),
  );

  const [heroView, setHeroView] = useState<HeroViewMode>("ALL");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [expandLive, setExpandLive] = useState(false);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [remindedIds, setRemindedIds] = useState<string[]>([]);
  const [cachedStreams, setCachedStreams] = useState<LiveStreamData[]>([]);
  const [cacheSavedAt, setCacheSavedAt] = useState<number | null>(null);

  useEffect(() => {
    void loadSavedMatchReminders().then(setRemindedIds);
    void readOfflineCache<LiveStreamData[]>("live_streams_list").then((env) => {
      if (env && Array.isArray(env.data) && env.data.length > 0) {
        setCachedStreams(env.data);
        setCacheSavedAt(env.savedAt);
      }
    });
  }, []);

  const streamsQuery = useQuery({
    queryKey: ["streams", "live-tab"],
    queryFn: async () => {
      const fresh = await homeApi.getStreams();
      if (Array.isArray(fresh) && fresh.length > 0) {
        void writeOfflineCache("live_streams_list", fresh);
        setCacheSavedAt(Date.now());
      }
      return fresh;
    },
    staleTime: 20_000,
  });

  const streams =
    streamsQuery.data && streamsQuery.data.length > 0
      ? streamsQuery.data
      : cachedStreams;

  const toggleReminder = useCallback(
    (streamId: string) => {
      const targetStream = streams.find((s) => s.id === streamId);
      const isRemoving = remindedIds.includes(streamId);

      // Optimistic toggle
      setRemindedIds((prev) => {
        const next = isRemoving
          ? prev.filter((id) => id !== streamId)
          : [streamId, ...prev];
        void saveMatchReminders(next);
        return next;
      });

      if (isRemoving) {
        void cancelMatchReminderNotifications(streamId);
        showToast(tr("Reminder removed", "रिमाइंडर हटाया गया"), "ok");
        return;
      }

      const title =
        targetStream?.matchTitle ||
        (targetStream
          ? `${targetStream.teamAName} vs ${targetStream.teamBName}`
          : "MaidanLive Match");

      void scheduleMatchReminderNotifications({
        id: streamId,
        title,
        matchDate: targetStream?.matchDate,
        tournamentName: targetStream?.tournamentName,
      }).then((res) => {
        if (res.scheduled) {
          showToast(
            tr(
              "Kickoff reminder set (15 min before & start)",
              "किकऑफ़ रिमाइंडर सेट (15 मिनट पहले और शुरू होने पर)",
            ),
            "ok",
          );
        } else if (res.reason) {
          showToast(res.reason, "ok");
        }
      });
    },
    [streams, remindedIds, showToast, tr],
  );

  const refetchRef = useRef(streamsQuery.refetch);
  refetchRef.current = streamsQuery.refetch;

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) void refetchRef.current();
      hasConnectedOnce = true;
    };

    const handleFeedUpdate = () => {
      void refetchRef.current();
    };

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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await streamsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [streamsQuery]);

  const matchesFilter = useCallback(
    (s: LiveStreamData) => {
      if (sportFilter !== "ALL") {
        const sport = s.gameName || s.score?.sportType || "";
        if (sport !== sportFilter) return false;
      }
      const q = search.trim().toLowerCase();
      if (q) {
        const hay = [
          s.matchTitle,
          s.teamAName,
          s.teamBName,
          s.tournamentName,
          s.location,
          s.gameName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [sportFilter, search],
  );

  const liveMatches = useMemo(
    () => streams.filter((s) => s.status === "LIVE" && matchesFilter(s)),
    [streams, matchesFilter],
  );

  const upcomingMatches = useMemo(
    () =>
      streams
        .filter((s) => s.status === "UPCOMING" && matchesFilter(s))
        .sort((a, b) => {
          const aTime = a.matchDate
            ? new Date(a.matchDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          const bTime = b.matchDate
            ? new Date(b.matchDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          return aTime - bTime;
        }),
    [streams, matchesFilter],
  );

  const upcomingToday = useMemo(() => {
    const todayStr = new Date().toDateString();
    return upcomingMatches.filter((m) => {
      if (!m.matchDate) return false;
      const d = new Date(m.matchDate);
      return !Number.isNaN(d.getTime()) && d.toDateString() === todayStr;
    });
  }, [upcomingMatches]);

  const visibleUpcoming = showAllUpcoming
    ? upcomingMatches
    : upcomingToday.length > 0
    ? upcomingToday
    : upcomingMatches.slice(0, 6);

  const totalLiveCount = useMemo(
    () => streams.filter((s) => s.status === "LIVE").length,
    [streams],
  );

  const isLoading = streamsQuery.isPending && streams.length === 0;
  const fullError =
    streamsQuery.isError && streams.length === 0
      ? extractApiError(streamsQuery.error, "Failed to load live broadcasts.")
      : null;

  const showLiveSection = heroView === "ALL" || heroView === "LIVE";
  const showUpcomingSection = heroView === "ALL" || heroView === "UPCOMING";

  const openMatch = (id: string) => {
    router.push(`/match/${id}`);
  };

  const hasActiveFilters =
    sportFilter !== "ALL" || search.trim().length > 0 || heroView !== "ALL";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.eyebrow}>
            {tr("LIVE COVERAGE", "लाइव कवरेज")}
          </Text>
          <View style={styles.titleRow}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Text style={styles.title}>{tr("Broadcasts", "प्रसारण")}</Text>
              {totalLiveCount > 0 ? (
                <View style={styles.liveCountChip}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveCountText}>
                    {totalLiveCount} {tr("LIVE", "लाइव")}
                  </Text>
                </View>
              ) : null}
            </View>
            <Pressable
              onPress={() => router.push("/replays")}
              style={styles.replaysLinkBtn}
              hitSlop={8}
            >
              <Text style={styles.replaysLinkText}>
                {tr("Replays", "रीप्ले")}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* View mode tabs + Search + Sport strip */}
      <View style={styles.controlsBlock}>
        <View style={styles.modeTabsRow}>
          {(
            [
              { key: "ALL", label: tr("All", "सभी") },
              {
                key: "LIVE",
                label: `${tr("Live", "लाइव")} (${liveMatches.length})`,
              },
              {
                key: "UPCOMING",
                label: `${tr("Scheduled", "आगामी")} (${
                  upcomingMatches.length
                })`,
              },
            ] as const
          ).map((tab) => {
            const active = heroView === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setHeroView(tab.key);
                  if (tab.key === "UPCOMING") setShowAllUpcoming(true);
                }}
                style={[styles.modeTab, active && styles.modeTabActive]}
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    active && styles.modeTabTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={tr(
                "Search teams, match, tournament...",
                "टीम, मैच, टूर्नामेंट खोजें...",
              )}
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
            />
            {search.length > 0 ? (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <X size={16} color={COLORS.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => setFilterOpen(true)}
            style={[
              styles.filterIconBtn,
              sportFilter !== "ALL" && styles.filterIconBtnActive,
            ]}
            accessibilityLabel="Filter by sport"
          >
            <SlidersHorizontal
              size={18}
              color={sportFilter !== "ALL" ? COLORS.white : COLORS.textPrimary}
            />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sportChipsRow}
        >
          <Pressable
            onPress={() => setSportFilter("ALL")}
            style={[
              styles.sportChip,
              sportFilter === "ALL" && styles.sportChipActive,
            ]}
          >
            <Text
              style={[
                styles.sportChipText,
                sportFilter === "ALL" && styles.sportChipTextActive,
              ]}
            >
              {tr("All Sports", "सभी खेल")}
            </Text>
          </Pressable>
          {QUICK_SPORTS.map((sp) => {
            const active = sportFilter === sp;
            return (
              <Pressable
                key={sp}
                onPress={() => setSportFilter(active ? "ALL" : sp)}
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
          {sportFilter !== "ALL" &&
          !QUICK_SPORTS.includes(
            sportFilter as (typeof QUICK_SPORTS)[number],
          ) ? (
            <Pressable
              onPress={() => setFilterOpen(true)}
              style={[styles.sportChip, styles.sportChipActive]}
            >
              <Text style={[styles.sportChipText, styles.sportChipTextActive]}>
                {sportFilter}
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>

      {/* Main Feed */}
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
        {/* Stale refresh warning when cached data exists */}
        {streamsQuery.isError && streams.length > 0 ? (
          <View style={styles.staleBanner}>
            <Text style={styles.staleText} numberOfLines={1}>
              {cacheSavedAt
                ? `${tr("Offline snapshot", "ऑफ़लाइन डेटा")} · ${formatCacheAge(
                    cacheSavedAt,
                    language === "hi",
                  )}`
                : tr(
                    "Could not refresh — showing last loaded matches.",
                    "रीफ़्रेश नहीं हो सका — पिछला डेटा दिख रहा है।",
                  )}
            </Text>
            <Pressable
              onPress={() => void streamsQuery.refetch()}
              style={styles.staleRetry}
            >
              <RefreshCw size={12} color={COLORS.textPrimary} />
              <Text style={styles.staleRetryText}>
                {tr("Retry", "पुनः प्रयास")}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.centerText}>Loading live broadcasts...</Text>
          </View>
        ) : fullError ? (
          <View style={styles.errorBox}>
            <AlertCircle size={22} color={COLORS.live} />
            <Text style={styles.errorTitle}>Couldn't load broadcasts</Text>
            <Text style={styles.errorDesc}>{fullError}</Text>
            <Pressable
              onPress={() => void streamsQuery.refetch()}
              style={styles.primaryRetryBtn}
            >
              <RefreshCw size={14} color={COLORS.white} />
              <Text style={styles.primaryRetryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Live Now Section */}
            {showLiveSection ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Radio size={17} color={COLORS.live} />
                    <Text style={styles.sectionTitle}>
                      Live Now ({liveMatches.length})
                    </Text>
                  </View>
                  {liveMatches.length > 1 ? (
                    <Pressable
                      onPress={() => setExpandLive((prev) => !prev)}
                      hitSlop={8}
                    >
                      <Text style={styles.sectionAction}>
                        {expandLive ? "Rail View" : "See All"}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {liveMatches.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Radio size={20} color={COLORS.textMuted} />
                    <View style={styles.emptyTextWrap}>
                      <Text style={styles.emptyTitle}>
                        No live matches right now
                      </Text>
                      <Text style={styles.emptyDesc}>
                        {hasActiveFilters
                          ? "Try clearing your sport or search filter."
                          : "Scheduled fixtures will appear below before kickoff or toss."}
                      </Text>
                    </View>
                    {hasActiveFilters ? (
                      <Pressable
                        onPress={() => {
                          setSportFilter("ALL");
                          setSearch("");
                          setHeroView("ALL");
                        }}
                        style={styles.clearBtn}
                      >
                        <Text style={styles.clearBtnText}>Reset</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : expandLive ? (
                  <View style={styles.verticalList}>
                    {liveMatches.map((stream, idx) => (
                      <LiveBroadcastCard
                        key={stream.id}
                        stream={stream}
                        featured={idx === 0}
                        onPress={() => openMatch(stream.id)}
                      />
                    ))}
                  </View>
                ) : (
                  <FlatList
                    data={liveMatches}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    snapToInterval={liveRailCardWidth + 12}
                    decelerationRate="fast"
                    contentContainerStyle={styles.railContent}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: 12 }} />
                    )}
                    renderItem={({ item, index }) => (
                      <LiveBroadcastCard
                        stream={item}
                        width={liveRailCardWidth}
                        featured={index === 0}
                        onPress={() => openMatch(item.id)}
                      />
                    )}
                  />
                )}
              </View>
            ) : null}

            {/* Upcoming Section */}
            {showUpcomingSection ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Calendar size={17} color={COLORS.brand} />
                    <Text style={styles.sectionTitle}>
                      {!showAllUpcoming && upcomingToday.length > 0
                        ? `Upcoming Today (${upcomingToday.length})`
                        : `Upcoming (${upcomingMatches.length})`}
                    </Text>
                  </View>
                  {upcomingMatches.length > 0 ? (
                    <Pressable
                      onPress={() => setShowAllUpcoming((prev) => !prev)}
                      hitSlop={8}
                    >
                      <Text style={styles.sectionAction}>
                        {showAllUpcoming ? "Today Only" : "See All"}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {visibleUpcoming.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Calendar size={20} color={COLORS.textMuted} />
                    <View style={styles.emptyTextWrap}>
                      <Text style={styles.emptyTitle}>
                        No upcoming streams scheduled
                      </Text>
                      <Text style={styles.emptyDesc}>
                        Fixtures scheduled by organizers will appear here.
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.verticalList}>
                    {visibleUpcoming.map((stream) => (
                      <UpcomingFixtureCard
                        key={stream.id}
                        stream={stream}
                        reminded={remindedIds.includes(stream.id)}
                        onToggleReminder={() => toggleReminder(stream.id)}
                        onPress={() => openMatch(stream.id)}
                      />
                    ))}
                  </View>
                )}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Sport Filter Sheet Modal */}
      <Modal
        visible={filterOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setFilterOpen(false)}
        >
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <View style={styles.sectionTitleRow}>
                <SlidersHorizontal size={16} color={COLORS.brand} />
                <Text style={styles.modalTitle}>Filter by Sport</Text>
              </View>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.modalGrid}>
              <Pressable
                onPress={() => {
                  setSportFilter("ALL");
                  setFilterOpen(false);
                }}
                style={[
                  styles.modalOption,
                  sportFilter === "ALL" && styles.modalOptionActive,
                ]}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    sportFilter === "ALL" && styles.modalOptionTextActive,
                  ]}
                >
                  All Sports
                </Text>
              </Pressable>

              {ALL_SPORTS.map((sp) => {
                const active = sportFilter === sp;
                return (
                  <Pressable
                    key={sp}
                    onPress={() => {
                      setSportFilter(sp);
                      setFilterOpen(false);
                    }}
                    style={[
                      styles.modalOption,
                      active && styles.modalOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        active && styles.modalOptionTextActive,
                      ]}
                    >
                      {sp}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.bg,
    },
    header: {
      paddingHorizontal: 18,
      paddingTop: 14,
      paddingBottom: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    headerTitleWrap: {
      gap: 2,
    },
    eyebrow: {
      color: COLORS.live,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1.35,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    title: {
      color: COLORS.textPrimary,
      fontSize: 25,
      fontWeight: "800",
      letterSpacing: -0.55,
    },
    liveCountChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor: COLORS.liveSoft,
      borderWidth: 1,
      borderColor: "rgba(239,68,68,0.4)",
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
      fontWeight: "800",
    },
    replaysLinkBtn: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 12,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
    },
    replaysLinkText: {
      color: COLORS.brand,
      fontSize: 12,
      fontWeight: "700",
    },
    controlsBlock: {
      paddingTop: 14,
      paddingBottom: 13,
      gap: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    modeTabsRow: {
      flexDirection: "row",
      gap: 9,
      paddingHorizontal: 18,
    },
    modeTab: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
    },
    modeTabActive: {
      backgroundColor: COLORS.brandSoft,
      borderColor: COLORS.brand,
    },
    modeTabText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "700",
    },
    modeTabTextActive: {
      color: COLORS.brand,
    },
    searchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: 18,
    },
    searchWrap: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      height: 46,
    },
    searchInput: {
      flex: 1,
      color: COLORS.textPrimary,
      fontSize: 13,
      paddingVertical: 0,
    },
    filterIconBtn: {
      width: 46,
      height: 46,
      borderRadius: 14,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
      justifyContent: "center",
    },
    filterIconBtnActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    sportChipsRow: {
      paddingHorizontal: 18,
      gap: 9,
    },
    sportChip: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 20,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    sportChipActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    sportChipText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "700",
    },
    sportChipTextActive: {
      color: COLORS.white,
    },
    scrollContent: {
      paddingTop: 20,
      paddingBottom: 36,
      gap: 26,
    },
    staleBanner: {
      marginHorizontal: 16,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 10,
      backgroundColor: COLORS.liveSoft,
      borderWidth: 1,
      borderColor: "rgba(239,68,68,0.35)",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    staleText: {
      color: "#FECACA",
      fontSize: 12,
      flex: 1,
    },
    staleRetry: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 7,
      backgroundColor: "rgba(239,68,68,0.3)",
    },
    staleRetryText: {
      color: COLORS.textPrimary,
      fontSize: 11,
      fontWeight: "700",
    },
    centerBox: {
      paddingVertical: 56,
      alignItems: "center",
      gap: 10,
    },
    centerText: {
      color: COLORS.textSecondary,
      fontSize: 13,
    },
    errorBox: {
      marginHorizontal: 16,
      padding: 24,
      borderRadius: 16,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
      gap: 8,
    },
    errorTitle: {
      color: COLORS.textPrimary,
      fontSize: 16,
      fontWeight: "800",
    },
    errorDesc: {
      color: COLORS.textSecondary,
      fontSize: 13,
      textAlign: "center",
    },
    primaryRetryBtn: {
      marginTop: 6,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: COLORS.brand,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
    },
    primaryRetryText: {
      color: COLORS.white,
      fontSize: 13,
      fontWeight: "700",
    },
    section: {
      gap: 14,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 18,
    },
    sectionTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    sectionTitle: {
      color: COLORS.textPrimary,
      fontSize: 18,
      fontWeight: "800",
      letterSpacing: -0.3,
    },
    sectionAction: {
      color: COLORS.brand,
      fontSize: 13,
      fontWeight: "700",
    },
    railContent: {
      paddingHorizontal: 18,
    },
    verticalList: {
      paddingHorizontal: 18,
      gap: 14,
    },
    emptyBox: {
      marginHorizontal: 18,
      padding: 18,
      borderRadius: 16,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    emptyTextWrap: {
      flex: 1,
      gap: 2,
    },
    emptyTitle: {
      color: COLORS.textPrimary,
      fontSize: 14,
      fontWeight: "700",
    },
    emptyDesc: {
      color: COLORS.textSecondary,
      fontSize: 12,
      lineHeight: 17,
    },
    clearBtn: {
      backgroundColor: COLORS.brand,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
    },
    clearBtnText: {
      color: COLORS.white,
      fontSize: 12,
      fontWeight: "700",
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(2,6,23,0.72)",
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: COLORS.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderTopWidth: 1,
      borderColor: COLORS.borderStrong,
      padding: 22,
      paddingBottom: 34,
      gap: 18,
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    modalTitle: {
      color: COLORS.textPrimary,
      fontSize: 16,
      fontWeight: "800",
    },
    modalGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    modalOption: {
      width: "48%",
      paddingVertical: 13,
      borderRadius: 12,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
    },
    modalOptionActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    modalOptionText: {
      color: COLORS.textPrimary,
      fontSize: 13,
      fontWeight: "700",
    },
    modalOptionTextActive: {
      color: COLORS.white,
    },
  });

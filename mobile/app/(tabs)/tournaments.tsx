import { useCallback, useMemo, useState } from "react";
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
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  AlertCircle,
  Calendar,
  ChevronRight,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trophy,
  X,
} from "lucide-react-native";
import { tournamentsApi } from "../../src/services/tournamentsApi";
import { extractApiError, resolveApiMediaUrl } from "../../src/api/client";
import { TournamentData } from "../../src/types/models";
import { COLORS } from "../../src/theme/colors";
import { CachedImage } from "../../src/components/common/CachedImage";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../src/theme/themedPalette";
import { useLanguage } from "../../src/context/LanguageContext";
import { formatTournamentDateRange } from "../../src/utils/formatters";
import { SportGlyph } from "../../src/components/home/SportGlyph";
import { openLocationInMaps } from "../../src/utils/mapLink";

type StatusTab = "ALL" | "ONGOING" | "UPCOMING" | "COMPLETED";
type RegFilter = "ALL" | "OPEN" | "CLOSED";

const SPORTS = [
  "ALL",
  "Cricket",
  "Kabaddi",
  "Football",
  "Volleyball",
  "Other",
] as const;

export default function TournamentsScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const [statusTab, setStatusTab] = useState<StatusTab>("ALL");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [regFilter, setRegFilter] = useState<RegFilter>("ALL");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const tournamentsQuery = useQuery({
    queryKey: ["tournaments", "directory"],
    queryFn: () => tournamentsApi.listTournaments(),
    staleTime: 45_000,
  });

  const tournaments = tournamentsQuery.data ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await tournamentsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [tournamentsQuery]);

  const counts = useMemo(
    () => ({
      ALL: tournaments.length,
      ONGOING: tournaments.filter((t) => t.status === "ONGOING").length,
      UPCOMING: tournaments.filter((t) => t.status === "UPCOMING").length,
      COMPLETED: tournaments.filter((t) => t.status === "COMPLETED").length,
    }),
    [tournaments],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tournaments.filter((tour) => {
      if (statusTab !== "ALL" && tour.status !== statusTab) return false;
      if (sportFilter !== "ALL" && tour.sportType !== sportFilter) return false;
      if (regFilter === "OPEN" && !tour.registrationOpen) return false;
      if (regFilter === "CLOSED" && tour.registrationOpen) return false;
      if (q) {
        const hay = [
          tour.name,
          tour.sportType,
          tour.location,
          tour.organizerName,
          tour.season,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tournaments, statusTab, sportFilter, regFilter, search]);

  const isLoading = tournamentsQuery.isPending && tournaments.length === 0;
  const errorMessage =
    tournamentsQuery.isError && tournaments.length === 0
      ? extractApiError(tournamentsQuery.error, "Unable to load tournaments.")
      : null;

  const hasFilters =
    statusTab !== "ALL" ||
    sportFilter !== "ALL" ||
    regFilter !== "ALL" ||
    search.trim().length > 0;

  const renderCard = ({ item }: { item: TournamentData }) => {
    const logo = resolveApiMediaUrl(item.logoUrl);
    const dateRange = formatTournamentDateRange(item.startDate, item.endDate);
    const isOngoing = item.status === "ONGOING";
    const isCompleted = item.status === "COMPLETED";

    return (
      <Pressable
        onPress={() => router.push(`/tournament/${item.id}`)}
        style={styles.card}
        accessibilityRole="button"
      >
        <View style={styles.cardTop}>
          {logo ? (
            <CachedImage
              uri={logo}
              style={styles.logo}
              contentFit="cover"
            />
          ) : (
            <View style={[styles.logo, styles.logoFallback]}>
              <Trophy size={22} color={COLORS.brand} />
            </View>
          )}

          <View style={styles.cardTitleBlock}>
            <View style={styles.sportRow}>
              <SportGlyph sport={item.sportType} size={14} />
              <Text style={styles.sportText}>{item.sportType}</Text>
              {item.registrationOpen && !isCompleted ? (
                <Text style={styles.regOpenTag}>
                  {tr("REG OPEN", "पंजीकरण खुला")}
                </Text>
              ) : null}
            </View>
            <Text style={styles.cardName} numberOfLines={2}>
              {item.name}
            </Text>
          </View>

          <ChevronRight size={18} color={COLORS.textMuted} />
        </View>

        <View style={styles.cardMeta}>
          <View style={styles.metaLine}>
            <Calendar size={13} color={COLORS.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {dateRange}
            </Text>
          </View>
          {item.location ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                void openLocationInMaps({
                  googleMapsUrl: item.googleMapsUrl,
                  location: item.location,
                });
              }}
              style={styles.metaLine}
              hitSlop={6}
            >
              <MapPin size={13} color={COLORS.textMuted} />
              <Text
                style={[styles.metaText, { textDecorationLine: "underline" }]}
                numberOfLines={1}
              >
                {item.location}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.cardFooter}>
          <Text
            style={[
              styles.statusText,
              isOngoing && { color: COLORS.emerald },
              isCompleted && { color: COLORS.textMuted },
            ]}
          >
            {item.status}
            {item.format ? ` · ${item.format.replace(/_/g, " ")}` : ""}
          </Text>
          {item.prizeMoney ? (
            <Text style={styles.prizeText} numberOfLines={1}>
              {item.prizeMoney}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          {tr("COMPETITIONS", "प्रतियोगिताएं")}
        </Text>
        <Text style={styles.title}>{tr("Tournaments", "टूर्नामेंट")}</Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              { key: "ALL", label: `${tr("All", "सभी")} (${counts.ALL})` },
              {
                key: "ONGOING",
                label: `${tr("Ongoing", "चल रहे")} (${counts.ONGOING})`,
              },
              {
                key: "UPCOMING",
                label: `${tr("Upcoming", "आगामी")} (${counts.UPCOMING})`,
              },
              {
                key: "COMPLETED",
                label: `${tr("Completed", "पूर्ण")} (${counts.COMPLETED})`,
              },
            ] as const
          ).map((tab) => {
            const active = statusTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setStatusTab(tab.key)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={tr(
                "Search tournament, organizer, city...",
                "टूर्नामेंट, आयोजक, शहर खोजें...",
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
              styles.filterBtn,
              regFilter !== "ALL" && styles.filterBtnActive,
            ]}
            accessibilityLabel="Filter registration status"
          >
            <SlidersHorizontal
              size={18}
              color={regFilter !== "ALL" ? COLORS.white : COLORS.textPrimary}
            />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sportsRow}
        >
          {SPORTS.map((sp) => {
            const active = sportFilter === sp;
            return (
              <Pressable
                key={sp}
                onPress={() => setSportFilter(sp)}
                style={[styles.sportChip, active && styles.sportChipActive]}
              >
                <Text
                  style={[
                    styles.sportChipText,
                    active && styles.sportChipTextActive,
                  ]}
                >
                  {sp === "ALL" ? tr("All Sports", "सभी खेल") : sp}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.centerText}>
            {tr("Loading tournaments...", "टूर्नामेंट लोड हो रहे हैं...")}
          </Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.centerBox}>
          <AlertCircle size={24} color={COLORS.live} />
          <Text style={styles.emptyTitle}>
            {tr("Couldn't load tournaments", "टूर्नामेंट लोड नहीं हो सके")}
          </Text>
          <Text style={styles.centerText}>{errorMessage}</Text>
          <Pressable
            onPress={() => void tournamentsQuery.refetch()}
            style={styles.retryBtn}
          >
            <RefreshCw size={14} color={COLORS.white} />
            <Text style={styles.retryBtnText}>
              {tr("Retry", "पुनः प्रयास करें")}
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderCard}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.brand}
              colors={[COLORS.brand]}
              progressBackgroundColor={COLORS.surface}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Trophy size={26} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No tournaments found</Text>
              <Text style={styles.centerText}>
                {hasFilters
                  ? "Try resetting your status, sport, or search filters."
                  : "New tournaments published by organizers will appear here."}
              </Text>
              {hasFilters ? (
                <Pressable
                  onPress={() => {
                    setStatusTab("ALL");
                    setSportFilter("ALL");
                    setRegFilter("ALL");
                    setSearch("");
                  }}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryBtnText}>Reset Filters</Text>
                </Pressable>
              ) : null}
            </View>
          }
        />
      )}

      {/* Registration Filter Modal */}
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
              <Text style={styles.modalTitle}>Registration Status</Text>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.modalOptions}>
              {(
                [
                  { key: "ALL", label: "All Tournaments" },
                  { key: "OPEN", label: "Registration Open" },
                  { key: "CLOSED", label: "Registration Closed" },
                ] as const
              ).map((opt) => {
                const active = regFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      setRegFilter(opt.key);
                      setFilterOpen(false);
                    }}
                    style={[styles.modalOpt, active && styles.modalOptActive]}
                  >
                    <Text
                      style={[
                        styles.modalOptText,
                        active && styles.modalOptTextActive,
                      ]}
                    >
                      {opt.label}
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
      paddingBottom: 15,
      backgroundColor: COLORS.bg,
    },
    eyebrow: {
      color: COLORS.brand,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.5,
      marginBottom: 4,
    },
    title: {
      color: COLORS.textPrimary,
      fontSize: 27,
      fontWeight: "900",
      letterSpacing: -0.8,
    },
    controls: {
      paddingTop: 13,
      paddingBottom: 13,
      gap: 12,
      backgroundColor: COLORS.bg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    tabsRow: {
      paddingHorizontal: 18,
      gap: 8,
    },
    tabBtn: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 999,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    tabBtnActive: {
      backgroundColor: COLORS.brandSoft,
      borderColor: COLORS.brand,
    },
    tabText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "750",
    },
    tabTextActive: {
      color: COLORS.brand,
      fontWeight: "900",
    },
    searchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingHorizontal: 18,
    },
    searchWrap: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 15,
      paddingHorizontal: 13,
      height: 48,
    },
    searchInput: {
      flex: 1,
      color: COLORS.textPrimary,
      fontSize: 13,
      paddingVertical: 0,
    },
    filterBtn: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
      justifyContent: "center",
    },
    filterBtnActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    sportsRow: {
      paddingHorizontal: 18,
      gap: 8,
    },
    sportChip: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 999,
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
      fontSize: 11,
      fontWeight: "750",
    },
    sportChipTextActive: {
      color: COLORS.white,
      fontWeight: "900",
    },
    listContent: {
      paddingHorizontal: 16,
      paddingTop: 15,
      paddingBottom: 34,
    },
    card: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 20,
      padding: 15,
      gap: 13,
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 3,
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    logo: {
      width: 56,
      height: 56,
      borderRadius: 15,
      backgroundColor: COLORS.surfaceMuted,
    },
    logoFallback: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
    },
    cardTitleBlock: {
      flex: 1,
      gap: 5,
    },
    sportRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      flexWrap: "wrap",
    },
    sportText: {
      color: COLORS.brand,
      fontSize: 11,
      fontWeight: "850",
      letterSpacing: 0.2,
    },
    regOpenTag: {
      color: COLORS.emerald,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 0.45,
      backgroundColor: COLORS.surfaceElevated,
      overflow: "hidden",
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
    },
    cardName: {
      color: COLORS.textPrimary,
      fontSize: 16,
      fontWeight: "850",
      lineHeight: 21,
      letterSpacing: -0.2,
    },
    cardMeta: {
      gap: 8,
      paddingLeft: 2,
    },
    metaLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 17,
    },
    metaText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "550",
      flexShrink: 1,
    },
    cardFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.border,
      paddingTop: 12,
      marginTop: 1,
      gap: 8,
    },
    statusText: {
      color: COLORS.textSecondary,
      fontSize: 10,
      fontWeight: "850",
      letterSpacing: 0.45,
      flexShrink: 1,
    },
    prizeText: {
      color: COLORS.amber,
      fontSize: 12,
      fontWeight: "850",
      maxWidth: 140,
      textAlign: "right",
    },
    centerBox: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 30,
      gap: 12,
    },
    emptyBox: {
      paddingVertical: 54,
      paddingHorizontal: 24,
      alignItems: "center",
      gap: 12,
    },
    emptyTitle: {
      color: COLORS.textPrimary,
      fontSize: 17,
      fontWeight: "850",
      textAlign: "center",
    },
    centerText: {
      color: COLORS.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      textAlign: "center",
    },
    retryBtn: {
      marginTop: 7,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      backgroundColor: COLORS.brand,
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderRadius: 13,
    },
    retryBtnText: {
      color: COLORS.white,
      fontSize: 13,
      fontWeight: "850",
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(2,6,23,0.76)",
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: COLORS.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderTopWidth: 1,
      borderColor: COLORS.borderStrong,
      paddingHorizontal: 20,
      paddingTop: 23,
      paddingBottom: 36,
      gap: 18,
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    modalTitle: {
      color: COLORS.textPrimary,
      fontSize: 18,
      fontWeight: "850",
    },
    modalOptions: {
      gap: 10,
    },
    modalOpt: {
      paddingVertical: 15,
      paddingHorizontal: 16,
      borderRadius: 15,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    modalOptActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    modalOptText: {
      color: COLORS.textPrimary,
      fontSize: 14,
      fontWeight: "750",
    },
    modalOptTextActive: {
      color: COLORS.white,
      fontWeight: "850",
    },
  });

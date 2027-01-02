import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { IndependentHorizontalScroll } from "../common/IndependentHorizontalScroll";
import { router } from "expo-router";
import {
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  ChevronRight,
  MapPin,
  Plus,
  Radio,
  Search,
  Shield,
  Trophy,
  Users,
  X,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { resolveApiMediaUrl } from "../../api/client";
import { tournamentsApi } from "../../services/tournamentsApi";
import { teamsApi } from "../../services/teamsApi";
import { playersApi } from "../../services/playersApi";
import {
  academiesApi,
  formatAcademyFeeSummary,
} from "../../services/academiesApi";
import { leaderboardsApi } from "../../services/leaderboardsApi";
import { LiveStreamData } from "../../types/models";
import {
  SPORT_KEYS,
  formatCompactCount,
  formatTournamentDateRange,
} from "../../utils/formatters";
import { TeamAvatar } from "./TeamAvatar";
import { MatchListRow } from "./HomeCards";
import { TopNavHeroBanner } from "./TopNavHeroBanner";
import { triggerLightHaptic } from "../../utils/haptics";

export type HomeSectionKey =
  | "for-you"
  | "live"
  | "tournaments"
  | "teams"
  | "players"
  | "academies"
  | "leaderboards";

/* ═══════════════════════════════════════════════════════════════
 * SHARED HELPERS
 * ═══════════════════════════════════════════════════════════════ */

/** Section header with title, subtitle, and optional action. */
function SectionHeader({
  title,
  subtitle,
  actionLabel,
  actionIcon,
  actionVariant = "primary",
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  actionVariant?: "primary" | "ghost";
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.headerRow}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          style={[styles.heading, { color: colors.text }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.sub, { color: colors.muted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            onAction();
          }}
          style={({ pressed }) => [
            actionVariant === "primary" ? styles.primaryBtn : styles.ghostBtn,
            actionVariant === "primary"
              ? { backgroundColor: colors.brand }
              : {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
            pressed && { opacity: 0.85 },
          ]}
          accessibilityLabel={actionLabel}
        >
          {actionIcon}
          <Text
            style={
              actionVariant === "primary"
                ? styles.primaryBtnText
                : [styles.ghostBtnText, { color: colors.brand }]
            }
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Search input with icon + clear button. */
function SearchBox({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.searchBox,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Search size={16} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        autoCorrect={false}
        autoCapitalize="none"
        style={[styles.searchInput, { color: colors.text }]}
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={8}>
          <X size={14} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Filter chip. */
function Chip({
  label,
  active,
  tone = "primary",
  onPress,
}: {
  label: string;
  active: boolean;
  tone?: "primary" | "soft";
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active
            ? tone === "soft"
              ? colors.brandSoft
              : colors.brand
            : colors.surface,
          borderColor: active
            ? tone === "soft"
              ? colors.brandBorder
              : colors.brand
            : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
      accessibilityLabel={label}
    >
      <Text
        style={[
          styles.chipText,
          {
            color: active
              ? tone === "soft"
                ? colors.brand
                : "#FFFFFF"
              : colors.textBody,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Small status badge (OPEN, LIVE, UPCOMING, etc.). */
function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: "success" | "live" | "neutral";
}) {
  const { colors } = useTheme();
  const bg =
    tone === "success"
      ? colors.emeraldSoft
      : tone === "live"
      ? colors.liveSoft
      : colors.surfaceMuted;
  const fg =
    tone === "success"
      ? colors.emerald
      : tone === "live"
      ? colors.live
      : colors.muted;
  return (
    <View style={[styles.statusBadge, { backgroundColor: bg }]}>
      <Text style={[styles.statusBadgeText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Empty state card with icon, title, optional subtitle, and CTA. */
function EmptyCard({
  icon,
  title,
  subtitle,
  actionLabel,
  actionIcon,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.emptyCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View
        style={[styles.emptyIconWrap, { backgroundColor: colors.surfaceMuted }]}
      >
        {icon}
      </View>
      <Text
        style={[styles.emptyTitle, { color: colors.text }]}
        numberOfLines={2}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={[styles.emptySub, { color: colors.muted }]}
          numberOfLines={3}
        >
          {subtitle}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            onAction();
          }}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: colors.brand, marginTop: 6 },
            pressed && { opacity: 0.85 },
          ]}
          accessibilityLabel={actionLabel}
        >
          {actionIcon}
          <Text style={styles.primaryBtnText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * LIVE INLINE
 * ═══════════════════════════════════════════════════════════════ */
export function InlineLiveSection({ streams }: { streams: LiveStreamData[] }) {
  const { colors } = useTheme();
  const [sport, setSport] = useState("ALL");
  const [mode, setMode] = useState<"ALL" | "LIVE" | "UPCOMING">("ALL");

  const filtered = useMemo(() => {
    return streams.filter((s) => {
      if (mode === "LIVE" && s.status !== "LIVE") return false;
      if (mode === "UPCOMING" && s.status !== "UPCOMING") return false;
      if (mode === "ALL" && s.status === "ENDED") return false;
      if (
        sport !== "ALL" &&
        s.gameName !== sport &&
        s.score?.sportType !== sport
      ) {
        return false;
      }
      return true;
    });
  }, [streams, mode, sport]);

  const liveCount = useMemo(
    () => streams.filter((s) => s.status === "LIVE").length,
    [streams],
  );

  return (
    <View style={styles.sectionOuter}>
      <TopNavHeroBanner
        section="live"
        accessibilityLabel="Live & Scheduled Broadcasts"
        liveMode={mode}
        onLiveModeChange={setMode}
        onOpenReplays={() => router.push("/replays")}
      />
      <View style={styles.sectionWrap}>
      <SectionHeader
        title="Live & Upcoming"
        subtitle={
          liveCount > 0
            ? `${liveCount} live now`
            : "No active live streams right now"
        }
        actionLabel="Full View"
        actionVariant="ghost"
        onAction={() => router.push("/(tabs)/live")}
      />

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {(["ALL", "LIVE", "UPCOMING"] as const).map((k) => (
          <Chip
            key={k}
            label={
              k === "ALL"
                ? "All Active"
                : k === "LIVE"
                ? "Live Now"
                : "Upcoming"
            }
            active={mode === k}
            onPress={() => setMode(k)}
          />
        ))}
        {["ALL", ...SPORT_KEYS].map((sp) => (
          <Chip
            key={`sp-${sp}`}
            label={sp === "ALL" ? "All Sports" : sp}
            active={sport === sp}
            tone="soft"
            onPress={() => setSport(sp)}
          />
        ))}
      </IndependentHorizontalScroll>

      {filtered.length > 0 ? (
        <View style={styles.list}>
          {filtered.map((m) => (
            <MatchListRow
              key={m.id}
              stream={m}
              onPress={() => router.push(`/match/${m.id}`)}
            />
          ))}
        </View>
      ) : (
        <EmptyCard
          icon={<Radio size={26} color={colors.muted} />}
          title="No matches found"
          subtitle="Try switching filters or check completed replays."
          actionLabel="Browse Replays"
          onAction={() => router.push("/replays")}
        />
      )}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * TOURNAMENTS INLINE
 * ═══════════════════════════════════════════════════════════════ */
export function InlineTournamentsSection() {
  const { colors } = useTheme();
  const [status, setStatus] = useState<
    "ALL" | "ONGOING" | "UPCOMING" | "COMPLETED"
  >("ALL");
  const [search, setSearch] = useState("");

  const q = useQuery({
    queryKey: ["tournaments", "inline-home"],
    queryFn: () => tournamentsApi.listTournaments(),
    staleTime: 45_000,
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (q.data || []).filter((t) => {
      if (status !== "ALL" && t.status !== status) return false;
      if (term) {
        const hay = `${t.name} ${t.sportType || ""} ${
          t.location || ""
        }`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [q.data, status, search]);

  return (
    <View style={styles.sectionOuter}>
      <TopNavHeroBanner
        section="tournaments"
        accessibilityLabel="Tournaments"
        tournamentStatus={status}
        onTournamentStatusChange={setStatus}
      />
      <View style={styles.sectionWrap}>
      <SectionHeader
        title="Tournaments"
        subtitle={`${filtered.length} competitions listed`}
        actionLabel="Create"
        actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} />}
        onAction={() => router.push("/tournament/create")}
      />

      <SearchBox
        value={search}
        onChangeText={setSearch}
        placeholder="Search tournaments, city or sport..."
      />

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {(["ALL", "ONGOING", "UPCOMING", "COMPLETED"] as const).map((k) => (
          <Chip
            key={k}
            label={k === "ALL" ? "All" : k.charAt(0) + k.slice(1).toLowerCase()}
            active={status === k}
            onPress={() => setStatus(k)}
          />
        ))}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator
          color={colors.brand}
          style={{ marginVertical: 24 }}
        />
      ) : filtered.length > 0 ? (
        <View style={styles.list}>
          {filtered.map((item) => {
            const logo = resolveApiMediaUrl(item.logoUrl);
            const dateRange = formatTournamentDateRange(
              item.startDate,
              item.endDate,
            );
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  triggerLightHaptic();
                  router.push(`/tournament/${item.id}`);
                }}
                style={({ pressed }) => [
                  styles.entityCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.92 : 1,
                  },
                ]}
                accessibilityLabel={`${item.name}, ${item.status}`}
              >
                {logo ? (
                  <Image source={{ uri: logo }} style={styles.entityLogo} />
                ) : (
                  <View
                    style={[
                      styles.entityLogo,
                      styles.logoCenter,
                      { backgroundColor: colors.brandSoft },
                    ]}
                  >
                    <Trophy size={22} color={colors.brand} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[styles.entityTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <StatusBadge
                      label={item.status}
                      tone={
                        item.status === "ONGOING"
                          ? "live"
                          : item.status === "COMPLETED"
                          ? "neutral"
                          : "success"
                      }
                    />
                  </View>
                  <Text
                    style={[styles.entityMeta, { color: colors.muted }]}
                    numberOfLines={1}
                  >
                    {item.sportType || "Sports"}
                    {item.location ? ` · ${item.location}` : ""}
                  </Text>
                  {dateRange ? (
                    <View style={styles.metaLine}>
                      <Calendar size={12} color={colors.muted} />
                      <Text
                        style={[styles.metaLineText, { color: colors.muted }]}
                        numberOfLines={1}
                      >
                        {dateRange}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <ChevronRight size={18} color={colors.muted} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <EmptyCard
          icon={<Trophy size={26} color={colors.muted} />}
          title="No tournaments match"
          subtitle="Try a different filter or search term."
          actionLabel="Host Tournament"
          actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} />}
          onAction={() => router.push("/tournament/create")}
        />
      )}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * TEAMS INLINE
 * ═══════════════════════════════════════════════════════════════ */
export function InlineTeamsSection({
  tournamentsCount = 0,
  liveMatchesCount = 0,
}: {
  tournamentsCount?: number;
  liveMatchesCount?: number;
}) {
  const { colors } = useTheme();
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("ALL");

  const q = useQuery({
    queryKey: ["teams", "inline-home"],
    queryFn: () => teamsApi.listTeams(),
    staleTime: 45_000,
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (q.data || []).filter((t) => {
      if (sport !== "ALL" && t.sportType !== sport) return false;
      if (term) {
        const hay = `${t.name} ${t.city || ""} ${
          t.sportType || ""
        }`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [q.data, search, sport]);

  return (
    <View style={styles.sectionOuter}>
      <TopNavHeroBanner
        section="teams"
        accessibilityLabel="Teams"
        teamsCount={q.data?.length ?? 0}
        tournamentsCount={tournamentsCount}
        liveMatchesCount={liveMatchesCount}
      />
      <View style={styles.sectionWrap}>
      <SectionHeader
        title="Teams"
        subtitle={`${filtered.length} registered squads`}
        actionLabel="Create Team"
        actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} />}
        onAction={() => router.push("/teams/create" as never)}
      />

      <SearchBox
        value={search}
        onChangeText={setSearch}
        placeholder="Search teams or cities..."
      />

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {["ALL", ...SPORT_KEYS].map((sp) => (
          <Chip
            key={sp}
            label={sp === "ALL" ? "All Sports" : sp}
            active={sport === sp}
            onPress={() => setSport(sp)}
          />
        ))}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator
          color={colors.brand}
          style={{ marginVertical: 24 }}
        />
      ) : filtered.length > 0 ? (
        <View style={styles.list}>
          {filtered.slice(0, 30).map((team) => (
            <Pressable
              key={team.id}
              onPress={() => {
                triggerLightHaptic();
                router.push(`/teams/${team.id}`);
              }}
              style={({ pressed }) => [
                styles.entityCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
              accessibilityLabel={`${team.name}, ${
                team.sportType || "Sports"
              } team`}
            >
              <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={48} />
              <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                <View style={styles.titleRow}>
                  <Text
                    style={[styles.entityTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {team.name}
                  </Text>
                  {team.recruitingOpen ? (
                    <StatusBadge label="OPEN" tone="success" />
                  ) : null}
                </View>
                <Text
                  style={[styles.entityMeta, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {team.sportType || "Sports"}
                  {team.city ? ` · ${team.city}` : ""}
                  {team.captainName ? ` · Capt: ${team.captainName}` : ""}
                </Text>
                <View style={styles.metaLine}>
                  <Users size={12} color={colors.muted} />
                  <Text
                    style={[styles.metaLineText, { color: colors.muted }]}
                    numberOfLines={1}
                  >
                    {team.playerCount ?? 0} players ·{" "}
                    {formatCompactCount(team.followersCount ?? 0)} followers
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyCard
          icon={<Shield size={26} color={colors.muted} />}
          title="No teams found"
          subtitle="Try a different filter or start your own team."
          actionLabel="Create Your Team"
          actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} />}
          onAction={() => router.push("/teams?create=1")}
        />
      )}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * PLAYERS INLINE
 * ═══════════════════════════════════════════════════════════════ */
export function InlinePlayersSection() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("");

  const q = useQuery({
    queryKey: ["players", "inline-home", search.trim(), sport],
    queryFn: () =>
      playersApi.listPublicVerifiedPlayers({
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(sport ? { sport } : {}),
        limit: 30,
      }),
    staleTime: 30_000,
  });

  const myPlayerSummaryQuery = useQuery({
    queryKey: ["players", "my-summary", user?.id || "guest"],
    queryFn: () => playersApi.getMyPlayerSummary(),
    enabled: Boolean(user?.id),
    staleTime: 60_000,
  });

  const players = q.data?.players || [];
  const totalPlayersCount = q.data?.allProfilesTotal ?? q.data?.total ?? players.length;
  const verifiedPlayersCount =
    q.data?.verifiedTotal ??
    players.filter((p) => p.hasVerificationBadge || p.isVerifiedPlayer).length;
  const mySummary = myPlayerSummaryQuery.data;

  return (
    <View style={styles.sectionOuter}>
      <TopNavHeroBanner
        section="players"
        accessibilityLabel="Players Directory"
        playersCount={totalPlayersCount}
        verifiedPlayersCount={verifiedPlayersCount}
        sportsCount={Math.max(4, SPORT_KEYS.length)}
        myPlayerUniqueId={mySummary?.isApproved ? mySummary.uniquePlayerId : null}
        hasPlayerProfile={Boolean(mySummary?.hasProfile)}
        onOpenPlayerCta={() => {
          if (mySummary?.isApproved && mySummary.uniquePlayerId) {
            router.push("/my-player-id");
          } else {
            router.push("/players/register");
          }
        }}
      />
      <View style={styles.sectionWrap}>
      <SectionHeader
        title="Players"
        subtitle="Verified athletes & local stars"
        actionLabel="My ID"
        actionIcon={<BadgeCheck size={14} color="#FFFFFF" strokeWidth={2.4} />}
        onAction={() => router.push("/my-player-id")}
      />

      <SearchBox
        value={search}
        onChangeText={setSearch}
        placeholder="Search players by name, city or ID..."
      />

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {["", ...SPORT_KEYS].map((sp) => (
          <Chip
            key={sp || "all"}
            label={sp || "All Sports"}
            active={sport === sp}
            onPress={() => setSport(sp)}
          />
        ))}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator
          color={colors.brand}
          style={{ marginVertical: 24 }}
        />
      ) : players.length > 0 ? (
        <View style={styles.list}>
          {players.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => {
                triggerLightHaptic();
                router.push(`/verified-player/${p.id}`);
              }}
              style={({ pressed }) => [
                styles.entityCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
              accessibilityLabel={`${p.fullName}, ${
                p.sports?.[0]?.sportName || "Athlete"
              }`}
            >
              <TeamAvatar
                name={p.fullName}
                logoUrl={p.profilePhotoUrl}
                size={48}
              />
              <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
                <View style={styles.titleRow}>
                  <Text
                    style={[styles.entityTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {p.fullName}
                  </Text>
                  {p.hasVerificationBadge || p.isVerifiedPlayer ? (
                    <BadgeCheck size={15} color={colors.emerald} />
                  ) : null}
                </View>
                <Text
                  style={[styles.entityMeta, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {p.sports?.[0]?.sportName || "Athlete"}
                  {p.city ? ` · ${p.city}` : ""}
                </Text>
                {p.uniquePlayerId ? (
                  <Text
                    style={[styles.metaLineText, { color: colors.brand }]}
                    numberOfLines={1}
                  >
                    {p.uniquePlayerId}
                  </Text>
                ) : null}
              </View>
              <ChevronRight size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyCard
          icon={<Users size={26} color={colors.muted} />}
          title="No players found"
          subtitle="Try a different search or check the full directory."
          actionLabel="Open Directory"
          onAction={() => router.push("/players")}
        />
      )}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * ACADEMIES INLINE
 * ═══════════════════════════════════════════════════════════════ */
export function InlineAcademiesSection() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [search, setSearch] = useState("");

  const q = useQuery({
    queryKey: ["academies", "inline-home", search.trim()],
    queryFn: () =>
      academiesApi.listPublicAcademies({
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 24,
      }),
    staleTime: 45_000,
  });

  const myAcademyQuery = useQuery({
    queryKey: ["academies", "my-summary", user?.id || "guest"],
    queryFn: () => academiesApi.getMySummary(),
    enabled: Boolean(user?.id),
    staleTime: 60_000,
  });

  const academies = q.data?.academies || [];
  const ownedSummary = myAcademyQuery.data;

  return (
    <View style={styles.sectionOuter}>
      <TopNavHeroBanner
        section="academies"
        accessibilityLabel="Sports Academy Directory"
        showMyAcademy={Boolean(
          ownedSummary &&
            (ownedSummary.ownedCount > 0 || ownedSummary.academies.length > 0),
        )}
        myAcademyUnread={ownedSummary?.unreadEnquiries ?? 0}
        onOpenMyAcademy={() => router.push("/my-academy")}
      />
      <View style={styles.sectionWrap}>
      <SectionHeader
        title="Sports Academies"
        subtitle="Coaching centers & trial programs"
        actionLabel="Add Academy"
        actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} />}
        onAction={() => router.push("/academies/register")}
      />

      <SearchBox
        value={search}
        onChangeText={setSearch}
        placeholder="Search academies by name or city..."
      />

      {q.isPending ? (
        <ActivityIndicator
          color={colors.brand}
          style={{ marginVertical: 24 }}
        />
      ) : academies.length > 0 ? (
        <View style={styles.list}>
          {academies.map((ac) => {
            const logo = resolveApiMediaUrl(ac.logoUrl || ac.coverImageUrl);
            const fees = formatAcademyFeeSummary(ac);
            return (
              <Pressable
                key={ac.id}
                onPress={() => {
                  triggerLightHaptic();
                  router.push(`/academies/${ac.id}`);
                }}
                style={({ pressed }) => [
                  styles.entityCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.92 : 1,
                  },
                ]}
                accessibilityLabel={`${ac.name} academy`}
              >
                {logo ? (
                  <Image source={{ uri: logo }} style={styles.entityLogo} />
                ) : (
                  <View
                    style={[
                      styles.entityLogo,
                      styles.logoCenter,
                      { backgroundColor: colors.brandSoft },
                    ]}
                  >
                    <Building2 size={22} color={colors.brand} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[styles.entityTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {ac.name}
                    </Text>
                    {ac.admissionOpen ? (
                      <StatusBadge label="OPEN" tone="success" />
                    ) : null}
                  </View>
                  <View style={styles.metaLine}>
                    <MapPin size={12} color={colors.muted} />
                    <Text
                      style={[styles.metaLineText, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {[ac.city, ac.state].filter(Boolean).join(", ") ||
                        "Location listed"}
                    </Text>
                  </View>
                  {fees ? (
                    <Text
                      style={[styles.metaLineText, { color: colors.brand }]}
                      numberOfLines={1}
                    >
                      {fees}
                    </Text>
                  ) : null}
                </View>
                <ChevronRight size={18} color={colors.muted} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <EmptyCard
          icon={<Building2 size={26} color={colors.muted} />}
          title="No academies found"
          subtitle="Try a different search or register your academy."
          actionLabel="Register Academy"
          actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} />}
          onAction={() => router.push("/academies/register")}
        />
      )}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * LEADERBOARD INLINE
 * ═══════════════════════════════════════════════════════════════ */
export function InlineLeaderboardSection() {
  const { colors } = useTheme();
  const [sport, setSport] = useState<
    "Cricket" | "Kabaddi" | "Football" | "Volleyball"
  >("Cricket");
  const metricBySport: Record<string, { key: string; unit: string }> = {
    Cricket: { key: "runs", unit: "Runs" },
    Kabaddi: { key: "totalKabaddiPoints", unit: "Pts" },
    Football: { key: "goals", unit: "Goals" },
    Volleyball: { key: "attackPoints", unit: "Pts" },
  };
  const metric = metricBySport[sport];

  const q = useQuery({
    queryKey: ["leaderboards", "inline-home", sport],
    queryFn: () =>
      leaderboardsApi.getLeaderboards({
        sportType: sport,
      }),
    staleTime: 45_000,
  });

  const rows = useMemo(() => {
    const entries = q.data?.entries || [];
    const getVal = (row: (typeof entries)[number]): number => {
      if (sport === "Cricket") return Number(row.runs ?? 0);
      if (sport === "Kabaddi") return Number(row.totalKabaddiPoints ?? 0);
      if (sport === "Football") return Number(row.goals ?? 0);
      return Number(row.attackPoints ?? 0);
    };
    return [...entries]
      .sort((a, b) => getVal(b) - getVal(a))
      .slice(0, 15)
      .map((row) => ({
        id: row.playerId,
        name: row.playerName,
        avatarUrl: row.avatarUrl,
        teamName: row.teamName,
        value: getVal(row),
      }));
  }, [q.data, sport]);

  return (
    <View style={styles.sectionOuter}>
      <TopNavHeroBanner
        section="leaderboards"
        accessibilityLabel="Leaderboards"
      />
      <View style={styles.sectionWrap}>
      <SectionHeader
        title="Leaderboard"
        subtitle={`Top ${sport} performers (${metric.unit})`}
        actionLabel="Full Board"
        actionVariant="ghost"
        onAction={() => router.push("/leaderboards")}
      />

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {(["Cricket", "Kabaddi", "Football", "Volleyball"] as const).map(
          (sp) => (
            <Chip
              key={sp}
              label={sp}
              active={sport === sp}
              onPress={() => setSport(sp)}
            />
          ),
        )}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator
          color={colors.brand}
          style={{ marginVertical: 24 }}
        />
      ) : rows.length > 0 ? (
        <View style={styles.list}>
          {rows.map((row, idx) => (
            <Pressable
              key={`${row.id || row.name}-${idx}`}
              onPress={() => {
                if (row.id) {
                  triggerLightHaptic();
                  router.push(`/verified-player/${row.id}`);
                }
              }}
              style={({ pressed }) => [
                styles.rankCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed && row.id ? 0.92 : 1,
                },
              ]}
              accessibilityLabel={`Rank ${idx + 1}, ${row.name}, ${row.value} ${
                metric.unit
              }`}
            >
              <View
                style={[
                  styles.rankBadge,
                  {
                    backgroundColor:
                      idx === 0
                        ? "#FEF3C7"
                        : idx === 1
                        ? "#E2E8F0"
                        : idx === 2
                        ? "#FFEDD5"
                        : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rankNum,
                    {
                      color:
                        idx === 0
                          ? "#B45309"
                          : idx === 1
                          ? "#334155"
                          : idx === 2
                          ? "#C2410C"
                          : colors.muted,
                    },
                  ]}
                >
                  {idx + 1}
                </Text>
              </View>
              <TeamAvatar name={row.name} logoUrl={row.avatarUrl} size={42} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.entityTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {row.name}
                </Text>
                <Text
                  style={[styles.entityMeta, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {row.teamName || sport}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={[styles.rankValue, { color: colors.brand }]}>
                  {row.value ?? 0}
                </Text>
                <Text style={[styles.rankUnit, { color: colors.muted }]}>
                  {metric.unit}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyCard
          icon={<Award size={26} color={colors.muted} />}
          title={`No rankings yet for ${sport}`}
          subtitle="Rankings will appear as matches are played and scored."
        />
      )}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * STYLES
 * ═══════════════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  sectionOuter: {
    gap: 14,
  },
  sectionWrap: {
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 22,
  },

  /* Header */
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  heading: {
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  sub: {
    fontSize: 13,
    marginTop: 2,
  },

  /* Action buttons */
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  ghostBtn: {
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 11,
  },
  ghostBtnText: {
    fontSize: 12.5,
    fontWeight: "800",
  },

  /* Search */
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 13,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },

  /* Chips */
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: 0.1,
  },

  /* List */
  list: {
    gap: 10,
  },
  entityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
  },
  entityLogo: {
    width: 48,
    height: 48,
    borderRadius: 13,
  },
  logoCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  entityTitle: {
    fontSize: 15,
    fontWeight: "800",
    flexShrink: 1,
    letterSpacing: -0.1,
  },
  entityMeta: {
    fontSize: 12.5,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaLineText: {
    fontSize: 12,
    fontWeight: "600",
  },

  /* Status badge */
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  /* Rank card */
  rankCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  rankNum: {
    fontSize: 13,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  rankValue: {
    fontSize: 18,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  rankUnit: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  /* Empty state */
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 10,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    textAlign: "center",
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 16,
  },
});

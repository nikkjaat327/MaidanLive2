import { useMemo } from "react";
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CachedImage } from "../common/CachedImage";
import {
  Calendar,
  Eye,
  MapPin,
  Play,
  Radio,
  Trophy,
} from "lucide-react-native";
import {
  LiveStreamData,
  ReelItem,
  SponsorData,
  TournamentData,
} from "../../types/models";
import { resolveApiMediaUrl } from "../../api/client";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../theme/themedPalette";
import {
  formatCompactCount,
  formatMatchTime,
  formatTournamentDateRange,
  getHeroScoreParts,
  resolveStreamThumbnailUrl,
} from "../../utils/formatters";
import { TeamAvatar } from "./TeamAvatar";
import { SportGlyph } from "./SportGlyph";
import { openLocationInMaps } from "../../utils/mapLink";
import { triggerLightHaptic } from "../../utils/haptics";

/* ═══════════════════════════════════════════════════════════════
 * SECTION HEADER
 * ═══════════════════════════════════════════════════════════════ */
export function SectionHeader({
  title,
  count,
  actionLabel,
  onAction,
}: {
  title: string;
  count?: number;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const styles = useScreenStyles();
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {title}
        </Text>
        {typeof count === "number" && count > 0 ? (
          <View style={styles.sectionCountPill}>
            <Text style={styles.sectionCount}>{count}</Text>
          </View>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            onAction();
          }}
          hitSlop={10}
          style={styles.sectionActionBtn}
        >
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * HERO MATCH CARD
 * ═══════════════════════════════════════════════════════════════ */
export function HeroMatchCard({
  stream,
  width,
  fullWidth = false,
  onPress,
}: {
  stream: LiveStreamData;
  width: number;
  fullWidth?: boolean;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const isHighlight = stream.status !== "LIVE";
  const thumb = resolveStreamThumbnailUrl(stream, isHighlight);
  const score = getHeroScoreParts(stream);
  const isLive = stream.status === "LIVE";
  const sportName = stream.gameName || stream.score?.sportType || "";
  const displayTitle =
    stream.matchTitle ||
    `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`;
  const showViewers =
    isLive &&
    typeof stream.activeViewers === "number" &&
    stream.activeViewers > 0 &&
    stream.viewerCountVisibility === "public";
  const highlightViews =
    (stream as any).replayViewsCount ?? (stream as any).totalViewsCount ?? 0;

  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.heroCard,
        { width },
        fullWidth && { borderRadius: 0, borderLeftWidth: 0, borderRightWidth: 0 },
        pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${stream.teamAName} vs ${stream.teamBName}, ${
        isLive ? "live" : stream.status
      }`}
    >
      {thumb ? (
        <CachedImage
          uri={thumb}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : null}
      <View style={styles.heroScrim} />

      {/* Top Row: badge + viewer count + sport */}
      <View style={styles.heroTopRow}>
        <View style={styles.heroTopLeft}>
          <View
            style={[
              styles.statusBadge,
              isLive ? styles.liveBadge : styles.highlightBadge,
            ]}
          >
            {isLive ? (
              <View style={styles.liveDot} />
            ) : (
              <Play size={10} color={COLORS.white} fill={COLORS.white} />
            )}
            <Text style={styles.statusBadgeText}>
              {isLive
                ? "LIVE"
                : stream.status === "UPCOMING"
                ? "UPCOMING"
                : "HIGHLIGHT"}
            </Text>
          </View>
          {showViewers || (isHighlight && highlightViews > 0) ? (
            <View style={styles.viewerBadge}>
              <Eye size={11} color={COLORS.textPrimary} />
              <Text style={styles.viewerBadgeText}>
                {formatCompactCount(
                  showViewers ? stream.activeViewers : highlightViews,
                )}
              </Text>
            </View>
          ) : null}
        </View>
        {sportName ? (
          <Text style={styles.heroSportTag} numberOfLines={1}>
            {sportName.toUpperCase()}
          </Text>
        ) : null}
      </View>

      {/* Middle Row: tournament/title + circular play button */}
      <View style={styles.heroMiddleRow}>
        <View style={styles.heroTitleCol}>
          <Text style={styles.heroTournament} numberOfLines={1}>
            {stream.tournamentName || sportName || "MaidanLive"}
          </Text>
          <Text style={styles.heroMatchTitle} numberOfLines={1}>
            {displayTitle}
          </Text>
        </View>
        <View style={styles.heroPlayCircle}>
          <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
        </View>
      </View>

      {/* Bottom Scoreboard Strip */}
      <View style={styles.heroScoreStrip}>
        <View style={styles.heroStripTeamLeft}>
          <TeamAvatar
            name={stream.teamAName || "Team A"}
            logoUrl={stream.teamALogo}
            size={28}
          />
          <View style={styles.heroStripTextLeft}>
            <Text style={styles.heroStripName} numberOfLines={1}>
              {stream.teamAName || "Team A"}
            </Text>
            <Text style={styles.heroStripScore} numberOfLines={1}>
              {score.teamAText}
              {score.teamASub ? (
                <Text style={styles.heroStripSub}> {score.teamASub}</Text>
              ) : null}
            </Text>
          </View>
        </View>

        <View style={styles.heroStripDivider} />

        <View style={styles.heroStripTeamRight}>
          <View style={styles.heroStripTextRight}>
            <Text style={styles.heroStripNameRight} numberOfLines={1}>
              {stream.teamBName || "Team B"}
            </Text>
            <Text style={styles.heroStripScoreRight} numberOfLines={1}>
              {score.teamBText}
              {score.teamBSub ? (
                <Text style={styles.heroStripSub}> {score.teamBSub}</Text>
              ) : null}
            </Text>
          </View>
          <TeamAvatar
            name={stream.teamBName || "Team B"}
            logoUrl={stream.teamBLogo}
            size={28}
          />
        </View>
      </View>
    </Pressable>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * MATCH RAIL CARD
 * ═══════════════════════════════════════════════════════════════ */
export function MatchRailCard({
  stream,
  onPress,
}: {
  stream: LiveStreamData;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const thumb = resolveStreamThumbnailUrl(stream, stream.status === "ENDED");
  const score = getHeroScoreParts(stream);
  const isLive = stream.status === "LIVE";
  const sportName = stream.gameName || stream.score?.sportType || "";

  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.matchCard,
        pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${stream.teamAName} vs ${stream.teamBName}, ${
        isLive ? "live" : stream.status
      }`}
    >
      <View style={styles.matchThumbWrap}>
        {thumb ? (
          <CachedImage
            uri={thumb}
            style={styles.matchThumb}
            contentFit="cover"
          />
        ) : (
          <View style={styles.matchThumbPlaceholder}>
            <Radio size={22} color={COLORS.textMuted} />
          </View>
        )}
        <View style={styles.matchThumbOverlay}>
          <View
            style={[
              styles.statusBadge,
              isLive ? styles.liveBadge : styles.upcomingBadge,
            ]}
          >
            {isLive ? <View style={styles.liveDot} /> : null}
            <Text style={styles.statusBadgeText}>
              {isLive
                ? "LIVE"
                : stream.status === "UPCOMING"
                ? "SOON"
                : "ENDED"}
            </Text>
          </View>
          {typeof stream.activeViewers === "number" &&
          stream.activeViewers > 0 &&
          isLive ? (
            <View style={styles.viewerBadge}>
              <Eye size={11} color={COLORS.textPrimary} />
              <Text style={styles.viewerBadgeText}>
                {formatCompactCount(stream.activeViewers)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.matchInfo}>
        <View style={styles.matchMetaRow}>
          {sportName ? <SportGlyph sport={sportName} size={14} /> : null}
          <Text style={styles.matchTournament} numberOfLines={1}>
            {stream.tournamentName || sportName || "Match"}
          </Text>
        </View>

        <View style={styles.compactTeamRow}>
          <Text style={styles.compactTeamName} numberOfLines={1}>
            {stream.teamAName}
          </Text>
          <Text style={styles.compactScore}>{score.teamAText}</Text>
        </View>
        <View style={styles.compactTeamRow}>
          <Text style={styles.compactTeamName} numberOfLines={1}>
            {stream.teamBName}
          </Text>
          <Text style={styles.compactScore}>{score.teamBText}</Text>
        </View>

        <Text style={styles.matchFooter} numberOfLines={1}>
          {isLive
            ? stream.score?.matchStatus || stream.location || "Live now"
            : stream.status === "UPCOMING"
            ? formatMatchTime(stream.matchDate)
            : stream.score?.finalSummary || stream.location || "Completed"}
        </Text>
      </View>
    </Pressable>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * MATCH LIST ROW
 * ═══════════════════════════════════════════════════════════════ */
export function MatchListRow({
  stream,
  onPress,
}: {
  stream: LiveStreamData;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const score = getHeroScoreParts(stream);
  const isLive = stream.status === "LIVE";
  const sportName = stream.gameName || stream.score?.sportType || "Match";

  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.92 }]}
      accessibilityRole="button"
      accessibilityLabel={`${stream.teamAName} vs ${stream.teamBName}, ${
        isLive ? "live" : stream.status
      }`}
    >
      <View style={styles.listRowTop}>
        <View style={styles.matchMetaRow}>
          <SportGlyph sport={sportName} size={14} />
          <Text style={styles.matchTournament} numberOfLines={1}>
            {stream.tournamentName || sportName}
          </Text>
        </View>
        <View
          style={[
            styles.listStatusPill,
            isLive && {
              backgroundColor: `${COLORS.live}22`,
              borderColor: COLORS.live,
            },
          ]}
        >
          {isLive ? (
            <View style={[styles.liveDot, { backgroundColor: COLORS.live }]} />
          ) : null}
          <Text
            style={[styles.listStatusText, isLive && { color: COLORS.live }]}
          >
            {isLive
              ? "LIVE"
              : stream.status === "UPCOMING"
              ? formatMatchTime(stream.matchDate)
              : "ENDED"}
          </Text>
        </View>
      </View>

      <View style={styles.listTeamsWrap}>
        <View style={styles.listTeamLine}>
          <View style={styles.heroTeamIdentity}>
            <TeamAvatar
              name={stream.teamAName}
              logoUrl={stream.teamALogo}
              size={26}
            />
            <Text style={styles.listTeamName} numberOfLines={1}>
              {stream.teamAName}
            </Text>
          </View>
          <View style={styles.heroScoreRight}>
            <Text style={styles.listScore}>{score.teamAText}</Text>
            {score.teamASub ? (
              <Text style={styles.listScoreSub}>{score.teamASub}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.listTeamLine}>
          <View style={styles.heroTeamIdentity}>
            <TeamAvatar
              name={stream.teamBName}
              logoUrl={stream.teamBLogo}
              size={26}
            />
            <Text style={styles.listTeamName} numberOfLines={1}>
              {stream.teamBName}
            </Text>
          </View>
          <View style={styles.heroScoreRight}>
            <Text style={styles.listScore}>{score.teamBText}</Text>
            {score.teamBSub ? (
              <Text style={styles.listScoreSub}>{score.teamBSub}</Text>
            ) : null}
          </View>
        </View>
      </View>

      {stream.score?.finalSummary || stream.location ? (
        <Text style={styles.listFooter} numberOfLines={1}>
          {stream.score?.finalSummary || stream.location}
        </Text>
      ) : null}
    </Pressable>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * REEL RAIL CARD
 * ═══════════════════════════════════════════════════════════════ */
export function ReelRailCard({
  reel,
  onPress,
}: {
  reel: ReelItem;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const thumb = resolveApiMediaUrl(reel.thumbnailUrl);

  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.reelCard,
        pressed && { opacity: 0.94, transform: [{ scale: 0.98 }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Reel by ${
        reel.author?.name || reel.sportType
      }, ${formatCompactCount(reel.viewsCount)} views`}
    >
      {thumb ? (
        <CachedImage
          uri={thumb}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.reelFallback]}>
          <Play size={26} color={COLORS.textMuted} />
        </View>
      )}
    </Pressable>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * TOURNAMENT RAIL CARD
 * ═══════════════════════════════════════════════════════════════ */
export function TournamentRailCard({
  tournament,
  onPress,
}: {
  tournament: TournamentData;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const logo = resolveApiMediaUrl(tournament.logoUrl);
  const dateRange = formatTournamentDateRange(
    tournament.startDate,
    tournament.endDate,
  );

  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tournamentCard,
        pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${tournament.name}, ${tournament.sportType}, ${tournament.status}`}
    >
      <View style={styles.tournamentTop}>
        {logo ? (
          <CachedImage
            uri={logo}
            style={styles.tournamentLogo}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.tournamentLogo, styles.tournamentLogoFallback]}>
            <Trophy size={20} color={COLORS.brand} />
          </View>
        )}
        <View style={styles.tournamentTitleWrap}>
          <Text style={styles.tournamentSport} numberOfLines={1}>
            {tournament.sportType}
          </Text>
          <Text style={styles.tournamentName} numberOfLines={2}>
            {tournament.name}
          </Text>
        </View>
      </View>

      <View style={styles.tournamentMeta}>
        <View style={styles.metaIconLine}>
          <Calendar size={12} color={COLORS.textMuted} />
          <Text style={styles.metaText} numberOfLines={1}>
            {dateRange}
          </Text>
        </View>
        {tournament.location ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              void openLocationInMaps({
                googleMapsUrl: tournament.googleMapsUrl,
                location: tournament.location,
              });
            }}
            style={styles.metaIconLine}
            hitSlop={8}
          >
            <MapPin size={12} color={COLORS.textMuted} />
            <Text
              style={[styles.metaText, { textDecorationLine: "underline" }]}
              numberOfLines={1}
            >
              {tournament.location}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.tournamentFooter}>
        <Text
          style={[
            styles.tournamentStatus,
            tournament.status === "ONGOING" && { color: COLORS.emerald },
          ]}
        >
          {tournament.status}
        </Text>
        {tournament.prizeMoney ? (
          <Text style={styles.tournamentPrize} numberOfLines={1}>
            {tournament.prizeMoney}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * SPONSOR CARD
 * ═══════════════════════════════════════════════════════════════ */
export function SponsorCard({
  sponsor,
  onClick,
}: {
  sponsor: SponsorData;
  onClick: () => void;
}) {
  const styles = useScreenStyles();
  const logo = resolveApiMediaUrl(sponsor.logoUrl);
  const handlePress = () => {
    triggerLightHaptic();
    onClick();
    const url = (sponsor.websiteUrl || "").trim();
    if (/^https?:\/\//i.test(url)) {
      void Linking.openURL(url).catch(() => {});
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.sponsorCard,
        pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${sponsor.name}, ${
        sponsor.tagline || sponsor.sponsorshipType
      }`}
    >
      {logo ? (
        <CachedImage
          uri={logo}
          style={styles.sponsorLogo}
          contentFit="contain"
        />
      ) : (
        <View style={[styles.sponsorLogo, styles.sponsorFallback]}>
          <Text style={styles.sponsorFallbackText}>
            {sponsor.name.slice(0, 2).toUpperCase()}
          </Text>
        </View>
      )}
      <Text style={styles.sponsorName} numberOfLines={1}>
        {sponsor.name}
      </Text>
      <Text style={styles.sponsorType} numberOfLines={2}>
        {sponsor.tagline || sponsor.sponsorshipType}
      </Text>
    </Pressable>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * STYLES
 * ═══════════════════════════════════════════════════════════════ */
function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    /* Section header */
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
      paddingHorizontal: 16,
      gap: 10,
    },
    sectionTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flex: 1,
      minWidth: 0,
    },
    sectionTitle: {
      color: COLORS.textPrimary,
      fontSize: 17,
      fontWeight: "800",
      letterSpacing: -0.2,
    },
    sectionCountPill: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: COLORS.surfaceMuted,
      minWidth: 24,
      alignItems: "center",
    },
    sectionCount: {
      color: COLORS.textMuted,
      fontSize: 11.5,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    sectionActionBtn: {
      paddingHorizontal: 6,
      paddingVertical: 4,
    },
    sectionAction: {
      color: COLORS.brand,
      fontSize: 13,
      fontWeight: "700",
    },

    /* Hero card */
    heroCard: {
      height: 236,
      borderRadius: 20,
      overflow: "hidden",
      backgroundColor: "#0B101B",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.12)",
      justifyContent: "space-between",
      padding: 15,
    },
    heroScrim: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: "rgba(8,12,22,0.58)",
    },
    heroTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    heroTopLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },
    heroSportTag: {
      color: "rgba(226,232,240,0.92)",
      fontSize: 10.5,
      fontWeight: "700",
      letterSpacing: 0.7,
    },
    statusBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    },
    liveBadge: {
      backgroundColor: COLORS.live,
      shadowColor: COLORS.live,
      shadowOpacity: 0.4,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    },
    highlightBadge: {
      backgroundColor: "#FF6B00",
    },
    endedBadge: {
      backgroundColor: "rgba(15,23,42,0.82)",
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
    },
    upcomingBadge: {
      backgroundColor: COLORS.surfaceMuted,
    },
    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: COLORS.white,
    },
    statusBadgeText: {
      color: COLORS.white,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 0.6,
    },
    viewerBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3.5,
      borderRadius: 6,
      backgroundColor: "rgba(7,13,26,0.78)",
    },
    viewerBadgeText: {
      color: COLORS.textPrimary,
      fontSize: 11,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    heroMiddleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      marginVertical: 4,
    },
    heroTitleCol: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    heroTournament: {
      color: "#FFFFFF",
      fontSize: 18,
      fontWeight: "900",
      letterSpacing: -0.3,
    },
    heroMatchTitle: {
      color: "#E2E8F0",
      fontSize: 12.5,
      fontWeight: "600",
    },
    heroPlayCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: "rgba(0,0,0,0.52)",
      borderWidth: 1.5,
      borderColor: "rgba(255,255,255,0.82)",
      alignItems: "center",
      justifyContent: "center",
      paddingLeft: 2,
    },
    heroScoreStrip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: "rgba(11,17,29,0.92)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.12)",
      borderRadius: 12,
      paddingHorizontal: 11,
      paddingVertical: 9,
    },
    heroStripTeamLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minWidth: 0,
    },
    heroStripTeamRight: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 8,
      minWidth: 0,
    },
    heroStripTextLeft: {
      flex: 1,
      minWidth: 0,
    },
    heroStripTextRight: {
      flex: 1,
      minWidth: 0,
      alignItems: "flex-end",
    },
    heroStripName: {
      color: "#E2E8F0",
      fontSize: 11,
      fontWeight: "700",
    },
    heroStripNameRight: {
      color: "#E2E8F0",
      fontSize: 11,
      fontWeight: "700",
      textAlign: "right",
    },
    heroStripScore: {
      color: "#FFFFFF",
      fontSize: 14.5,
      fontWeight: "900",
      fontVariant: ["tabular-nums"],
    },
    heroStripScoreRight: {
      color: "#FFFFFF",
      fontSize: 14.5,
      fontWeight: "900",
      fontVariant: ["tabular-nums"],
      textAlign: "right",
    },
    heroStripSub: {
      color: "#94A3B8",
      fontSize: 10.5,
      fontWeight: "600",
    },
    heroStripDivider: {
      width: 1,
      height: 28,
      backgroundColor: "rgba(255,255,255,0.16)",
    },

    /* Match rail card */
    matchCard: {
      width: 252,
      borderRadius: 16,
      overflow: "hidden",
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    matchThumbWrap: {
      height: 124,
      backgroundColor: COLORS.surfaceMuted,
      position: "relative",
    },
    matchThumb: {
      width: "100%",
      height: "100%",
    },
    matchThumbPlaceholder: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    matchThumbOverlay: {
      position: "absolute",
      top: 8,
      left: 8,
      right: 8,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    matchInfo: {
      padding: 13,
      gap: 7,
    },
    matchMetaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flex: 1,
      minWidth: 0,
    },
    matchTournament: {
      color: COLORS.textSecondary,
      fontSize: 11.5,
      fontWeight: "600",
      flexShrink: 1,
    },
    compactTeamRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    compactTeamName: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      fontWeight: "700",
      flex: 1,
    },
    compactScore: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    matchFooter: {
      color: COLORS.textMuted,
      fontSize: 11.5,
      marginTop: 3,
    },

    /* Match list row */
    listRow: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 16,
      padding: 15,
      gap: 11,
    },
    listRowTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    listStatusPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      backgroundColor: COLORS.surfaceMuted,
      borderWidth: 1,
      borderColor: "transparent",
    },
    listStatusText: {
      color: COLORS.textSecondary,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.3,
    },
    listTeamsWrap: {
      gap: 9,
    },
    listTeamLine: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    listTeamName: {
      color: COLORS.textPrimary,
      fontSize: 14,
      fontWeight: "600",
      flexShrink: 1,
    },
    listScore: {
      color: COLORS.textPrimary,
      fontSize: 14.5,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    listScoreSub: {
      color: COLORS.textMuted,
      fontSize: 10,
      fontVariant: ["tabular-nums"],
    },
    listFooter: {
      color: COLORS.textMuted,
      fontSize: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.border,
      paddingTop: 9,
    },

    /* Reel rail card */
    reelCard: {
      width: 152,
      height: 232,
      borderRadius: 16,
      overflow: "hidden",
      backgroundColor: COLORS.surfaceMuted,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    reelFallback: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: COLORS.surfaceElevated,
    },

    /* Tournament card */
    tournamentCard: {
      width: 250,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 16,
      padding: 15,
      gap: 11,
    },
    tournamentTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
    },
    tournamentLogo: {
      width: 46,
      height: 46,
      borderRadius: 11,
      backgroundColor: COLORS.surfaceMuted,
    },
    tournamentLogoFallback: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
    },
    tournamentTitleWrap: {
      flex: 1,
      gap: 2,
      minWidth: 0,
    },
    tournamentSport: {
      color: COLORS.brand,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.3,
      textTransform: "uppercase",
    },
    tournamentName: {
      color: COLORS.textPrimary,
      fontSize: 14.5,
      fontWeight: "700",
      lineHeight: 18,
    },
    tournamentMeta: {
      gap: 6,
    },
    metaIconLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },
    metaText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      flexShrink: 1,
    },
    tournamentFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.border,
      paddingTop: 9,
      gap: 10,
    },
    tournamentStatus: {
      color: COLORS.textSecondary,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.5,
      textTransform: "uppercase",
    },
    tournamentPrize: {
      color: COLORS.amber,
      fontSize: 12.5,
      fontWeight: "800",
      maxWidth: 130,
      fontVariant: ["tabular-nums"],
    },

    /* Sponsor card */
    sponsorCard: {
      width: 152,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 16,
      padding: 13,
      alignItems: "center",
      gap: 7,
    },
    sponsorLogo: {
      width: 60,
      height: 46,
    },
    sponsorFallback: {
      borderRadius: 12,
      backgroundColor: COLORS.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    sponsorFallbackText: {
      color: COLORS.textPrimary,
      fontSize: 17,
      fontWeight: "900",
      letterSpacing: 0.5,
    },
    sponsorName: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      fontWeight: "800",
      textAlign: "center",
    },
    sponsorType: {
      color: COLORS.textMuted,
      fontSize: 11,
      textAlign: "center",
      lineHeight: 15,
    },
  });

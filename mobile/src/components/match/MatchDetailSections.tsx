import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Activity,
  Award,
  Calendar,
  ExternalLink,
  Eye,
  Footprints,
  Gift,
  Hand,
  MapPin,
  MessageSquare,
  Play,
  Radio,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react-native";
import Svg, {
  Defs,
  LinearGradient,
  Polygon,
  Rect,
  Stop,
} from "react-native-svg";
import {
  LiveScoreData,
  LiveStreamData,
  MatchHighlightData,
  PlayerMatchStatRecord,
  PlayerSummary,
  ScoreHistoryItem,
  SponsorData,
} from "../../types/models";
import { resolveApiMediaUrl } from "../../api/client";
import { useTheme, type ThemePalette } from "../../context/ThemeContext";
import {
  formatMatchTime,
  formatTournamentDateRange,
  getHeroScoreParts,
} from "../../utils/formatters";
import { TeamAvatar } from "../home/TeamAvatar";
import { openLocationInMaps } from "../../utils/mapLink";
import { triggerLightHaptic } from "../../utils/haptics";

/* ═══════════════════════════════════════════════════════════════
 * HELPERS (unchanged exports)
 * ═══════════════════════════════════════════════════════════════ */
export function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(
      2,
      "0",
    )}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function resolveYouTubeWatchUrl(
  stream: LiveStreamData,
  preferReplay = false,
  startSeconds?: number,
): string {
  const candidates = preferReplay
    ? [
        stream.replayVideoId,
        stream.replayInput,
        stream.youtubeVideoId,
        stream.youtubeInput,
      ]
    : [
        stream.youtubeVideoId,
        stream.youtubeInput,
        stream.replayVideoId,
        stream.replayInput,
      ];

  const ytIdRegex = /^[a-zA-Z0-9_-]{11}$/;
  for (const raw of candidates) {
    const val = (raw || "").trim();
    if (!val) continue;
    let videoId = "";
    if (ytIdRegex.test(val)) {
      videoId = val;
    } else {
      try {
        const parsed = new URL(
          /^https?:\/\//i.test(val) ? val : `https://${val}`,
        );
        if (parsed.hostname.includes("youtu.be")) {
          const seg = parsed.pathname.split("/").filter(Boolean)[0] || "";
          if (ytIdRegex.test(seg)) videoId = seg;
        } else if (parsed.hostname.includes("youtube.com")) {
          const v = parsed.searchParams.get("v") || "";
          const segs = parsed.pathname.split("/").filter(Boolean);
          if (ytIdRegex.test(v)) videoId = v;
          else if (segs[1] && ytIdRegex.test(segs[1])) videoId = segs[1];
        }
      } catch {
        continue;
      }
    }
    if (videoId) {
      const t =
        startSeconds && startSeconds > 0
          ? `&t=${Math.floor(startSeconds)}s`
          : "";
      return `https://www.youtube.com/watch?v=${videoId}${t}`;
    }
  }
  return "";
}

/* ═══════════════════════════════════════════════════════════════
 * SCOREBOARD CARD
 * ═══════════════════════════════════════════════════════════════ */
export function LiveScoreboardCard({
  stream,
  score,
  connected,
  hideScore = false,
  onRevealScore,
}: {
  stream: LiveStreamData;
  score: LiveScoreData | null;
  connected: boolean;
  hideScore?: boolean;
  onRevealScore?: () => void;
}) {
  const { colors, isDark } = useTheme();
  const styles = useScreenStyles();
  const mergedStream = score ? { ...stream, score } : stream;
  const parts = getHeroScoreParts(mergedStream);
  const isLive = stream.status === "LIVE";
  const isEnded = stream.status === "ENDED";
  const sportName = (score?.sportType || stream.gameName || "").toLowerCase();
  const isCompactDuel =
    sportName === "kabaddi" ||
    sportName === "football" ||
    sportName === "volleyball" ||
    parts.teamAText.length <= 4;

  const badgeText = isLive
    ? connected
      ? "LIVE"
      : "SYNCING"
    : isEnded
    ? "ENDED"
    : "UPCOMING";

  const statusLine = isEnded
    ? score?.finalSummary || "Final Score"
    : isLive
    ? score?.matchStatus || "Live Score"
    : "Upcoming Match";

  const mainScoreLabel = hideScore
    ? "• - •"
    : isCompactDuel
    ? `${parts.teamAText}  -  ${parts.teamBText}`
    : `${parts.teamAText} - ${parts.teamBText}`;

  return (
    <View style={styles.scoreboardCard}>
      {/* Theme-aware gradient backdrop + brand wedges */}
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 360 132"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="sbBg" x1="0" y1="0" x2="0" y2="1">
            <Stop
              offset="0%"
              stopColor={colors.surfaceElevated}
              stopOpacity="1"
            />
            <Stop offset="100%" stopColor={colors.surface} stopOpacity="1" />
          </LinearGradient>
          <LinearGradient id="sbLeftWedge" x1="0" y1="1" x2="1" y2="0">
            <Stop
              offset="0%"
              stopColor={colors.brand}
              stopOpacity={isDark ? "0.9" : "0.45"}
            />
            <Stop
              offset="65%"
              stopColor={colors.brandDark}
              stopOpacity={isDark ? "0.5" : "0.22"}
            />
            <Stop offset="100%" stopColor={colors.brand} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="sbRightWedge" x1="1" y1="1" x2="0" y2="0">
            <Stop
              offset="0%"
              stopColor={colors.brand}
              stopOpacity={isDark ? "0.9" : "0.45"}
            />
            <Stop
              offset="65%"
              stopColor={colors.brandDark}
              stopOpacity={isDark ? "0.5" : "0.22"}
            />
            <Stop offset="100%" stopColor={colors.brand} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="132" fill="url(#sbBg)" />
        <Polygon points="0,34 0,132 62,132" fill="url(#sbLeftWedge)" />
        <Polygon points="360,34 360,132 298,132" fill="url(#sbRightWedge)" />
      </Svg>

      {/* Status badge */}
      <View style={styles.sbTopBadgeWrap}>
        <View
          style={[
            styles.sbStatusPill,
            isLive
              ? { backgroundColor: colors.live }
              : isEnded
              ? { backgroundColor: colors.brand }
              : { backgroundColor: colors.muted },
            isLive && {
              shadowColor: colors.live,
              shadowOpacity: 0.5,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
              elevation: 4,
            },
          ]}
        >
          {isLive ? <View style={styles.sbLiveDot} /> : null}
          <Text style={styles.sbStatusPillText}>{badgeText}</Text>
        </View>
      </View>

      {/* 3-column scoreboard */}
      <View style={styles.sbCenterRow}>
        <View style={styles.sbTeamCol}>
          <View style={styles.sbCrestWrap}>
            <TeamAvatar
              name={stream.teamAName}
              logoUrl={stream.teamALogo}
              size={46}
            />
          </View>
          <Text style={styles.sbTeamName} numberOfLines={1}>
            {stream.teamAName.toUpperCase()}
          </Text>
          {!hideScore && parts.teamASub ? (
            <Text style={styles.sbTeamSub} numberOfLines={1}>
              {parts.teamASub}
            </Text>
          ) : null}
        </View>

        <View style={styles.sbScoreCol}>
          <Text
            style={[
              styles.sbHeroScore,
              !isCompactDuel && { fontSize: 22 },
              hideScore && { color: colors.muted },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {mainScoreLabel}
          </Text>
          {hideScore && onRevealScore ? (
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                onRevealScore();
              }}
              style={({ pressed }) => [
                styles.revealBtn,
                pressed && { opacity: 0.75 },
              ]}
              hitSlop={8}
            >
              <Eye size={11} color={colors.brand} />
              <Text style={styles.revealText}>Show Score</Text>
            </Pressable>
          ) : (
            <Text style={styles.sbFinalLabel} numberOfLines={1}>
              {statusLine}
            </Text>
          )}
        </View>

        <View style={styles.sbTeamCol}>
          <View style={styles.sbCrestWrap}>
            <TeamAvatar
              name={stream.teamBName}
              logoUrl={stream.teamBLogo}
              size={46}
            />
          </View>
          <Text style={styles.sbTeamName} numberOfLines={1}>
            {stream.teamBName.toUpperCase()}
          </Text>
          {!hideScore && parts.teamBSub ? (
            <Text style={styles.sbTeamSub} numberOfLines={1}>
              {parts.teamBSub}
            </Text>
          ) : null}
        </View>
      </View>

      {!hideScore && score?.winnerTeamName ? (
        <View style={styles.winnerRowCenter}>
          <Trophy size={12} color={colors.amber} />
          <Text style={styles.winnerText} numberOfLines={1}>
            {score.winnerTeamName}
            {score.winningMargin ? ` · ${score.winningMargin}` : ""}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * TIMELINE SECTION
 * ═══════════════════════════════════════════════════════════════ */
function getEventVisual(
  item: ScoreHistoryItem,
  colors: ThemePalette,
): {
  title: string;
  bg: string;
  color: string;
  icon: "hand" | "foot" | "gift" | "alert" | "comment" | "trophy" | "activity";
} {
  const raw = `${item.eventType || ""} ${item.eventCategory || ""} ${
    item.action || ""
  }`.toLowerCase();

  if (item.entryType === "RESULT") {
    return {
      title: "Match Result",
      bg: colors.emeraldSoft,
      color: colors.emerald,
      icon: "trophy",
    };
  }
  if (item.entryType === "COMMENTARY") {
    return {
      title: "Commentary",
      bg: colors.skySoft,
      color: colors.sky,
      icon: "comment",
    };
  }
  if (
    raw.includes("bonus") ||
    raw.includes("six") ||
    raw.includes("super") ||
    raw.includes("four")
  ) {
    return {
      title: formatEventHeading(
        item.eventType || item.eventCategory || "Bonus Point",
      ),
      bg: colors.accentPinkSoft,
      color: colors.accentPink,
      icon: "gift",
    };
  }
  if (raw.includes("empty") || raw.includes("dot")) {
    return {
      title: formatEventHeading(
        item.eventType || item.eventCategory || "Empty Raid",
      ),
      bg: colors.violetSoft,
      color: colors.violet,
      icon: "foot",
    };
  }
  if (
    raw.includes("tackle") ||
    raw.includes("wicket") ||
    raw.includes("out") ||
    raw.includes("card")
  ) {
    return {
      title: formatEventHeading(
        item.eventType || item.eventCategory || "Key Event",
      ),
      bg: colors.liveSoft,
      color: colors.live,
      icon: "alert",
    };
  }
  if (
    raw.includes("touch") ||
    raw.includes("raid") ||
    raw.includes("goal") ||
    raw.includes("point")
  ) {
    return {
      title: formatEventHeading(
        item.eventType || item.eventCategory || "Touch Point",
      ),
      bg: colors.brandSoft,
      color: colors.brand,
      icon: "hand",
    };
  }
  return {
    title: formatEventHeading(item.eventType || item.eventCategory || "Update"),
    bg: colors.brandSoft,
    color: colors.brand,
    icon: "activity",
  };
}

function formatEventHeading(raw: string): string {
  const clean = (raw || "").replace(/[_-]+/g, " ").trim();
  if (!clean) return "Match Update";
  return clean
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

export function TimelineSection({
  history,
  stream,
}: {
  history: ScoreHistoryItem[];
  stream: LiveStreamData;
}) {
  const { colors } = useTheme();
  const styles = useScreenStyles();
  const visible = history.filter((item) => !item.reverted);
  if (visible.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <View
          style={[
            styles.emptyIconWrap,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <MessageSquare size={22} color={colors.muted} />
        </View>
        <Text style={styles.emptyTitle}>No events recorded yet</Text>
        <Text style={styles.emptyDesc}>
          Live score updates and commentary will appear here automatically.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.timelineGroupCard}>
      {visible.map((item, idx) => {
        const vis = getEventVisual(item, colors);
        const teamLabel =
          item.teamSide === "A"
            ? stream.teamAName
            : item.teamSide === "B"
            ? stream.teamBName
            : "";
        const timeStr = new Date(item.createdAt).toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        });
        const metaLine = [teamLabel, item.playerName]
          .filter(Boolean)
          .join(" · ");
        const scoreAfter =
          typeof item.details?.teamAScore === "number" &&
          typeof item.details?.teamBScore === "number"
            ? `${item.details.teamAScore} - ${item.details.teamBScore}`
            : "";
        const detailText = [metaLine, scoreAfter].filter(Boolean).join(" · ");

        const iconEl =
          vis.icon === "hand" ? (
            <Hand size={18} color={vis.color} strokeWidth={2.2} />
          ) : vis.icon === "foot" ? (
            <Footprints size={18} color={vis.color} strokeWidth={2.2} />
          ) : vis.icon === "gift" ? (
            <Gift size={18} color={vis.color} strokeWidth={2.2} />
          ) : vis.icon === "alert" ? (
            <ShieldAlert size={18} color={vis.color} strokeWidth={2.2} />
          ) : vis.icon === "comment" ? (
            <MessageSquare size={18} color={vis.color} strokeWidth={2.2} />
          ) : vis.icon === "trophy" ? (
            <Trophy size={18} color={vis.color} strokeWidth={2.2} />
          ) : (
            <Activity size={18} color={vis.color} strokeWidth={2.2} />
          );

        const isLast = idx === visible.length - 1;

        return (
          <View key={item._id} style={styles.eventRow}>
            {/* Icon column with timeline rail */}
            <View style={styles.eventIconCol}>
              <View style={[styles.eventIconTile, { backgroundColor: vis.bg }]}>
                {iconEl}
              </View>
              {!isLast ? (
                <View
                  style={[
                    styles.timelineRail,
                    { backgroundColor: colors.borderSoft || colors.border },
                  ]}
                />
              ) : null}
            </View>

            {/* Text column */}
            <View
              style={[
                styles.eventTextCol,
                !isLast && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.borderSoft || colors.border,
                },
              ]}
            >
              <View style={styles.eventTopLine}>
                <Text style={styles.eventHeading} numberOfLines={1}>
                  {vis.title}
                </Text>
                <Text style={styles.eventTime} numberOfLines={1}>
                  {timeStr}
                </Text>
              </View>
              <Text style={styles.eventAction} numberOfLines={2}>
                {item.action}
              </Text>
              {detailText ? (
                <Text style={styles.eventMeta} numberOfLines={1}>
                  {detailText}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * STATS SECTION
 * ═══════════════════════════════════════════════════════════════ */
export function StatsSection({ stats }: { stats: PlayerMatchStatRecord[] }) {
  const { colors } = useTheme();
  const styles = useScreenStyles();
  if (stats.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <View
          style={[
            styles.emptyIconWrap,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <Award size={22} color={colors.muted} />
        </View>
        <Text style={styles.emptyTitle}>No player stats yet</Text>
        <Text style={styles.emptyDesc}>
          Individual player statistics will appear once recorded by the scorer.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.listGap}>
      {stats.map((row, idx) => {
        const playerName =
          typeof row.playerId === "object" && row.playerId?.name
            ? row.playerId.name
            : "Player";
        const teamName =
          typeof row.teamId === "object" && row.teamId?.name
            ? row.teamId.name
            : "";
        const sport = row.sportType;
        const metrics: Array<{ label: string; val: string }> =
          sport === "Cricket"
            ? [
                { label: "R", val: String(row.runs ?? 0) },
                { label: "B", val: String(row.ballsFaced ?? 0) },
                { label: "4s/6s", val: `${row.fours ?? 0}/${row.sixes ?? 0}` },
                { label: "W", val: String(row.wickets ?? 0) },
              ]
            : sport === "Kabaddi"
            ? [
                { label: "Raid", val: String(row.raidPoints ?? 0) },
                { label: "Tkl", val: String(row.tacklePoints ?? 0) },
                { label: "Bon", val: String(row.bonusPoints ?? 0) },
              ]
            : sport === "Volleyball"
            ? [
                { label: "Atk", val: String(row.attackPoints ?? 0) },
                { label: "Blk", val: String(row.blockPoints ?? 0) },
                { label: "Ace", val: String(row.serveAces ?? 0) },
              ]
            : [
                { label: "G", val: String(row.goals ?? 0) },
                { label: "A", val: String(row.assists ?? 0) },
                { label: "S", val: String(row.saves ?? 0) },
              ];

        return (
          <View
            key={row._id || row.id || `stat-${idx}`}
            style={styles.statRowCard}
          >
            <View style={styles.statPlayerWrap}>
              <View style={styles.statNameLine}>
                <Text style={styles.statPlayerName} numberOfLines={1}>
                  {playerName}
                </Text>
                {row.isMvp ? (
                  <View style={styles.mvpBadge}>
                    <Trophy size={9} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.mvpText}>MVP</Text>
                  </View>
                ) : null}
              </View>
              {teamName ? (
                <Text style={styles.statTeam} numberOfLines={1}>
                  {teamName}
                </Text>
              ) : null}
            </View>
            <View style={styles.statMetrics}>
              {metrics.map((m) => (
                <View key={m.label} style={styles.statMetricCell}>
                  <Text style={styles.statMetricVal} numberOfLines={1}>
                    {m.val}
                  </Text>
                  <Text style={styles.statMetricLabel} numberOfLines={1}>
                    {m.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * SQUADS SECTION
 * ═══════════════════════════════════════════════════════════════ */
export function SquadsSection({
  stream,
  teamA,
  teamB,
}: {
  stream: LiveStreamData;
  teamA: PlayerSummary[];
  teamB: PlayerSummary[];
}) {
  const { colors } = useTheme();
  const styles = useScreenStyles();
  if (teamA.length === 0 && teamB.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <View
          style={[
            styles.emptyIconWrap,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <Users size={22} color={colors.muted} />
        </View>
        <Text style={styles.emptyTitle}>Squads not published</Text>
        <Text style={styles.emptyDesc}>
          Team lineups will show up here once added by the match organizer.
        </Text>
      </View>
    );
  }

  const renderGroup = (
    title: string,
    players: PlayerSummary[],
    logoUrl?: string | null,
  ) => (
    <View style={styles.squadCard}>
      <View style={styles.squadHeaderRow}>
        <TeamAvatar name={title} logoUrl={logoUrl} size={32} />
        <Text style={styles.squadHeading} numberOfLines={1}>
          {title}
        </Text>
        <View
          style={[
            styles.squadCountBadge,
            { backgroundColor: colors.brandSoft },
          ]}
        >
          <Text style={styles.squadCountText}>{players.length}</Text>
        </View>
      </View>
      {players.length === 0 ? (
        <Text style={styles.squadEmpty}>No players listed yet.</Text>
      ) : (
        players.map((p, idx) => (
          <View
            key={p.id || p._id || `${title}-${idx}`}
            style={[
              styles.playerRow,
              idx < players.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.playerJersey,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Text style={styles.playerJerseyText} numberOfLines={1}>
                {p.jerseyNumber != null && p.jerseyNumber !== ""
                  ? String(p.jerseyNumber)
                  : "—"}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.playerName} numberOfLines={1}>
                {p.name}
              </Text>
              {p.position ? (
                <Text style={styles.playerPos} numberOfLines={1}>
                  {p.position}
                </Text>
              ) : null}
            </View>
          </View>
        ))
      )}
    </View>
  );

  return (
    <View style={styles.listGap}>
      {renderGroup(stream.teamAName, teamA, stream.teamALogo)}
      {renderGroup(stream.teamBName, teamB, stream.teamBLogo)}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * HIGHLIGHTS SECTION
 * ═══════════════════════════════════════════════════════════════ */
export type HighlightFilterKey = "all" | "wickets_goals" | "boundaries" | "turning";

function classifyHighlightMoment(hl: MatchHighlightData): Exclude<HighlightFilterKey, "all"> {
  const txt = `${hl.eventType || ""} ${hl.description || ""}`.toLowerCase();
  if (/(wicket|out|bowled|caught|lbw|stump|run\s*out|goal|penalty\s*goal|raid\s*out|super\s*tackle)/.test(txt)) {
    return "wickets_goals";
  }
  if (/(six|four|boundary|\b4\b|\b6\b|three[\s-]*point|dunk|smash|ace)/.test(txt)) {
    return "boundaries";
  }
  return "turning";
}

export function HighlightsSection({
  highlights,
  stream,
  onJumpHighlight,
}: {
  highlights: MatchHighlightData[];
  stream: LiveStreamData;
  onJumpHighlight?: (seconds: number) => void;
}) {
  const { colors } = useTheme();
  const styles = useScreenStyles();
  const [filterKey, setFilterKey] = useState<HighlightFilterKey>("all");

  const filteredHighlights = useMemo(() => {
    if (filterKey === "all") return highlights;
    return highlights.filter((hl) => classifyHighlightMoment(hl) === filterKey);
  }, [filterKey, highlights]);

  const counts = useMemo(() => {
    const out = { all: highlights.length, wickets_goals: 0, boundaries: 0, turning: 0 };
    for (const hl of highlights) {
      out[classifyHighlightMoment(hl)] += 1;
    }
    return out;
  }, [highlights]);

  if (highlights.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <View
          style={[
            styles.emptyIconWrap,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <Sparkles size={22} color={colors.muted} />
        </View>
        <Text style={styles.emptyTitle}>No highlights yet</Text>
        <Text style={styles.emptyDesc}>
          Key moments tagged during the broadcast will appear here.
        </Text>
      </View>
    );
  }

  const chipItems: { key: HighlightFilterKey; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "wickets_goals", label: "Wickets / Goals", count: counts.wickets_goals },
    { key: "boundaries", label: "Boundaries", count: counts.boundaries },
    { key: "turning", label: "Turning Points", count: counts.turning },
  ];

  return (
    <View style={styles.listGap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
      >
        {chipItems.map((chip) => {
          const active = filterKey === chip.key;
          return (
            <Pressable
              key={chip.key}
              onPress={() => {
                triggerLightHaptic();
                setFilterKey(chip.key);
              }}
              style={{
                minHeight: 36,
                paddingHorizontal: 13,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: active ? colors.brand : colors.border,
                backgroundColor: active ? colors.brand : colors.surface,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: active ? "#FFFFFF" : colors.text,
                }}
              >
                {chip.label}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  fontVariant: ["tabular-nums"],
                  color: active ? "rgba(255,255,255,0.85)" : colors.muted,
                }}
              >
                {chip.count}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {filteredHighlights.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No moments in this filter</Text>
          <Text style={styles.emptyDesc}>
            Tap &ldquo;All&rdquo; to view every tagged highlight timestamp.
          </Text>
        </View>
      ) : (
        filteredHighlights.map((hl, idx) => {
        const jumpUrl = resolveYouTubeWatchUrl(
          stream,
          true,
          hl.videoTimestampSeconds,
        );
        const seconds =
          typeof hl.videoTimestampSeconds === "number" &&
          Number.isFinite(hl.videoTimestampSeconds)
            ? Math.max(0, Math.floor(hl.videoTimestampSeconds))
            : null;
        const canJumpInApp = Boolean(onJumpHighlight && seconds !== null);
        return (
          <Pressable
            key={hl.id || hl._id || `hl-${idx}`}
            onPress={() => {
              triggerLightHaptic();
              if (canJumpInApp && seconds !== null) {
                onJumpHighlight?.(seconds);
                return;
              }
              if (/^https?:\/\//i.test(jumpUrl)) {
                void Linking.openURL(jumpUrl).catch(() => {});
              }
            }}
            disabled={!canJumpInApp && !jumpUrl}
            style={({ pressed }) => [
              styles.highlightCard,
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={styles.hlTimeBadge}>
              <Play size={11} color={colors.brand} fill={colors.brand} />
              <Text style={styles.hlTimeText} numberOfLines={1}>
                {formatTimestamp(hl.videoTimestampSeconds)}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={styles.hlType} numberOfLines={1}>
                {hl.eventType}
              </Text>
              <Text style={styles.hlDesc} numberOfLines={2}>
                {hl.description || "Key match moment"}
              </Text>
              {hl.playerName ? (
                <Text style={styles.eventMeta} numberOfLines={1}>
                  {hl.playerName}
                </Text>
              ) : null}
            </View>
            {canJumpInApp ? (
              <View
                style={[
                  styles.hlActionIcon,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <Play
                  size={14}
                  color={colors.brand}
                  fill={colors.brand}
                  strokeWidth={2.4}
                />
              </View>
            ) : jumpUrl ? (
              <ExternalLink size={15} color={colors.muted} />
            ) : null}
          </Pressable>
        );
      })
      )}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * MATCH INFO SECTION
 * ═══════════════════════════════════════════════════════════════ */
export function MatchInfoSection({
  stream,
  sponsors,
}: {
  stream: LiveStreamData;
  sponsors: SponsorData[];
}) {
  const { colors } = useTheme();
  const styles = useScreenStyles();
  const venueObj =
    typeof stream.venueId === "object" && stream.venueId
      ? stream.venueId
      : null;
  const venueText =
    stream.location ||
    (venueObj ? [venueObj.name, venueObj.city].filter(Boolean).join(", ") : "");

  return (
    <View style={styles.listGap}>
      <View style={styles.infoCard}>
        <Text style={styles.infoHeading}>Match Details</Text>
        <View style={styles.infoRow}>
          <Radio size={14} color={colors.muted} />
          <Text style={styles.infoText} numberOfLines={1}>
            {stream.gameName || "Sports Match"}
          </Text>
        </View>
        {stream.tournamentName ? (
          <View style={styles.infoRow}>
            <Trophy size={14} color={colors.muted} />
            <Text style={styles.infoText} numberOfLines={2}>
              {stream.tournamentName}
              {stream.roundName ? ` · ${stream.roundName}` : ""}
            </Text>
          </View>
        ) : null}
        <View style={styles.infoRow}>
          <Calendar size={14} color={colors.muted} />
          <Text style={styles.infoText} numberOfLines={1}>
            {stream.matchDate
              ? formatMatchTime(stream.matchDate)
              : formatTournamentDateRange(
                  stream.startedAt,
                  stream.endedAt,
                  "Schedule TBA",
                )}
          </Text>
        </View>
        {venueText ? (
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              void openLocationInMaps({
                name: venueObj?.name,
                location: stream.location,
                city: venueObj?.city,
              });
            }}
            style={({ pressed }) => [
              styles.infoRow,
              pressed && { opacity: 0.75 },
            ]}
            hitSlop={6}
          >
            <MapPin size={14} color={colors.brand} />
            <Text
              style={[
                styles.infoText,
                { flex: 1, textDecorationLine: "underline" },
              ]}
              numberOfLines={1}
            >
              {venueText}
            </Text>
            <ExternalLink size={12} color={colors.muted} />
          </Pressable>
        ) : null}
        {stream.matchDescription ? (
          <Text style={styles.infoDesc}>{stream.matchDescription}</Text>
        ) : null}
      </View>

      {sponsors.length > 0 ? (
        <View style={styles.infoCard}>
          <Text style={styles.infoHeading}>Match Partners</Text>
          {sponsors.map((sp, idx) => {
            const url = resolveApiMediaUrl(sp.websiteUrl);
            return (
              <Pressable
                key={sp.id}
                onPress={() => {
                  if (/^https?:\/\//i.test(url)) {
                    triggerLightHaptic();
                    void Linking.openURL(url).catch(() => {});
                  }
                }}
                style={({ pressed }) => [
                  styles.sponsorRow,
                  idx < sponsors.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {sp.name}
                  </Text>
                  <Text style={styles.playerPos} numberOfLines={1}>
                    {sp.tagline || sp.sponsorshipType}
                  </Text>
                </View>
                {/^https?:\/\//i.test(url) ? (
                  <ExternalLink size={14} color={colors.muted} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * STYLES
 * ═══════════════════════════════════════════════════════════════ */
function useScreenStyles() {
  const { colors } = useTheme();
  return useMemo(() => createStyles(colors), [colors]);
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    /* Scoreboard */
    scoreboardCard: {
      marginHorizontal: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: 18,
      paddingHorizontal: 14,
      paddingTop: 14,
      paddingBottom: 16,
      overflow: "hidden",
      position: "relative",
      gap: 10,
    },
    sbTopBadgeWrap: {
      alignItems: "center",
    },
    sbStatusPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 13,
      paddingVertical: 4,
      borderRadius: 7,
    },
    sbLiveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.white,
    },
    sbStatusPillText: {
      color: colors.white,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 0.8,
    },
    sbCenterRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      paddingHorizontal: 4,
    },
    sbTeamCol: {
      flex: 1,
      alignItems: "center",
      gap: 7,
      minWidth: 0,
    },
    sbCrestWrap: {
      padding: 3,
      borderRadius: 26,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sbTeamName: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "900",
      letterSpacing: 0.4,
      textAlign: "center",
    },
    sbTeamSub: {
      color: colors.muted,
      fontSize: 10.5,
      fontWeight: "600",
    },
    sbScoreCol: {
      flex: 1.15,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
    },
    sbHeroScore: {
      color: colors.text,
      fontSize: 36,
      fontWeight: "900",
      fontVariant: ["tabular-nums"],
      letterSpacing: -0.6,
    },
    sbFinalLabel: {
      color: colors.textBody,
      fontSize: 11.5,
      fontWeight: "600",
      textAlign: "center",
    },
    revealBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: 9,
      backgroundColor: colors.brandSoft,
    },
    revealText: {
      color: colors.brand,
      fontSize: 10.5,
      fontWeight: "800",
    },
    winnerRowCenter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    winnerText: {
      color: colors.amber,
      fontSize: 11.5,
      fontWeight: "700",
    },

    /* Common */
    listGap: {
      paddingHorizontal: 14,
      gap: 10,
    },
    emptyCard: {
      marginHorizontal: 14,
      padding: 28,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      gap: 8,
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
      color: colors.text,
      fontSize: 14.5,
      fontWeight: "800",
    },
    emptyDesc: {
      color: colors.textBody,
      fontSize: 12.5,
      textAlign: "center",
      lineHeight: 18,
      paddingHorizontal: 8,
    },

    /* Timeline */
    timelineGroupCard: {
      marginHorizontal: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      overflow: "hidden",
    },
    eventRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingHorizontal: 13,
      paddingTop: 13,
      paddingBottom: 13,
    },
    eventIconCol: {
      alignItems: "center",
      alignSelf: "stretch",
    },
    eventIconTile: {
      width: 38,
      height: 38,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    timelineRail: {
      flex: 1,
      width: 2,
      marginTop: 6,
      marginBottom: -14,
    },
    eventTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 3,
      paddingBottom: 4,
    },
    eventTopLine: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    eventHeading: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: "800",
      flexShrink: 1,
    },
    eventTime: {
      color: colors.muted,
      fontSize: 10.5,
      fontWeight: "600",
      fontVariant: ["tabular-nums"],
    },
    eventAction: {
      color: colors.textBody,
      fontSize: 12.5,
      fontWeight: "500",
      lineHeight: 17,
    },
    eventMeta: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: "600",
    },

    /* Stats */
    statRowCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 13,
    },
    statPlayerWrap: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    statNameLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    statPlayerName: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: "700",
      flexShrink: 1,
    },
    mvpBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      backgroundColor: colors.brand,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
    },
    mvpText: {
      color: colors.white,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 0.3,
    },
    statTeam: {
      color: colors.muted,
      fontSize: 11.5,
    },
    statMetrics: {
      flexDirection: "row",
      gap: 12,
    },
    statMetricCell: {
      alignItems: "center",
      minWidth: 30,
    },
    statMetricVal: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    statMetricLabel: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "600",
    },

    /* Squads */
    squadCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 14,
      gap: 6,
    },
    squadHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingBottom: 8,
      marginBottom: 4,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    squadHeading: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
      letterSpacing: 0.1,
    },
    squadCountBadge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
    },
    squadCountText: {
      color: colors.brand,
      fontSize: 11,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    squadEmpty: {
      color: colors.muted,
      fontSize: 12,
      fontStyle: "italic",
      paddingVertical: 6,
    },
    playerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      paddingVertical: 9,
    },
    playerJersey: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    playerJerseyText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    playerName: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: "700",
    },
    playerPos: {
      color: colors.muted,
      fontSize: 11.5,
      marginTop: 1,
    },

    /* Highlights */
    highlightCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 12,
    },
    hlTimeBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.brandSoft,
      borderRadius: 9,
      paddingHorizontal: 9,
      paddingVertical: 7,
    },
    hlTimeText: {
      color: colors.brand,
      fontSize: 11,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    hlType: {
      color: colors.text,
      fontSize: 12.5,
      fontWeight: "800",
    },
    hlDesc: {
      color: colors.textBody,
      fontSize: 12,
      lineHeight: 17,
    },
    hlActionIcon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },

    /* Info */
    infoCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 14,
      gap: 11,
    },
    infoHeading: {
      color: colors.text,
      fontSize: 14.5,
      fontWeight: "800",
      letterSpacing: 0.1,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
    },
    infoText: {
      color: colors.textBody,
      fontSize: 13,
      flexShrink: 1,
      lineHeight: 18,
    },
    infoDesc: {
      color: colors.textBody,
      fontSize: 13,
      lineHeight: 19,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      paddingTop: 11,
    },
    sponsorRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 10,
    },
  });

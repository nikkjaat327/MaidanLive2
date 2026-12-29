import { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Award,
  Calendar,
  ExternalLink,
  MapPin,
  MessageSquare,
  Play,
  Radio,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react-native';
import {
  LiveScoreData,
  LiveStreamData,
  MatchHighlightData,
  PlayerMatchStatRecord,
  PlayerSummary,
  ScoreHistoryItem,
  SponsorData,
} from '../../types/models';
import { resolveApiMediaUrl } from '../../api/client';
import { COLORS } from '../../theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../theme/themedPalette';
import {
  formatMatchTime,
  formatTournamentDateRange,
  getHeroScoreParts,
} from '../../utils/formatters';
import { TeamAvatar } from '../home/TeamAvatar';
import { SportGlyph } from '../home/SportGlyph';

export function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function resolveYouTubeWatchUrl(
  stream: LiveStreamData,
  preferReplay = false,
  startSeconds?: number
): string {
  const candidates = preferReplay
    ? [stream.replayVideoId, stream.replayInput, stream.youtubeVideoId, stream.youtubeInput]
    : [stream.youtubeVideoId, stream.youtubeInput, stream.replayVideoId, stream.replayInput];

  const ytIdRegex = /^[a-zA-Z0-9_-]{11}$/;
  for (const raw of candidates) {
    const val = (raw || '').trim();
    if (!val) continue;
    let videoId = '';
    if (ytIdRegex.test(val)) {
      videoId = val;
    } else {
      try {
        const parsed = new URL(/^https?:\/\//i.test(val) ? val : `https://${val}`);
        if (parsed.hostname.includes('youtu.be')) {
          const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
          if (ytIdRegex.test(seg)) videoId = seg;
        } else if (parsed.hostname.includes('youtube.com')) {
          const v = parsed.searchParams.get('v') || '';
          const segs = parsed.pathname.split('/').filter(Boolean);
          if (ytIdRegex.test(v)) videoId = v;
          else if (segs[1] && ytIdRegex.test(segs[1])) videoId = segs[1];
        }
      } catch {
        continue;
      }
    }
    if (videoId) {
      const t = startSeconds && startSeconds > 0 ? `&t=${Math.floor(startSeconds)}s` : '';
      return `https://www.youtube.com/watch?v=${videoId}${t}`;
    }
  }
  return '';
}

export function LiveScoreboardCard({
  stream,
  score,
  connected,
}: {
  stream: LiveStreamData;
  score: LiveScoreData | null;
  connected: boolean;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const mergedStream = score ? { ...stream, score } : stream;
  const parts = getHeroScoreParts(mergedStream);
  const isLive = stream.status === 'LIVE';
  const sportName = score?.sportType || stream.gameName || 'Match';
  const statusLine =
    score?.finalSummary ||
    score?.resultDescription ||
    score?.matchStatus ||
    (isLive ? 'Match in progress' : stream.status === 'UPCOMING' ? 'Upcoming fixture' : 'Completed');

  return (
    <View style={styles.scoreboardCard}>
      <View style={styles.sbHeader}>
        <View style={styles.sbSportRow}>
          <SportGlyph sport={sportName} size={16} />
          <Text style={styles.sbTournament} numberOfLines={1}>
            {stream.tournamentName || sportName}
          </Text>
        </View>
        <View style={styles.syncRow}>
          <View
            style={[
              styles.syncDot,
              { backgroundColor: connected ? COLORS.emerald : COLORS.amber },
            ]}
          />
          <Text style={styles.syncLabel}>
            {isLive ? (connected ? 'LIVE SYNC' : 'RECONNECTING') : stream.status}
          </Text>
        </View>
      </View>

      <View style={styles.sbTeamsGrid}>
        <View style={styles.sbTeamRow}>
          <View style={styles.sbTeamLeft}>
            <TeamAvatar name={stream.teamAName} logoUrl={stream.teamALogo} size={34} />
            <Text style={styles.sbTeamName} numberOfLines={1}>
              {stream.teamAName}
            </Text>
          </View>
          <View style={styles.sbScoreRight}>
            <Text style={styles.sbScoreValue}>{parts.teamAText}</Text>
            {parts.teamASub ? <Text style={styles.sbScoreSub}>{parts.teamASub}</Text> : null}
          </View>
        </View>

        <View style={styles.sbTeamRow}>
          <View style={styles.sbTeamLeft}>
            <TeamAvatar name={stream.teamBName} logoUrl={stream.teamBLogo} size={34} />
            <Text style={styles.sbTeamName} numberOfLines={1}>
              {stream.teamBName}
            </Text>
          </View>
          <View style={styles.sbScoreRight}>
            <Text style={styles.sbScoreValue}>{parts.teamBText}</Text>
            {parts.teamBSub ? <Text style={styles.sbScoreSub}>{parts.teamBSub}</Text> : null}
          </View>
        </View>
      </View>

      <View style={styles.sbFooter}>
        <Text style={styles.sbStatusText}>{statusLine}</Text>
        {score?.winnerTeamName ? (
          <View style={styles.winnerRow}>
            <Trophy size={13} color={COLORS.amber} />
            <Text style={styles.winnerText}>
              {score.winnerTeamName}
              {score.winningMargin ? ` · ${score.winningMargin}` : ''}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function TimelineSection({
  history,
  stream,
}: {
  history: ScoreHistoryItem[];
  stream: LiveStreamData;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const visible = history.filter((item) => !item.reverted);
  if (visible.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <MessageSquare size={20} color={COLORS.textMuted} />
        <Text style={styles.emptyTitle}>No events recorded yet</Text>
        <Text style={styles.emptyDesc}>
          Live score updates and commentary will appear here automatically.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.listGap}>
      {visible.map((item) => {
        const isCommentary = item.entryType === 'COMMENTARY';
        const isResult = item.entryType === 'RESULT';
        const teamLabel =
          item.teamSide === 'A'
            ? stream.teamAName
            : item.teamSide === 'B'
            ? stream.teamBName
            : '';
        const timeStr = new Date(item.createdAt).toLocaleTimeString(undefined, {
          hour: 'numeric',
          minute: '2-digit',
        });

        return (
          <View
            key={item._id}
            style={[
              styles.eventCard,
              isCommentary && styles.eventCommentary,
              isResult && styles.eventResult,
            ]}
          >
            <View style={styles.eventHeader}>
              <Text
                style={[
                  styles.eventType,
                  isCommentary && { color: COLORS.brand },
                  isResult && { color: COLORS.amber },
                ]}
              >
                {isCommentary
                  ? 'COMMENTARY'
                  : isResult
                  ? 'RESULT'
                  : item.eventType || item.eventCategory || 'UPDATE'}
              </Text>
              <Text style={styles.eventTime}>{timeStr}</Text>
            </View>
            <Text style={styles.eventAction}>{item.action}</Text>
            {teamLabel || item.playerName ? (
              <Text style={styles.eventMeta}>
                {[teamLabel, item.playerName].filter(Boolean).join(' · ')}
                {typeof item.pointsAwarded === 'number' && item.pointsAwarded > 0
                  ? ` (+${item.pointsAwarded})`
                  : ''}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export function StatsSection({ stats }: { stats: PlayerMatchStatRecord[] }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  if (stats.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Award size={20} color={COLORS.textMuted} />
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
          typeof row.playerId === 'object' && row.playerId?.name
            ? row.playerId.name
            : 'Player';
        const teamName =
          typeof row.teamId === 'object' && row.teamId?.name
            ? row.teamId.name
            : '';
        const sport = row.sportType;
        const metrics: Array<{ label: string; val: string }> =
          sport === 'Cricket'
            ? [
                { label: 'R', val: String(row.runs ?? 0) },
                { label: 'B', val: String(row.ballsFaced ?? 0) },
                { label: '4s/6s', val: `${row.fours ?? 0}/${row.sixes ?? 0}` },
                { label: 'W', val: String(row.wickets ?? 0) },
              ]
            : sport === 'Kabaddi'
            ? [
                { label: 'Raid', val: String(row.raidPoints ?? 0) },
                { label: 'Tkl', val: String(row.tacklePoints ?? 0) },
                { label: 'Bon', val: String(row.bonusPoints ?? 0) },
              ]
            : sport === 'Volleyball'
            ? [
                { label: 'Atk', val: String(row.attackPoints ?? 0) },
                { label: 'Blk', val: String(row.blockPoints ?? 0) },
                { label: 'Ace', val: String(row.serveAces ?? 0) },
              ]
            : [
                { label: 'G', val: String(row.goals ?? 0) },
                { label: 'A', val: String(row.assists ?? 0) },
                { label: 'S', val: String(row.saves ?? 0) },
              ];

        return (
          <View key={row._id || row.id || `stat-${idx}`} style={styles.statRowCard}>
            <View style={styles.statPlayerWrap}>
              <View style={styles.statNameLine}>
                <Text style={styles.statPlayerName} numberOfLines={1}>
                  {playerName}
                </Text>
                {row.isMvp ? (
                  <View style={styles.mvpBadge}>
                    <Text style={styles.mvpText}>MVP</Text>
                  </View>
                ) : null}
              </View>
              {teamName ? <Text style={styles.statTeam}>{teamName}</Text> : null}
            </View>
            <View style={styles.statMetrics}>
              {metrics.map((m) => (
                <View key={m.label} style={styles.statMetricCell}>
                  <Text style={styles.statMetricVal}>{m.val}</Text>
                  <Text style={styles.statMetricLabel}>{m.label}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function SquadsSection({
  stream,
  teamA,
  teamB,
}: {
  stream: LiveStreamData;
  teamA: PlayerSummary[];
  teamB: PlayerSummary[];
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  if (teamA.length === 0 && teamB.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Users size={20} color={COLORS.textMuted} />
        <Text style={styles.emptyTitle}>Squads not published</Text>
        <Text style={styles.emptyDesc}>
          Team lineups will show up here once added by the match organizer.
        </Text>
      </View>
    );
  }

  const renderGroup = (title: string, players: PlayerSummary[]) => (
    <View style={styles.squadCard}>
      <Text style={styles.squadHeading}>{title}</Text>
      {players.length === 0 ? (
        <Text style={styles.emptyDesc}>No players listed yet.</Text>
      ) : (
        players.map((p, idx) => (
          <View key={p.id || p._id || `${title}-${idx}`} style={styles.playerRow}>
            <View style={styles.playerJersey}>
              <Text style={styles.playerJerseyText}>
                {p.jerseyNumber != null && p.jerseyNumber !== '' ? String(p.jerseyNumber) : '—'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.playerName}>{p.name}</Text>
              {p.position ? <Text style={styles.playerPos}>{p.position}</Text> : null}
            </View>
          </View>
        ))
      )}
    </View>
  );

  return (
    <View style={styles.listGap}>
      {renderGroup(stream.teamAName, teamA)}
      {renderGroup(stream.teamBName, teamB)}
    </View>
  );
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
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  if (highlights.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Sparkles size={20} color={COLORS.textMuted} />
        <Text style={styles.emptyTitle}>No highlights yet</Text>
        <Text style={styles.emptyDesc}>
          Key moments tagged during the broadcast will appear here.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.listGap}>
      {highlights.map((hl, idx) => {
        const jumpUrl = resolveYouTubeWatchUrl(stream, true, hl.videoTimestampSeconds);
        const seconds =
          typeof hl.videoTimestampSeconds === 'number' && Number.isFinite(hl.videoTimestampSeconds)
            ? Math.max(0, Math.floor(hl.videoTimestampSeconds))
            : null;
        const canJumpInApp = Boolean(onJumpHighlight && seconds !== null);
        return (
          <Pressable
            key={hl.id || hl._id || `hl-${idx}`}
            onPress={() => {
              if (canJumpInApp && seconds !== null) {
                onJumpHighlight?.(seconds);
                return;
              }
              if (/^https?:\/\//i.test(jumpUrl)) {
                void Linking.openURL(jumpUrl).catch(() => {});
              }
            }}
            disabled={!canJumpInApp && !jumpUrl}
            style={styles.highlightCard}
          >
            <View style={styles.hlTimeBadge}>
              <Play size={11} color={COLORS.brand} fill={COLORS.brand} />
              <Text style={styles.hlTimeText}>{formatTimestamp(hl.videoTimestampSeconds)}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.hlType}>{hl.eventType}</Text>
              <Text style={styles.hlDesc}>{hl.description || 'Key match moment'}</Text>
              {hl.playerName ? <Text style={styles.eventMeta}>{hl.playerName}</Text> : null}
            </View>
            {canJumpInApp ? (
              <Play size={15} color={COLORS.brand} fill={COLORS.brand} />
            ) : jumpUrl ? (
              <ExternalLink size={15} color={COLORS.textMuted} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function MatchInfoSection({
  stream,
  sponsors,
}: {
  stream: LiveStreamData;
  sponsors: SponsorData[];
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const venueObj = typeof stream.venueId === 'object' && stream.venueId ? stream.venueId : null;
  const venueText =
    stream.location ||
    (venueObj ? [venueObj.name, venueObj.city].filter(Boolean).join(', ') : '');

  return (
    <View style={styles.listGap}>
      <View style={styles.infoCard}>
        <Text style={styles.infoHeading}>Match Details</Text>
        <View style={styles.infoRow}>
          <Radio size={14} color={COLORS.textMuted} />
          <Text style={styles.infoText}>{stream.gameName || 'Sports Match'}</Text>
        </View>
        {stream.tournamentName ? (
          <View style={styles.infoRow}>
            <Trophy size={14} color={COLORS.textMuted} />
            <Text style={styles.infoText}>
              {stream.tournamentName}
              {stream.roundName ? ` · ${stream.roundName}` : ''}
            </Text>
          </View>
        ) : null}
        <View style={styles.infoRow}>
          <Calendar size={14} color={COLORS.textMuted} />
          <Text style={styles.infoText}>
            {stream.matchDate
              ? formatMatchTime(stream.matchDate)
              : formatTournamentDateRange(stream.startedAt, stream.endedAt, 'Schedule TBA')}
          </Text>
        </View>
        {venueText ? (
          <View style={styles.infoRow}>
            <MapPin size={14} color={COLORS.textMuted} />
            <Text style={styles.infoText}>{venueText}</Text>
          </View>
        ) : null}
        {stream.matchDescription ? (
          <Text style={styles.infoDesc}>{stream.matchDescription}</Text>
        ) : null}
      </View>

      {sponsors.length > 0 ? (
        <View style={styles.infoCard}>
          <Text style={styles.infoHeading}>Match Partners</Text>
          {sponsors.map((sp) => {
            const url = resolveApiMediaUrl(sp.websiteUrl);
            return (
              <Pressable
                key={sp.id}
                onPress={() => {
                  if (/^https?:\/\//i.test(url)) {
                    void Linking.openURL(url).catch(() => {});
                  }
                }}
                style={styles.sponsorRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerName}>{sp.name}</Text>
                  <Text style={styles.playerPos}>{sp.tagline || sp.sponsorshipType}</Text>
                </View>
                {/^https?:\/\//i.test(url) ? (
                  <ExternalLink size={14} color={COLORS.textMuted} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  scoreboardCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 15,
    gap: 12,
  },
  sbHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sbSportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  sbTournament: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  syncLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sbTeamsGrid: {
    gap: 10,
  },
  sbTeamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sbTeamLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  sbTeamName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  sbScoreRight: {
    alignItems: 'flex-end',
  },
  sbScoreValue: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  sbScoreSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  sbFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 6,
  },
  sbStatusText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  winnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  winnerText: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '700',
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
  eventCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  eventCommentary: {
    borderColor: 'rgba(255,107,0,0.35)',
    backgroundColor: 'rgba(255,107,0,0.06)',
  },
  eventResult: {
    borderColor: 'rgba(245,158,11,0.45)',
    backgroundColor: 'rgba(245,158,11,0.08)',
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eventType: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  eventTime: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  eventAction: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  eventMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  statRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
  },
  statPlayerWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  statNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statPlayerName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  mvpBadge: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  mvpText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
  },
  statTeam: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  statMetrics: {
    flexDirection: 'row',
    gap: 12,
  },
  statMetricCell: {
    alignItems: 'center',
    minWidth: 28,
  },
  statMetricVal: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statMetricLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
  },
  squadCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  squadHeading: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  playerJersey: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerJerseyText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  playerName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  playerPos: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
  },
  hlTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.brandSoft,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  hlTimeText: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  hlType: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  hlDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  infoHeading: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    flexShrink: 1,
  },
  infoDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  sponsorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
});

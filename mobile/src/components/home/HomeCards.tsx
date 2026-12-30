import { useMemo } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, Eye, MapPin, Play, Radio, Trophy } from 'lucide-react-native';
import {
  LiveStreamData,
  ReelItem,
  SponsorData,
  TournamentData,
} from '../../types/models';
import { resolveApiMediaUrl } from '../../api/client';
import { COLORS } from '../../theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../theme/themedPalette';
import {
  formatCompactCount,
  formatMatchTime,
  formatTournamentDateRange,
  getHeroScoreParts,
  resolveStreamThumbnailUrl,
} from '../../utils/formatters';
import { TeamAvatar } from './TeamAvatar';
import { SportGlyph } from './SportGlyph';
import { openLocationInMaps } from '../../utils/mapLink';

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
        <Text style={styles.sectionTitle}>{title}</Text>
        {typeof count === 'number' && count > 0 ? (
          <Text style={styles.sectionCount}>{count}</Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function HeroMatchCard({
  stream,
  width,
  onPress,
}: {
  stream: LiveStreamData;
  width: number;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const thumb = resolveStreamThumbnailUrl(stream, stream.status === 'ENDED');
  const score = getHeroScoreParts(stream);
  const isLive = stream.status === 'LIVE';
  const sportName = stream.gameName || stream.score?.sportType || 'Match';

  return (
    <Pressable
      onPress={onPress}
      style={[styles.heroCard, { width }]}
      accessibilityRole="button"
      accessibilityLabel={`${stream.teamAName} vs ${stream.teamBName}`}
    >
      {thumb ? (
        <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : null}
      <View style={styles.heroScrim} />

      <View style={styles.heroTopRow}>
        <View style={[styles.statusBadge, isLive ? styles.liveBadge : styles.endedBadge]}>
          {isLive ? <View style={styles.liveDot} /> : <Play size={10} color={COLORS.white} />}
          <Text style={styles.statusBadgeText}>
            {isLive ? 'LIVE' : stream.status === 'UPCOMING' ? 'UPCOMING' : 'REPLAY'}
          </Text>
        </View>
        {typeof stream.activeViewers === 'number' && stream.activeViewers > 0 && isLive ? (
          <View style={styles.viewerBadge}>
            <Eye size={12} color={COLORS.textPrimary} />
            <Text style={styles.viewerBadgeText}>{formatCompactCount(stream.activeViewers)}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.heroBody}>
        <Text style={styles.heroMeta} numberOfLines={1}>
          {stream.tournamentName ? `${stream.tournamentName} · ${sportName}` : sportName}
        </Text>

        <View style={styles.heroScoreBlock}>
          <View style={styles.heroTeamRow}>
            <View style={styles.heroTeamIdentity}>
              <TeamAvatar name={stream.teamAName} logoUrl={stream.teamALogo} size={30} />
              <Text style={styles.heroTeamName} numberOfLines={1}>
                {stream.teamAName}
              </Text>
            </View>
            <View style={styles.heroScoreRight}>
              <Text style={styles.heroScore}>{score.teamAText}</Text>
              {score.teamASub ? <Text style={styles.heroScoreSub}>{score.teamASub}</Text> : null}
            </View>
          </View>

          <View style={styles.heroTeamRow}>
            <View style={styles.heroTeamIdentity}>
              <TeamAvatar name={stream.teamBName} logoUrl={stream.teamBLogo} size={30} />
              <Text style={styles.heroTeamName} numberOfLines={1}>
                {stream.teamBName}
              </Text>
            </View>
            <View style={styles.heroScoreRight}>
              <Text style={styles.heroScore}>{score.teamBText}</Text>
              {score.teamBSub ? <Text style={styles.heroScoreSub}>{score.teamBSub}</Text> : null}
            </View>
          </View>
        </View>

        {stream.score?.finalSummary || stream.score?.matchStatus || stream.location ? (
          <Text style={styles.heroFooter} numberOfLines={1}>
            {stream.score?.finalSummary || stream.score?.matchStatus || stream.location}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function MatchRailCard({
  stream,
  onPress,
}: {
  stream: LiveStreamData;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const thumb = resolveStreamThumbnailUrl(stream, stream.status === 'ENDED');
  const score = getHeroScoreParts(stream);
  const isLive = stream.status === 'LIVE';
  const sportName = stream.gameName || stream.score?.sportType || '';

  return (
    <Pressable onPress={onPress} style={styles.matchCard}>
      <View style={styles.matchThumbWrap}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={styles.matchThumb} resizeMode="cover" />
        ) : (
          <View style={styles.matchThumbPlaceholder}>
            <Radio size={22} color={COLORS.textMuted} />
          </View>
        )}
        <View style={styles.matchThumbOverlay}>
          <View style={[styles.statusBadge, isLive ? styles.liveBadge : styles.upcomingBadge]}>
            {isLive ? <View style={styles.liveDot} /> : null}
            <Text style={styles.statusBadgeText}>
              {isLive ? 'LIVE' : stream.status === 'UPCOMING' ? 'SOON' : 'ENDED'}
            </Text>
          </View>
          {typeof stream.activeViewers === 'number' && stream.activeViewers > 0 && isLive ? (
            <View style={styles.viewerBadge}>
              <Eye size={11} color={COLORS.textPrimary} />
              <Text style={styles.viewerBadgeText}>{formatCompactCount(stream.activeViewers)}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.matchInfo}>
        <View style={styles.matchMetaRow}>
          {sportName ? <SportGlyph sport={sportName} size={14} /> : null}
          <Text style={styles.matchTournament} numberOfLines={1}>
            {stream.tournamentName || sportName || 'Match'}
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
            ? stream.score?.matchStatus || stream.location || 'Live now'
            : stream.status === 'UPCOMING'
            ? formatMatchTime(stream.matchDate)
            : stream.score?.finalSummary || stream.location || 'Completed'}
        </Text>
      </View>
    </Pressable>
  );
}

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
  const isLive = stream.status === 'LIVE';
  const sportName = stream.gameName || stream.score?.sportType || 'Match';

  return (
    <Pressable onPress={onPress} style={styles.listRow}>
      <View style={styles.listRowTop}>
        <View style={styles.matchMetaRow}>
          <SportGlyph sport={sportName} size={14} />
          <Text style={styles.matchTournament} numberOfLines={1}>
            {stream.tournamentName || sportName}
          </Text>
        </View>
        <Text style={[styles.listStatusText, isLive && { color: COLORS.live }]}>
          {isLive
            ? 'LIVE'
            : stream.status === 'UPCOMING'
            ? formatMatchTime(stream.matchDate)
            : 'ENDED'}
        </Text>
      </View>

      <View style={styles.listTeamsWrap}>
        <View style={styles.listTeamLine}>
          <View style={styles.heroTeamIdentity}>
            <TeamAvatar name={stream.teamAName} logoUrl={stream.teamALogo} size={24} />
            <Text style={styles.listTeamName} numberOfLines={1}>
              {stream.teamAName}
            </Text>
          </View>
          <View style={styles.heroScoreRight}>
            <Text style={styles.listScore}>{score.teamAText}</Text>
            {score.teamASub ? <Text style={styles.listScoreSub}>{score.teamASub}</Text> : null}
          </View>
        </View>

        <View style={styles.listTeamLine}>
          <View style={styles.heroTeamIdentity}>
            <TeamAvatar name={stream.teamBName} logoUrl={stream.teamBLogo} size={24} />
            <Text style={styles.listTeamName} numberOfLines={1}>
              {stream.teamBName}
            </Text>
          </View>
          <View style={styles.heroScoreRight}>
            <Text style={styles.listScore}>{score.teamBText}</Text>
            {score.teamBSub ? <Text style={styles.listScoreSub}>{score.teamBSub}</Text> : null}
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
    <Pressable onPress={onPress} style={styles.reelCard}>
      {thumb ? (
        <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.reelFallback]}>
          <Play size={26} color={COLORS.textMuted} />
        </View>
      )}
      <View style={styles.reelScrim} />
      <View style={styles.reelTop}>
        {reel.skillTag ? (
          <View style={styles.skillBadge}>
            <Text style={styles.skillBadgeText} numberOfLines={1}>
              {reel.skillTag}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.reelBottom}>
        <Text style={styles.reelCaption} numberOfLines={2}>
          {reel.caption || reel.sportType}
        </Text>
        <View style={styles.reelMetaRow}>
          <Text style={styles.reelAuthor} numberOfLines={1}>
            {reel.author?.username ? `@${reel.author.username}` : reel.author?.name || reel.sportType}
          </Text>
          <Text style={styles.reelViews}>{formatCompactCount(reel.viewsCount)} views</Text>
        </View>
      </View>
    </Pressable>
  );
}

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
  const dateRange = formatTournamentDateRange(tournament.startDate, tournament.endDate);

  return (
    <Pressable onPress={onPress} style={styles.tournamentCard}>
      <View style={styles.tournamentTop}>
        {logo ? (
          <Image source={{ uri: logo }} style={styles.tournamentLogo} resizeMode="cover" />
        ) : (
          <View style={[styles.tournamentLogo, styles.tournamentLogoFallback]}>
            <Trophy size={20} color={COLORS.brand} />
          </View>
        )}
        <View style={styles.tournamentTitleWrap}>
          <Text style={styles.tournamentSport}>{tournament.sportType}</Text>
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
            hitSlop={6}
          >
            <MapPin size={12} color={COLORS.textMuted} />
            <Text
              style={[styles.metaText, { textDecorationLine: 'underline' }]}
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
            tournament.status === 'ONGOING' && { color: COLORS.emerald },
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
    onClick();
    const url = (sponsor.websiteUrl || '').trim();
    if (/^https?:\/\//i.test(url)) {
      void Linking.openURL(url).catch(() => {});
    }
  };

  return (
    <Pressable onPress={handlePress} style={styles.sponsorCard}>
      {logo ? (
        <Image source={{ uri: logo }} style={styles.sponsorLogo} resizeMode="contain" />
      ) : (
        <View style={[styles.sponsorLogo, styles.sponsorFallback]}>
          <Text style={styles.sponsorFallbackText}>{sponsor.name.slice(0, 2).toUpperCase()}</Text>
        </View>
      )}
      <Text style={styles.sponsorName} numberOfLines={1}>
        {sponsor.name}
      </Text>
      <Text style={styles.sponsorType} numberOfLines={1}>
        {sponsor.tagline || sponsor.sponsorshipType}
      </Text>
    </Pressable>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  sectionCount: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionAction: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '600',
  },
  heroCard: {
    height: 214,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    justifyContent: 'space-between',
    padding: 16,
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(7,13,26,0.68)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  liveBadge: {
    backgroundColor: COLORS.live,
  },
  endedBadge: {
    backgroundColor: 'rgba(15,23,42,0.82)',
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
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  viewerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(7,13,26,0.72)',
  },
  viewerBadgeText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  heroBody: {
    gap: 10,
  },
  heroMeta: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  heroScoreBlock: {
    gap: 8,
  },
  heroTeamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTeamIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    minWidth: 0,
  },
  heroTeamName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  heroScoreRight: {
    alignItems: 'flex-end',
  },
  heroScore: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroScoreSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  heroFooter: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  matchCard: {
    width: 248,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  matchThumbWrap: {
    height: 122,
    backgroundColor: COLORS.surfaceMuted,
  },
  matchThumb: {
    width: '100%',
    height: '100%',
  },
  matchThumbPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchThumbOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matchInfo: {
    padding: 12,
    gap: 6,
  },
  matchMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  matchTournament: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  compactTeamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  compactTeamName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  compactScore: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  matchFooter: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  listRow: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  listRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  listStatusText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  listTeamsWrap: {
    gap: 8,
  },
  listTeamLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  listTeamName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  listScore: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  listScoreSub: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  listFooter: {
    color: COLORS.textMuted,
    fontSize: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  reelCard: {
    width: 146,
    height: 224,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'space-between',
    padding: 10,
  },
  reelFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceElevated,
  },
  reelScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(7,13,26,0.34)',
  },
  reelTop: {
    alignItems: 'flex-start',
  },
  skillBadge: {
    backgroundColor: 'rgba(255,107,0,0.88)',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    maxWidth: '100%',
  },
  skillBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  reelBottom: {
    gap: 4,
    backgroundColor: 'rgba(7,13,26,0.62)',
    padding: 7,
    borderRadius: 8,
  },
  reelCaption: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  reelMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  reelAuthor: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    flexShrink: 1,
  },
  reelViews: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  tournamentCard: {
    width: 244,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  tournamentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tournamentLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
  },
  tournamentLogoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  tournamentTitleWrap: {
    flex: 1,
    gap: 2,
  },
  tournamentSport: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '700',
  },
  tournamentName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  tournamentMeta: {
    gap: 5,
  },
  metaIconLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    flexShrink: 1,
  },
  tournamentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  tournamentStatus: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  tournamentPrize: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '700',
    maxWidth: 120,
  },
  sponsorCard: {
    width: 148,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  sponsorLogo: {
    width: 56,
    height: 44,
  },
  sponsorFallback: {
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sponsorFallbackText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  sponsorName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  sponsorType: {
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
});

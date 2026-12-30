import { useMemo } from 'react';
import { Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import {
  Bell,
  BellRing,
  Clock,
  Eye,
  MapPin,
  Play,
  Radio,
  Share2,
} from 'lucide-react-native';
import { LiveStreamData } from '../../types/models';
import { COLORS } from '../../theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../theme/themedPalette';
import {
  formatCompactCount,
  getHeroScoreParts,
  resolveStreamThumbnailUrl,
} from '../../utils/formatters';
import { TeamAvatar } from '../home/TeamAvatar';
import { openLocationInMaps } from '../../utils/mapLink';

const API_ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '')
  .trim()
  .replace(/\/+$/, '');

function getShortTeamCode(name?: string | null, fallback = 'TM'): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return fallback;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && cleaned.length > 6) {
    return words
      .slice(0, 3)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
  }
  return cleaned.slice(0, 4).toUpperCase();
}

export function getUpcomingDateParts(iso?: string | null): {
  day: string;
  month: string;
  tag: string;
  isToday: boolean;
  countdown: string;
  time: string;
} {
  if (!iso) {
    return { day: '--', month: 'TBA', tag: 'Soon', isToday: false, countdown: '', time: 'TBA' };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { day: '--', month: 'TBA', tag: 'Soon', isToday: false, countdown: '', time: 'TBA' };
  }
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow = d.toDateString() === tomorrow.toDateString();
  const tag = isToday
    ? 'Today'
    : isTomorrow
    ? 'Tomorrow'
    : d.toLocaleDateString(undefined, { weekday: 'short' });

  let countdown = '';
  const diffMs = d.getTime() - now.getTime();
  if (diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000) {
    const totalMins = Math.round(diffMs / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (totalMins <= 5) countdown = 'Starting';
    else if (hrs === 0) countdown = `In ${mins}m`;
    else if (mins === 0) countdown = `In ${hrs}h`;
    else countdown = `In ${hrs}h ${mins}m`;
  }

  return {
    day: String(d.getDate()),
    month: d.toLocaleDateString(undefined, { month: 'short' }),
    tag,
    isToday,
    countdown,
    time: d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
  };
}

export async function shareMatchStream(stream: LiveStreamData): Promise<void> {
  const title =
    stream.matchTitle || `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
  const shareUrl = API_ORIGIN_BASE ? `${API_ORIGIN_BASE}/live/${stream.id}` : '';
  const message = shareUrl ? `${title} · MaidanLive\n${shareUrl}` : `${title} · MaidanLive`;
  try {
    await Share.share({ title, message, url: shareUrl || undefined });
  } catch {
    // User dismissed share sheet
  }
}

export function LiveBroadcastCard({
  stream,
  width,
  featured = false,
  onPress,
}: {
  stream: LiveStreamData;
  width?: number;
  featured?: boolean;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const thumb = resolveStreamThumbnailUrl(stream, false);
  const score = getHeroScoreParts(stream);
  const showViewers =
    typeof stream.activeViewers === 'number' &&
    stream.activeViewers > 0 &&
    stream.viewerCountVisibility === 'public';
  const cardTitle =
    stream.tournamentName ||
    stream.matchTitle ||
    `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
  const subMeta = [stream.gameName, stream.location].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.liveCard,
        width ? { width } : styles.liveCardFull,
        featured && styles.liveCardFeatured,
      ]}
      accessibilityRole="button"
      accessibilityLabel={cardTitle}
    >
      {thumb ? (
        <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.liveThumbFallback]}>
          <Radio size={26} color={COLORS.textMuted} />
        </View>
      )}
      <View style={styles.liveScrim} />

      {/* Top row */}
      <View style={styles.liveTopRow}>
        <View style={styles.liveBadge}>
          <Play size={10} color={COLORS.white} fill={COLORS.white} />
          <Text style={styles.liveBadgeText}>LIVE</Text>
        </View>

        <View style={styles.liveTopRight}>
          {showViewers ? (
            <View style={styles.viewerChip}>
              <Eye size={11} color={COLORS.textPrimary} />
              <Text style={styles.viewerChipText}>
                {formatCompactCount(stream.activeViewers)}
              </Text>
            </View>
          ) : null}
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              void shareMatchStream(stream);
            }}
            style={styles.iconActionBtn}
            hitSlop={6}
            accessibilityLabel="Share match"
          >
            <Share2 size={13} color={COLORS.white} />
          </Pressable>
        </View>
      </View>

      {/* Bottom scoreboard & meta */}
      <View style={styles.liveBottom}>
        <View style={styles.scoreboardBar}>
          <View style={styles.sbTeamLeft}>
            <TeamAvatar name={stream.teamAName || 'Team A'} logoUrl={stream.teamALogo} size={22} />
            <Text style={styles.sbCode} numberOfLines={1}>
              {getShortTeamCode(stream.teamAName, 'TMA')}
            </Text>
            <Text style={styles.sbScore}>{score.teamAText}</Text>
          </View>

          <Text style={styles.sbVs}>VS</Text>

          <View style={styles.sbTeamRight}>
            <Text style={styles.sbScore}>{score.teamBText}</Text>
            <Text style={styles.sbCode} numberOfLines={1}>
              {getShortTeamCode(stream.teamBName, 'TMB')}
            </Text>
            <TeamAvatar name={stream.teamBName || 'Team B'} logoUrl={stream.teamBLogo} size={22} />
          </View>
        </View>

        <Text style={styles.liveTitle} numberOfLines={1}>
          {cardTitle}
        </Text>
        {subMeta ? (
          stream.location ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                void openLocationInMaps(stream.location!);
              }}
              style={styles.metaRow}
              hitSlop={6}
            >
              <MapPin size={11} color={COLORS.textSecondary} />
              <Text
                style={[styles.metaText, { textDecorationLine: 'underline' }]}
                numberOfLines={1}
              >
                {subMeta}
              </Text>
            </Pressable>
          ) : (
            <View style={styles.metaRow}>
              <MapPin size={11} color={COLORS.textSecondary} />
              <Text style={styles.metaText} numberOfLines={1}>
                {subMeta}
              </Text>
            </View>
          )
        ) : null}
      </View>
    </Pressable>
  );
}

export function UpcomingFixtureCard({
  stream,
  reminded,
  onToggleReminder,
  onPress,
}: {
  stream: LiveStreamData;
  reminded: boolean;
  onToggleReminder: () => void;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const dp = getUpcomingDateParts(stream.matchDate);
  const cardTitle =
    stream.tournamentName ||
    stream.matchTitle ||
    `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
  const subMeta = [stream.gameName, stream.location].filter(Boolean).join(' · ');

  return (
    <Pressable onPress={onPress} style={styles.upcomingCard} accessibilityRole="button">
      {/* Left Date Column */}
      <View style={styles.dateBox}>
        <Text style={styles.dateDay}>{dp.day}</Text>
        <Text style={styles.dateMonth}>{dp.month}</Text>
        <View style={[styles.dateTag, dp.isToday && styles.dateTagToday]}>
          <Text style={[styles.dateTagText, dp.isToday && styles.dateTagTextToday]}>
            {dp.tag}
          </Text>
        </View>
      </View>

      {/* Right Content */}
      <View style={styles.upcomingBody}>
        <View style={styles.upcomingHeader}>
          <View style={styles.upcomingTitleWrap}>
            <Text style={styles.upcomingTitle} numberOfLines={1}>
              {cardTitle}
            </Text>
            {subMeta ? (
              stream.location ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    void openLocationInMaps(stream.location!);
                  }}
                  style={styles.metaRow}
                  hitSlop={6}
                >
                  <MapPin size={11} color={COLORS.textMuted} />
                  <Text
                    style={[styles.upcomingSubMeta, { textDecorationLine: 'underline' }]}
                    numberOfLines={1}
                  >
                    {subMeta}
                  </Text>
                </Pressable>
              ) : (
                <View style={styles.metaRow}>
                  <MapPin size={11} color={COLORS.textMuted} />
                  <Text style={styles.upcomingSubMeta} numberOfLines={1}>
                    {subMeta}
                  </Text>
                </View>
              )
            ) : null}
          </View>

          <View style={styles.timeCol}>
            <View style={styles.timeChip}>
              <Clock size={11} color="#FCA5A5" />
              <Text style={styles.timeChipText}>{dp.time}</Text>
            </View>
            {dp.countdown ? (
              <Text style={styles.countdownText}>{dp.countdown}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.upcomingTeamsRow}>
          <View style={styles.upcomingTeams}>
            <View style={styles.upcomingTeamItem}>
              <TeamAvatar
                name={stream.teamAName || 'Team A'}
                logoUrl={stream.teamALogo}
                size={22}
              />
              <Text style={styles.upcomingTeamName} numberOfLines={1}>
                {stream.teamAName || 'Team A'}
              </Text>
            </View>
            <Text style={styles.upcomingVs}>VS</Text>
            <View style={styles.upcomingTeamItem}>
              <TeamAvatar
                name={stream.teamBName || 'Team B'}
                logoUrl={stream.teamBLogo}
                size={22}
              />
              <Text style={styles.upcomingTeamName} numberOfLines={1}>
                {stream.teamBName || 'Team B'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.upcomingActions}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              void shareMatchStream(stream);
            }}
            style={styles.shareSmallBtn}
            hitSlop={6}
            accessibilityLabel="Share match"
          >
            <Share2 size={13} color={COLORS.textSecondary} />
            <Text style={styles.shareSmallText}>Share</Text>
          </Pressable>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleReminder();
            }}
            style={[styles.remindBtn, reminded && styles.remindBtnActive]}
            hitSlop={4}
            accessibilityState={{ selected: reminded }}
          >
            {reminded ? (
              <BellRing size={13} color={COLORS.white} />
            ) : (
              <Bell size={13} color={COLORS.brand} />
            )}
            <Text style={[styles.remindBtnText, reminded && styles.remindBtnTextActive]}>
              {reminded ? 'Saved' : 'Remind Me'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  liveCard: {
    aspectRatio: 16 / 10.6,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'space-between',
    padding: 12,
  },
  liveCardFull: {
    width: '100%',
  },
  liveCardFeatured: {
    borderColor: 'rgba(255,107,0,0.75)',
    borderWidth: 1.5,
  },
  liveThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  liveScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(7,13,26,0.56)',
  },
  liveTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.live,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  liveTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  viewerChipText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  iconActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBottom: {
    gap: 6,
  },
  scoreboardBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    backgroundColor: 'rgba(11,17,29,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 11,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  sbTeamLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 0,
  },
  sbTeamRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    minWidth: 0,
  },
  sbCode: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 1,
  },
  sbScore: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  sbVs: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '800',
  },
  liveTitle: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    flexShrink: 1,
  },
  upcomingCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
  },
  dateBox: {
    width: 58,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 2,
  },
  dateDay: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  dateMonth: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  dateTag: {
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: COLORS.surfaceMuted,
  },
  dateTagToday: {
    backgroundColor: COLORS.brand,
  },
  dateTagText: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontWeight: '800',
  },
  dateTagTextToday: {
    color: COLORS.white,
  },
  upcomingBody: {
    flex: 1,
    minWidth: 0,
    gap: 9,
  },
  upcomingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  upcomingTitleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  upcomingTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  upcomingSubMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    flexShrink: 1,
  },
  timeCol: {
    alignItems: 'flex-end',
    gap: 3,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.liveSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timeChipText: {
    color: '#FCA5A5',
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countdownText: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  upcomingTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  upcomingTeams: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  upcomingTeamItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  upcomingTeamName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  upcomingVs: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  upcomingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  shareSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shareSmallText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  remindBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  remindBtnActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  remindBtnText: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '700',
  },
  remindBtnTextActive: {
    color: COLORS.white,
  },
});

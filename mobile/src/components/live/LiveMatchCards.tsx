import { useMemo } from 'react';
import {
  Image,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import { useThemedColors, type LegacyThemedColors } from '../../theme/themedPalette';
import {
  formatCompactCount,
  getHeroScoreParts,
  resolveStreamThumbnailUrl,
} from '../../utils/formatters';
import { TeamAvatar } from '../home/TeamAvatar';
import { openLocationInMaps } from '../../utils/mapLink';
import { triggerLightHaptic } from '../../utils/haptics';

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
    return {
      day: '--',
      month: 'TBA',
      tag: 'Soon',
      isToday: false,
      countdown: '',
      time: 'TBA',
    };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return {
      day: '--',
      month: 'TBA',
      tag: 'Soon',
      isToday: false,
      countdown: '',
      time: 'TBA',
    };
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
    stream.matchTitle ||
    `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
  const shareUrl = API_ORIGIN_BASE
    ? `${API_ORIGIN_BASE}/live/${stream.id}`
    : '';
  const message = shareUrl
    ? `${title} · MaidanLive\n${shareUrl}`
    : `${title} · MaidanLive`;
  try {
    await Share.share({ title, message, url: shareUrl || undefined });
  } catch {
    // User dismissed share sheet
  }
}

/* ═══════════════════════════════════════════════════════════════
 * LIVE BROADCAST CARD
 * ═══════════════════════════════════════════════════════════════ */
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
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.liveCard,
        width ? { width } : styles.liveCardFull,
        featured && styles.liveCardFeatured,
        pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${cardTitle}, LIVE`}
    >
      {thumb ? (
        <Image
          source={{ uri: thumb }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.liveThumbFallback]}>
          <Radio size={28} color={COLORS.textMuted} />
        </View>
      )}
      <View style={styles.liveScrim} />

      {/* Top row */}
      <View style={styles.liveTopRow}>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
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
              triggerLightHaptic();
              void shareMatchStream(stream);
            }}
            style={({ pressed }) => [
              styles.iconActionBtn,
              pressed && { opacity: 0.7, transform: [{ scale: 0.94 }] },
            ]}
            hitSlop={8}
            accessibilityLabel="Share match"
          >
            <Share2 size={14} color={COLORS.white} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>

      {/* Bottom scoreboard & meta */}
      <View style={styles.liveBottom}>
        <View style={styles.scoreboardBar}>
          <View style={styles.sbTeamLeft}>
            <TeamAvatar
              name={stream.teamAName || 'Team A'}
              logoUrl={stream.teamALogo}
              size={24}
            />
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
            <TeamAvatar
              name={stream.teamBName || 'Team B'}
              logoUrl={stream.teamBLogo}
              size={24}
            />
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

/* ═══════════════════════════════════════════════════════════════
 * UPCOMING FIXTURE CARD
 * ═══════════════════════════════════════════════════════════════ */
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
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.upcomingCard,
        pressed && { opacity: 0.94 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${cardTitle}, ${dp.tag} at ${dp.time}`}
    >
      {/* Left Date Column */}
      <View
        style={[
          styles.dateBox,
          dp.isToday && { borderColor: COLORS.brand, borderWidth: 1.5 },
        ]}
      >
        <Text style={styles.dateDay} numberOfLines={1}>
          {dp.day}
        </Text>
        <Text style={styles.dateMonth} numberOfLines={1}>
          {dp.month}
        </Text>
        <View style={[styles.dateTag, dp.isToday && styles.dateTagToday]}>
          <Text
            style={[
              styles.dateTagText,
              dp.isToday && styles.dateTagTextToday,
            ]}
            numberOfLines={1}
          >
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
                    style={[
                      styles.upcomingSubMeta,
                      { textDecorationLine: 'underline' },
                    ]}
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
              <Text style={styles.timeChipText} numberOfLines={1}>
                {dp.time}
              </Text>
            </View>
            {dp.countdown ? (
              <Text style={styles.countdownText} numberOfLines={1}>
                {dp.countdown}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.upcomingTeamsRow}>
          <View style={styles.upcomingTeams}>
            <View style={styles.upcomingTeamItem}>
              <TeamAvatar
                name={stream.teamAName || 'Team A'}
                logoUrl={stream.teamALogo}
                size={24}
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
                size={24}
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
              triggerLightHaptic();
              void shareMatchStream(stream);
            }}
            style={({ pressed }) => [
              styles.shareSmallBtn,
              pressed && { opacity: 0.75 },
            ]}
            hitSlop={6}
            accessibilityLabel="Share match"
          >
            <Share2 size={13} color={COLORS.textSecondary} />
            <Text style={styles.shareSmallText}>Share</Text>
          </Pressable>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              triggerLightHaptic();
              onToggleReminder();
            }}
            style={({ pressed }) => [
              styles.remindBtn,
              reminded && styles.remindBtnActive,
              pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
            ]}
            hitSlop={6}
            accessibilityState={{ selected: reminded }}
            accessibilityLabel={reminded ? 'Reminder saved' : 'Set reminder'}
          >
            {reminded ? (
              <BellRing size={13} color={COLORS.white} strokeWidth={2.2} />
            ) : (
              <Bell size={13} color={COLORS.brand} strokeWidth={2.2} />
            )}
            <Text
              style={[
                styles.remindBtnText,
                reminded && styles.remindBtnTextActive,
              ]}
              numberOfLines={1}
            >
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

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    /* ══════════════════ LIVE CARD ══════════════════ */
    liveCard: {
      aspectRatio: 16 / 11,
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      justifyContent: 'space-between',
      padding: 13,
    },
    liveCardFull: {
      width: '100%',
    },
    liveCardFeatured: {
      borderColor: 'rgba(255,107,0,0.85)',
      borderWidth: 1.5,
      shadowColor: '#FF6B00',
      shadowOpacity: 0.28,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 6,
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
      backgroundColor: 'rgba(7,13,26,0.62)',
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
      gap: 5,
      backgroundColor: COLORS.live,
      borderRadius: 7,
      paddingHorizontal: 9,
      paddingVertical: 5,
      shadowColor: COLORS.live,
      shadowOpacity: 0.44,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 4,
    },
    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: COLORS.white,
    },
    liveBadgeText: {
      color: COLORS.white,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.7,
    },
    liveTopRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    viewerChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: 'rgba(0,0,0,0.72)',
      borderRadius: 13,
      paddingHorizontal: 9,
      paddingVertical: 5,
    },
    viewerChipText: {
      color: COLORS.textPrimary,
      fontSize: 11.5,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    iconActionBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: 'rgba(0,0,0,0.7)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    liveBottom: {
      gap: 7,
    },
    scoreboardBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      backgroundColor: 'rgba(11,17,29,0.92)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.16)',
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    sbTeamLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minWidth: 0,
    },
    sbTeamRight: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 6,
      minWidth: 0,
    },
    sbCode: {
      color: COLORS.white,
      fontSize: 11.5,
      fontWeight: '800',
      flexShrink: 1,
      letterSpacing: 0.2,
    },
    sbScore: {
      color: COLORS.white,
      fontSize: 13.5,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    sbVs: {
      color: COLORS.textMuted,
      fontSize: 9.5,
      fontWeight: '800',
      letterSpacing: 0.4,
    },
    liveTitle: {
      color: COLORS.white,
      fontSize: 13.5,
      fontWeight: '800',
      letterSpacing: 0.1,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    metaText: {
      color: COLORS.textSecondary,
      fontSize: 11.5,
      flexShrink: 1,
    },

    /* ══════════════════ UPCOMING CARD ══════════════════ */
    upcomingCard: {
      flexDirection: 'row',
      gap: 11,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 18,
      padding: 13,
    },
    dateBox: {
      width: 60,
      backgroundColor: COLORS.bg,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 9,
      gap: 2,
    },
    dateDay: {
      color: COLORS.textPrimary,
      fontSize: 20,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
      lineHeight: 22,
    },
    dateMonth: {
      color: COLORS.textSecondary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.3,
      textTransform: 'uppercase',
    },
    dateTag: {
      marginTop: 5,
      paddingHorizontal: 7,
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
      letterSpacing: 0.3,
    },
    dateTagTextToday: {
      color: COLORS.white,
    },
    upcomingBody: {
      flex: 1,
      minWidth: 0,
      gap: 10,
    },
    upcomingHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 9,
    },
    upcomingTitleWrap: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    upcomingTitle: {
      color: COLORS.textPrimary,
      fontSize: 14.5,
      fontWeight: '800',
      letterSpacing: 0.1,
    },
    upcomingSubMeta: {
      color: COLORS.textMuted,
      fontSize: 11.5,
      flexShrink: 1,
    },
    timeCol: {
      alignItems: 'flex-end',
      gap: 4,
    },
    timeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: COLORS.liveSoft,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 7,
    },
    timeChipText: {
      color: '#FCA5A5',
      fontSize: 10.5,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    countdownText: {
      color: COLORS.brand,
      fontSize: 10.5,
      fontWeight: '800',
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
      gap: 9,
    },
    upcomingTeamItem: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      minWidth: 0,
    },
    upcomingTeamName: {
      color: COLORS.textPrimary,
      fontSize: 12.5,
      fontWeight: '700',
      flexShrink: 1,
    },
    upcomingVs: {
      color: COLORS.textMuted,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.4,
    },
    upcomingActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 9,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.border,
      paddingTop: 10,
    },
    shareSmallBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    shareSmallText: {
      color: COLORS.textSecondary,
      fontSize: 11.5,
      fontWeight: '700',
    },
    remindBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: COLORS.brandSoft,
      borderWidth: 1,
      borderColor: 'rgba(255,107,0,0.42)',
    },
    remindBtnActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    remindBtnText: {
      color: COLORS.brand,
      fontSize: 11.5,
      fontWeight: '800',
    },
    remindBtnTextActive: {
      color: COLORS.white,
    },
  });
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Award, BadgeCheck, ImageDown, Share2, Trophy, X } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { TeamAvatar } from '../home/TeamAvatar';
import { triggerLightHaptic } from '../../utils/haptics';

export interface MatchShareCardData {
  kind: 'match';
  title: string;
  tournamentName?: string;
  sport?: string;
  statusLabel: string;
  isLive?: boolean;
  teamAName: string;
  teamALogo?: string | null;
  teamAScore: string;
  teamBName: string;
  teamBLogo?: string | null;
  teamBScore: string;
  resultNote?: string;
  mvpName?: string;
  mvpStatLine?: string;
  shareUrl?: string;
}

export interface PlayerShareCardData {
  kind: 'player';
  fullName: string;
  uniquePlayerId?: string;
  primarySport?: string;
  roleOrPosition?: string;
  location?: string;
  avatarUrl?: string | null;
  verified?: boolean;
  followersCount?: number;
  matchesOrAchievementsLabel?: string;
  shareUrl?: string;
}

export type ShareableCardPayload = MatchShareCardData | PlayerShareCardData;

interface ShareableCardModalProps {
  visible: boolean;
  onClose: () => void;
  data: ShareableCardPayload | null;
}

export function ShareableCardModal({
  visible,
  onClose,
  data,
}: ShareableCardModalProps) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const cardRef = useRef<View | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [surfaceStyle, setSurfaceStyle] = useState<'theme' | 'arena' | 'accent'>('theme');

  if (!data) return null;

  const isAccentCard = surfaceStyle === 'accent';
  const isArenaCard = surfaceStyle === 'arena';
  const cardBg = isAccentCard
    ? colors.brand
    : isArenaCard
      ? '#0B1220'
      : colors.surfaceElevated;
  const cardBorder = isAccentCard
    ? colors.brandDark
    : isArenaCard
      ? 'rgba(255,107,0,0.45)'
      : colors.borderStrong;
  const primaryText = isAccentCard || isArenaCard ? '#FFFFFF' : colors.text;
  const secondaryText = isAccentCard
    ? 'rgba(255,255,255,0.84)'
    : isArenaCard
      ? 'rgba(226,232,240,0.86)'
      : colors.textBody;
  const mutedText = isAccentCard
    ? 'rgba(255,255,255,0.72)'
    : isArenaCard
      ? 'rgba(148,163,184,0.92)'
      : colors.muted;
  const dividerColor = isAccentCard
    ? 'rgba(255,255,255,0.22)'
    : isArenaCard
      ? 'rgba(255,255,255,0.12)'
      : colors.border;

  const fallbackShareText =
    data.kind === 'match'
      ? [
          `${data.teamAName} ${data.teamAScore} vs ${data.teamBScore} ${data.teamBName}`,
          data.tournamentName,
          data.mvpName ? `MVP: ${data.mvpName}${data.mvpStatLine ? ` (${data.mvpStatLine})` : ''}` : undefined,
          data.resultNote,
          data.shareUrl,
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `${data.fullName} — MaidanLive Player ID${data.uniquePlayerId ? ` (${data.uniquePlayerId})` : ''}`,
          data.primarySport,
          data.shareUrl,
        ]
          .filter(Boolean)
          .join('\n');

  const handleShareImage = async () => {
    if (capturing) return;
    triggerLightHaptic();
    setCapturing(true);
    try {
      if (Platform.OS === 'web' || !cardRef.current) {
        await Share.share({
          message: fallbackShareText,
          title: data.kind === 'match' ? data.title : data.fullName,
        });
        return;
      }

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        await Share.share({
          message: fallbackShareText,
          title: data.kind === 'match' ? data.title : data.fullName,
        });
        return;
      }

      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });

      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle:
          data.kind === 'match'
            ? tr('Share Match Card', 'मैच कार्ड शेयर करें')
            : tr('Share Player Card', 'खिलाड़ी कार्ड शेयर करें'),
        UTI: 'public.png',
      });
    } catch {
      showToast(
        tr('Card image unavailable, sharing text instead.', 'इमेज शेयर नहीं हो सकी, टेक्स्ट शेयर कर रहे हैं।'),
        'err'
      );
      try {
        await Share.share({ message: fallbackShareText });
      } catch {
        // Cancelled by user
      }
    } finally {
      setCapturing(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {data.kind === 'match'
                ? tr('Share Match Card', 'मैच कार्ड शेयर करें')
                : tr('Share Player Card', 'खिलाड़ी कार्ड शेयर करें')}
            </Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          {/* Style Switcher */}
          <View style={styles.switchRow}>
            <Pressable
              onPress={() => setSurfaceStyle('theme')}
              style={[
                styles.switchBtn,
                surfaceStyle === 'theme' && styles.switchBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.switchText,
                  surfaceStyle === 'theme' && styles.switchTextActive,
                ]}
              >
                {isDark ? tr('Dark', 'डार्क') : tr('Clean', 'क्लीन')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSurfaceStyle('arena')}
              style={[
                styles.switchBtn,
                surfaceStyle === 'arena' && styles.switchBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.switchText,
                  surfaceStyle === 'arena' && styles.switchTextActive,
                ]}
              >
                {tr('Poster', 'पोस्टर')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSurfaceStyle('accent')}
              style={[
                styles.switchBtn,
                surfaceStyle === 'accent' && styles.switchBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.switchText,
                  surfaceStyle === 'accent' && styles.switchTextActive,
                ]}
              >
                {tr('Brand', 'ब्रांड')}
              </Text>
            </Pressable>
          </View>

          {/* Captured Graphic Card */}
          <View
            ref={cardRef}
            collapsable={false}
            style={[
              styles.graphicCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View style={styles.cardTopRow}>
              <Text style={[styles.brandMark, { color: isAccentCard ? colors.white : colors.brand }]}>
                MaidanLive
              </Text>
              <Text style={[styles.cardStatus, { color: data.kind === 'match' && data.isLive && !isAccentCard ? colors.live : mutedText }]}>
                {data.kind === 'match'
                  ? data.statusLabel
                  : data.primarySport || tr('Athlete', 'खिलाड़ी')}
              </Text>
            </View>

            <View style={[styles.cardDivider, { backgroundColor: dividerColor }]} />

            {data.kind === 'match' ? (
              <View style={styles.matchBody}>
                {data.tournamentName ? (
                  <View style={styles.tournRow}>
                    <Trophy size={13} color={secondaryText} />
                    <Text style={[styles.tournText, { color: secondaryText }]} numberOfLines={1}>
                      {data.tournamentName}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.teamsScoreGrid}>
                  <View style={styles.teamCol}>
                    <TeamAvatar
                      name={data.teamAName}
                      logoUrl={data.teamALogo}
                      size={50}
                    />
                    <Text style={[styles.teamLabel, { color: primaryText }]} numberOfLines={2}>
                      {data.teamAName}
                    </Text>
                    <Text style={[styles.scoreBig, { color: primaryText }]}>
                      {data.teamAScore}
                    </Text>
                  </View>

                  <Text style={[styles.vsText, { color: mutedText }]}>VS</Text>

                  <View style={styles.teamCol}>
                    <TeamAvatar
                      name={data.teamBName}
                      logoUrl={data.teamBLogo}
                      size={50}
                    />
                    <Text style={[styles.teamLabel, { color: primaryText }]} numberOfLines={2}>
                      {data.teamBName}
                    </Text>
                    <Text style={[styles.scoreBig, { color: primaryText }]}>
                      {data.teamBScore}
                    </Text>
                  </View>
                </View>

                {data.resultNote ? (
                  <Text style={[styles.resultNote, { color: secondaryText }]} numberOfLines={2}>
                    {data.resultNote}
                  </Text>
                ) : null}

                {data.mvpName ? (
                  <View
                    style={{
                      width: '100%',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: isAccentCard
                        ? 'rgba(255,255,255,0.28)'
                        : isArenaCard
                          ? 'rgba(251,191,36,0.42)'
                          : colors.border,
                      backgroundColor: isAccentCard
                        ? 'rgba(0,0,0,0.16)'
                        : isArenaCard
                          ? 'rgba(245,158,11,0.12)'
                          : colors.surfaceMuted,
                    }}
                  >
                    <Award
                      size={16}
                      color={isAccentCard ? '#FFFFFF' : isArenaCard ? '#FBBF24' : colors.brand}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontWeight: '800',
                          letterSpacing: 0.6,
                          color: isAccentCard ? 'rgba(255,255,255,0.82)' : isArenaCard ? '#FCD34D' : colors.brand,
                        }}
                      >
                        {tr('PLAYER OF THE MATCH', 'प्लेयर ऑफ़ द मैच')}
                      </Text>
                      <Text
                        style={{
                          fontSize: 13.5,
                          fontWeight: '800',
                          color: primaryText,
                        }}
                        numberOfLines={1}
                      >
                        {data.mvpName}
                        {data.mvpStatLine ? ` · ${data.mvpStatLine}` : ''}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.playerBody}>
                <TeamAvatar
                  name={data.fullName}
                  logoUrl={data.avatarUrl}
                  size={68}
                  verified={data.verified}
                />
                <View style={styles.playerNameRow}>
                  <Text style={[styles.playerName, { color: primaryText }]} numberOfLines={1}>
                    {data.fullName}
                  </Text>
                  {data.verified ? (
                    <BadgeCheck
                      size={18}
                      color={isAccentCard ? colors.white : colors.emerald}
                    />
                  ) : null}
                </View>
                {data.roleOrPosition ? (
                  <Text style={[styles.playerSub, { color: secondaryText }]} numberOfLines={1}>
                    {data.roleOrPosition}
                  </Text>
                ) : null}
                {data.uniquePlayerId ? (
                  <Text style={[styles.playerCode, { color: mutedText }]}>
                    ID · {data.uniquePlayerId}
                  </Text>
                ) : null}

                <View style={[styles.cardDivider, { backgroundColor: dividerColor, marginTop: 8 }]} />

                <View style={styles.playerStatsRow}>
                  <View style={styles.statBox}>
                    <Text style={[styles.statVal, { color: primaryText }]}>
                      {data.followersCount ?? 0}
                    </Text>
                    <Text style={[styles.statLbl, { color: mutedText }]}>
                      {tr('Followers', 'फ़ॉलोअर्स')}
                    </Text>
                  </View>
                  {data.location ? (
                    <View style={styles.statBox}>
                      <Text style={[styles.statVal, { color: primaryText, fontSize: 14 }]} numberOfLines={1}>
                        {data.location}
                      </Text>
                      <Text style={[styles.statLbl, { color: mutedText }]}>
                        {tr('City', 'शहर')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            )}
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              onPress={() => void handleShareImage()}
              disabled={capturing}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { opacity: 0.9 },
                capturing && { opacity: 0.65 },
              ]}
            >
              {capturing ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <ImageDown size={17} color={colors.white} />
              )}
              <Text style={styles.primaryBtnText}>
                {Platform.OS === 'web'
                  ? tr('Share Details', 'शेयर करें')
                  : tr('Share Image Card', 'इमेज कार्ड शेयर करें')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                triggerLightHaptic();
                void Share.share({
                  message: fallbackShareText,
                  title: data.kind === 'match' ? data.title : data.fullName,
                }).catch(() => {});
              }}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Share2 size={15} color={colors.text} />
              <Text style={styles.secondaryBtnText}>{tr('Text Only', 'सिर्फ़ लिंक')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.scrim,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 18,
    },
    sheet: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      padding: 18,
      gap: 14,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    switchRow: {
      flexDirection: 'row',
      padding: 3,
      borderRadius: 11,
      backgroundColor: colors.surfaceMuted,
      gap: 4,
    },
    switchBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      alignItems: 'center',
    },
    switchBtnActive: {
      backgroundColor: colors.surface,
    },
    switchText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: colors.muted,
    },
    switchTextActive: {
      color: colors.text,
    },
    graphicCard: {
      borderRadius: 16,
      borderWidth: 1,
      padding: 18,
      gap: 12,
    },
    cardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    brandMark: {
      fontSize: 14,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    cardStatus: {
      fontSize: 12,
      fontWeight: '700',
    },
    cardDivider: {
      height: StyleSheet.hairlineWidth,
      width: '100%',
    },
    matchBody: {
      gap: 14,
      alignItems: 'center',
      paddingVertical: 6,
    },
    tournRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    tournText: {
      fontSize: 12.5,
      fontWeight: '600',
      maxWidth: 260,
    },
    teamsScoreGrid: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    teamCol: {
      flex: 1,
      alignItems: 'center',
      gap: 6,
    },
    teamLabel: {
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
    scoreBig: {
      fontSize: 22,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    vsText: {
      fontSize: 12,
      fontWeight: '800',
    },
    resultNote: {
      fontSize: 12.5,
      fontWeight: '600',
      textAlign: 'center',
    },
    playerBody: {
      alignItems: 'center',
      gap: 5,
      paddingVertical: 6,
    },
    playerNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 4,
    },
    playerName: {
      fontSize: 19,
      fontWeight: '900',
    },
    playerSub: {
      fontSize: 13,
      fontWeight: '600',
    },
    playerCode: {
      fontSize: 12,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    playerStatsRow: {
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-around',
      paddingTop: 6,
    },
    statBox: {
      alignItems: 'center',
      gap: 2,
      maxWidth: 150,
    },
    statVal: {
      fontSize: 18,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    statLbl: {
      fontSize: 11.5,
      fontWeight: '600',
    },
    actions: {
      gap: 8,
    },
    primaryBtn: {
      minHeight: 46,
      borderRadius: 12,
      backgroundColor: colors.brand,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    primaryBtnText: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.white,
    },
    secondaryBtn: {
      minHeight: 42,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    secondaryBtnText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.text,
    },
  });

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { derivePlayerMilestones } from '../../src/utils/playerMilestones';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Film,
  GraduationCap,
  Heart,
  Mail,
  MapPin,
  Medal,
  MessageCircle,
  Phone,
  QrCode,
  RefreshCw,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useToast } from '../../src/context/ToastContext';
import { usePrimaryPager } from '../../src/context/PrimaryPagerContext';
import { triggerLightHaptic } from '../../src/utils/haptics';
import {
  PublicPlayerCardStats,
  playersApi,
} from '../../src/services/playersApi';
import { messagesApi } from '../../src/services/messagesApi';
import { reelsApi } from '../../src/services/reelsApi';
import { extractApiError, resolveApiMediaUrl } from '../../src/api/client';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { InvitePlayerToTeamModal } from '../../src/components/players/InvitePlayerToTeamModal';
import { PlayerQrCardModal } from '../../src/components/common/PlayerQrCardModal';
import { StoryHighlightsRow } from '../../src/components/community/StoryHighlightsRow';
import { communityApi } from '../../src/services/communityApi';
import { openLocationInMaps } from '../../src/utils/mapLink';

type CardTabId =
  | 'overview'
  | 'stats'
  | 'matches'
  | 'tournaments'
  | 'academies'
  | 'achievements';

const SHARE_ORIGIN = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

const EMPTY_STATS: PublicPlayerCardStats = {
  summary: {
    tournamentsCount: 0,
    matchesCount: 0,
    mvpAwards: 0,
    runs: 0,
    wickets: 0,
    raidPoints: 0,
    tacklePoints: 0,
    goals: 0,
    assists: 0,
    attackPoints: 0,
    blockPoints: 0,
  },
  cricket: {
    matches: 0,
    runs: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    highestScore: 0,
    battingAverage: 0,
    strikeRate: 0,
    wickets: 0,
    oversBowledBalls: 0,
    runsConceded: 0,
    bowlingAverage: 0,
    economy: 0,
    bestBowling: '—',
    catches: 0,
  },
  kabaddi: {
    matches: 0,
    raidPoints: 0,
    tacklePoints: 0,
    bonusPoints: 0,
    superRaids: 0,
    superTackles: 0,
    totalPoints: 0,
  },
  football: {
    matches: 0,
    goals: 0,
    assists: 0,
    saves: 0,
    yellowCards: 0,
    redCards: 0,
  },
  volleyball: {
    matches: 0,
    attackPoints: 0,
    blockPoints: 0,
    serveAces: 0,
  },
  matchHistory: [],
  tournaments: [],
};

function formatShortDate(raw?: string | null): string {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function VerifiedPlayerProfileScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const identifier = Array.isArray(id) ? id[0] : id || '';
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<CardTabId>('overview');
  const tabScrollRef = useRef<ScrollView>(null);
  const tabScrollWidthRef = useRef(0);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});

  const scrollTabIntoView = useCallback((tabId: CardTabId) => {
    const layout = tabLayoutsRef.current[tabId];
    if (!layout || !tabScrollRef.current) return;
    const viewport = tabScrollWidthRef.current || 320;
    const targetX = Math.max(0, layout.x - viewport / 2 + layout.width / 2);
    tabScrollRef.current.scrollTo({ x: targetX, animated: true });
  }, []);
  const [careerFilter, setCareerFilter] = useState<string>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [followStatus, setFollowStatus] = useState<'NONE' | 'PENDING' | 'ACCEPTED'>('NONE');
  const [followersCount, setFollowersCount] = useState(0);
  const [followBusy, setFollowBusy] = useState(false);
  const { showToast } = useToast();
  const pager = usePrimaryPager();
  const [followError, setFollowError] = useState<string | null>(null);
  const [chatBusy, setChatBusy] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const copyTickScale = useRef(new Animated.Value(1)).current;
  const copyResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current) {
        clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

  const playerQuery = useQuery({
    queryKey: ['players', 'verified-detail', identifier],
    queryFn: () => playersApi.getPublicVerifiedPlayer(identifier),
    enabled: Boolean(identifier),
    staleTime: 30_000,
  });

  const player = playerQuery.data ?? null;

  const reelsQuery = useQuery({
    queryKey: ['reels', 'player-showcase', player?.userId || ''],
    queryFn: () => reelsApi.listReels({ authorId: player!.userId!, limit: 6 }),
    enabled: Boolean(player?.userId),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!player) return;
    setFollowStatus(player.followStatus || 'NONE');
    setFollowersCount(Number(player.followersCount || 0));
  }, [player]);

  const { refetch: refetchPlayer } = playerQuery;
  const { refetch: refetchReels } = reelsQuery;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchPlayer(),
        ...(player?.userId ? [refetchReels()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchPlayer, refetchReels, player?.userId]);

  const cardStats = player?.cardStats || EMPTY_STATS;
  const sports = player?.sports ?? [];
  const primarySport = sports[0];
  const primarySportKey = (primarySport?.sportName || '').toLowerCase();
  const linkedAcademies = player?.linkedAcademies ?? [];
  const verifiedAchievements = player?.verifiedAchievements ?? [];
  const showcaseReels = reelsQuery.data?.reels ?? [];

  const sportFilterOptions = useMemo(() => {
    const reg = sports.map((s) => s.sportName).filter(Boolean);
    const played = [
      cardStats.cricket.matches > 0 ? 'Cricket' : '',
      cardStats.kabaddi.matches > 0 ? 'Kabaddi' : '',
      cardStats.football.matches > 0 ? 'Football' : '',
      cardStats.volleyball.matches > 0 ? 'Volleyball' : '',
    ].filter(Boolean);
    return Array.from(new Set([...reg, ...played]));
  }, [sports, cardStats]);

  const effectiveCareerSport = useMemo(() => {
    if (careerFilter !== 'ALL') return careerFilter.toLowerCase();
    if (cardStats.cricket.matches > 0 || primarySportKey.includes('cricket')) return 'cricket';
    if (cardStats.kabaddi.matches > 0 || primarySportKey.includes('kabaddi')) return 'kabaddi';
    if (cardStats.football.matches > 0 || primarySportKey.includes('football')) return 'football';
    if (cardStats.volleyball.matches > 0 || primarySportKey.includes('volleyball')) {
      return 'volleyball';
    }
    return 'cricket';
  }, [careerFilter, cardStats, primarySportKey]);

  const heroKpis = useMemo(() => {
    const base = [
      { label: 'Tournaments', value: cardStats.summary.tournamentsCount, color: COLORS.amber },
      { label: 'Matches', value: cardStats.summary.matchesCount, color: '#38BDF8' },
    ];
    if (primarySportKey.includes('kabaddi')) {
      return [
        ...base,
        { label: 'Raid Pts', value: cardStats.kabaddi.raidPoints, color: '#A78BFA' },
        { label: 'Tackle Pts', value: cardStats.kabaddi.tacklePoints, color: COLORS.emerald },
      ];
    }
    if (primarySportKey.includes('football')) {
      return [
        ...base,
        { label: 'Goals', value: cardStats.football.goals, color: '#A78BFA' },
        { label: 'Assists', value: cardStats.football.assists, color: COLORS.emerald },
      ];
    }
    if (primarySportKey.includes('volleyball')) {
      return [
        ...base,
        { label: 'Attack Pts', value: cardStats.volleyball.attackPoints, color: '#A78BFA' },
        { label: 'Block Pts', value: cardStats.volleyball.blockPoints, color: COLORS.emerald },
      ];
    }
    return [
      ...base,
      {
        label: 'Runs',
        value: cardStats.cricket.runs || cardStats.summary.runs,
        color: '#A78BFA',
      },
      {
        label: 'Wickets',
        value: cardStats.cricket.wickets || cardStats.summary.wickets,
        color: COLORS.emerald,
      },
    ];
  }, [cardStats, primarySportKey]);

  const handleShare = async () => {
    if (!player) return;
    const code = player.uniquePlayerId || player.id;
    const url = SHARE_ORIGIN
      ? `${SHARE_ORIGIN}/players/id/${encodeURIComponent(code)}`
      : '';
    const msg = [
      `${player.fullName}${player.uniquePlayerId ? ` (${player.uniquePlayerId})` : ''} — MaidanLive Official Player Card`,
      url,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await Share.share({ message: msg, title: player.fullName });
    } catch {
      // Ignore cancel
    }
  };

  const handleToggleFollow = async () => {
    if (!player?.userId) return;
    if (!user) {
      router.push('/login');
      return;
    }
    setFollowBusy(true);
    setFollowError(null);
    try {
      const res = await playersApi.toggleFollowUser(player.userId);
      setFollowStatus(res.followStatus);
      setFollowersCount(Number(res.followersCount ?? followersCount));
    } catch (err) {
      setFollowError(extractApiError(err, 'Could not update follow status.'));
    } finally {
      setFollowBusy(false);
    }
  };

  const handleCopyPlayerId = async () => {
    const pid = (player?.uniquePlayerId || '').trim();
    if (!pid) return;
    try {
      await Clipboard.setStringAsync(pid);
      void triggerLightHaptic();
      setCopiedId(true);
      copyTickScale.setValue(0.45);
      Animated.spring(copyTickScale, {
        toValue: 1,
        friction: 4,
        tension: 180,
        useNativeDriver: true,
      }).start();
      if (copyResetTimerRef.current) clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = setTimeout(() => {
        setCopiedId(false);
      }, 2000);
      showToast(tr(`Copied ${pid}`, `${pid} कॉपी हो गया`), 'ok', 2200);
    } catch {
      showToast(tr('Could not copy ID', 'ID कॉपी नहीं हो सकी'), 'err', 2500);
    }
  };

  const handleStartChat = async () => {
    if (!player?.userId || chatBusy) return;
    if (!user) {
      router.push('/login');
      return;
    }
    setChatBusy(true);
    try {
      const conv = await messagesApi.openDirectConversation(player.userId);
      const convId = String(conv?.id || (conv as { _id?: string } | null)?._id || '').trim();
      if (!convId) {
        showToast(
          tr('Could not open chat with this player.', 'इस खिलाड़ी के साथ चैट नहीं खुल सकी।'),
          'err',
          3500
        );
        return;
      }
      pager?.openChatThread({ conversationId: convId, initialConversation: conv });
      router.push({
        pathname: '/messages',
        params: { conversationId: convId },
      } as never);
    } catch (err) {
      showToast(extractApiError(err, 'Could not open chat with this player.'), 'err', 3500);
    } finally {
      setChatBusy(false);
    }
  };

  if (playerQuery.isPending && !player) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Player Card' }} />
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.brand} />
          <Text style={styles.mutedText}>Loading player card…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (playerQuery.isError || !player) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Player Card' }} />
        <View style={styles.centerBox}>
          <AlertTriangle size={34} color={COLORS.brand} />
          <Text style={styles.errorTitle}>Player profile unavailable</Text>
          <Text style={styles.errorDesc}>
            {extractApiError(playerQuery.error, 'Player profile not found.')}
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => void refetchPlayer()}>
            <RefreshCw size={15} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isOwnCard = Boolean(user?.id && player.userId && user.id === player.userId);
  const locationText =
    [player.city, player.state].filter(Boolean).join(', ') || player.country || '';
  const joinedLabel = formatShortDate(player.joinedAt || player.approvedAt);
  const isVerified = Boolean(player.hasVerificationBadge || player.isVerifiedPlayer);

  const tabs: Array<{ id: CardTabId; label: string }> = [
    { id: 'overview', label: tr('Overview', 'सारांश') },
    { id: 'stats', label: tr('Stats', 'आँकड़े') },
    { id: 'matches', label: `${tr('Matches', 'मैच')} (${cardStats.matchHistory.length})` },
    { id: 'tournaments', label: `${tr('Tournaments', 'टूर्नामेंट')} (${cardStats.tournaments.length})` },
    { id: 'academies', label: `${tr('Academies', 'एकेडमी')} (${linkedAcademies.length})` },
    { id: 'achievements', label: `${tr('Awards', 'पुरस्कार')} (${verifiedAchievements.length})` },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: player.fullName,
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 4 }}>
              {isOwnCard ? (
                <Pressable onPress={() => router.push('/my-player-id')} hitSlop={8}>
                  <ShieldCheck size={19} color={COLORS.emerald} />
                </Pressable>
              ) : null}
              <Pressable onPress={() => void handleShare()} hitSlop={8}>
                <Share2 size={18} color={COLORS.textPrimary} />
              </Pressable>
            </View>
          ),
        }}
      />

      <ScrollView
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
        {/* Official Emerald Player Card Hero */}
        <View style={styles.idCard}>
          <View style={styles.idTopRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.eyebrow}>OFFICIAL PLAYER CARD</Text>
              <Text style={styles.roleSubtitle} numberOfLines={1}>
                {primarySport
                  ? [
                      primarySport.playingRole ||
                        primarySport.playingPosition ||
                        primarySport.primaryRole,
                      sports
                        .map((s) => s.sportName)
                        .filter(Boolean)
                        .join(' / '),
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : 'Registered Athlete'}
              </Text>
            </View>
            {!isOwnCard && player.userId ? (
              <Pressable
                disabled={followBusy}
                onPress={() => void handleToggleFollow()}
                style={[
                  styles.heartBtn,
                  followStatus === 'ACCEPTED' && styles.heartBtnActive,
                ]}
              >
                <Heart
                  size={16}
                  color={followStatus === 'ACCEPTED' ? '#FDA4AF' : COLORS.white}
                  fill={followStatus === 'ACCEPTED' ? '#FB7185' : 'transparent'}
                />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.idBodyRow}>
            <View style={styles.avatarFrame}>
              <TeamAvatar
                name={player.fullName}
                logoUrl={player.profilePhotoUrl}
                size={76}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
              {player.uniquePlayerId ? (
                <Pressable
                  onPress={() => void handleCopyPlayerId()}
                  hitSlop={6}
                  style={[
                    styles.idCodePill,
                    copiedId && styles.idCodePillCopied,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Copy Player ID', 'प्लेयर ID कॉपी करें')}
                >
                  <Shield size={12} color={copiedId ? '#34D399' : COLORS.emerald} />
                  <Text style={styles.idCodeText}>{player.uniquePlayerId}</Text>
                  <Animated.View
                    style={{
                      marginLeft: 2,
                      transform: [{ scale: copyTickScale }],
                    }}
                  >
                    {copiedId ? (
                      <Check size={13} color="#34D399" strokeWidth={3} />
                    ) : (
                      <Copy size={12} color="#A7F3D0" />
                    )}
                  </Animated.View>
                </Pressable>
              ) : null}

              <View style={styles.nameLine}>
                <Text style={styles.playerName} numberOfLines={2}>
                  {player.fullName}
                </Text>
                {isVerified ? <BadgeCheck size={19} color={COLORS.brand} /> : null}
              </View>

              <View style={styles.chipWrap}>
                {sports.map((sp, i) => (
                  <View key={`${sp.sportName}-${i}`} style={styles.sportPill}>
                    <Text style={styles.sportPillText}>{sp.sportName}</Text>
                  </View>
                ))}
                {primarySport?.jerseyNumber ? (
                  <View style={styles.jerseyPill}>
                    <Text style={styles.jerseyPillText}>#{primarySport.jerseyNumber}</Text>
                  </View>
                ) : null}
                {player.availabilityStatus && player.availabilityStatus !== 'NONE' ? (
                  <View style={styles.availPill}>
                    <Users size={10} color="#A7F3D0" />
                    <Text style={styles.availPillText}>
                      {player.availabilityStatus === 'OPEN_TO_JOIN'
                        ? 'Open to Join'
                        : 'For Trials'}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.metaStack}>
                {locationText ? (
                  <Pressable
                    onPress={() => void openLocationInMaps(locationText)}
                    style={styles.metaItem}
                    hitSlop={6}
                  >
                    <MapPin size={11} color="#A7F3D0" />
                    <Text
                      style={[styles.metaText, { textDecorationLine: 'underline' }]}
                      numberOfLines={1}
                    >
                      {locationText}
                    </Text>
                  </Pressable>
                ) : null}
                {!player.isMinor && typeof player.ageYears === 'number' ? (
                  <View style={styles.metaItem}>
                    <CalendarDays size={11} color="#A7F3D0" />
                    <Text style={styles.metaText}>Age: {player.ageYears}</Text>
                  </View>
                ) : player.isMinor && player.ageGroupLabel ? (
                  <View style={styles.metaItem}>
                    <Shield size={11} color="#7DD3FC" />
                    <Text style={[styles.metaText, { color: '#BAE6FD' }]}>
                      {player.ageGroupLabel}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.metaItem}>
                  <Calendar size={11} color="#A7F3D0" />
                  <Text style={styles.metaText}>Joined: {joinedLabel}</Text>
                </View>
                {player.userId ? (
                  <Pressable
                    onPress={() =>
                      router.push(
                        `/users/${encodeURIComponent(
                          isOwnCard
                            ? user?.username || String(player.userId)
                            : String(player.userId)
                        )}` as never
                      )
                    }
                    style={styles.metaItem}
                    hitSlop={6}
                  >
                    <Users size={11} color="#FDE68A" />
                    <Text style={[styles.metaText, { color: '#FEF3C7', fontWeight: '700' }]}>
                      {followersCount.toLocaleString()}{' '}
                      {followersCount === 1
                        ? tr('Follower', 'फ़ॉलोअर')
                        : tr('Followers', 'फ़ॉलोअर्स')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          {/* 2×2 Hero KPI Grid */}
          <View style={styles.kpiGrid}>
            {heroKpis.map((kpi) => (
              <View key={kpi.label} style={styles.kpiTile}>
                <Text style={[styles.kpiVal, { color: kpi.color }]}>
                  {kpi.value.toLocaleString()}
                </Text>
                <Text style={styles.kpiLabel}>{kpi.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Minor Protection Notice */}
        {player.isMinor ? (
          <View style={styles.minorBanner}>
            <Shield size={15} color="#38BDF8" />
            <Text style={styles.minorBannerText}>
              Minor Protection Active: Contact details and exact age are automatically hidden on public youth profiles.
            </Text>
          </View>
        ) : null}

        {followError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{followError}</Text>
          </View>
        ) : null}

        {/* Primary Action Row: Follow + Profile (with text) */}
        <View style={styles.actionRow}>
          {isOwnCard ? (
            <Pressable
              onPress={() => router.push('/my-player-id')}
              style={[styles.primaryBtn, { flex: 1 }]}
            >
              <ShieldCheck size={15} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>
                {tr('Manage Player ID', 'प्लेयर ID प्रबंधित करें')}
              </Text>
            </Pressable>
          ) : player.userId ? (
            <Pressable
              disabled={followBusy}
              onPress={() => void handleToggleFollow()}
              style={[
                followStatus === 'ACCEPTED'
                  ? styles.followingBtn
                  : followStatus === 'PENDING'
                  ? styles.pendingBtn
                  : styles.primaryBtn,
                { flex: 1 },
              ]}
            >
              {followStatus === 'ACCEPTED' ? (
                <Check size={15} color={COLORS.emerald} />
              ) : (
                <UserPlus size={15} color={followStatus === 'PENDING' ? COLORS.amber : COLORS.white} />
              )}
              <Text
                style={[
                  styles.primaryBtnText,
                  followStatus === 'ACCEPTED' && { color: COLORS.emerald },
                  followStatus === 'PENDING' && { color: COLORS.amber },
                ]}
                numberOfLines={1}
              >
                {followStatus === 'ACCEPTED'
                  ? tr('Following', 'फ़ॉलोइंग')
                  : followStatus === 'PENDING'
                  ? tr('Requested', 'अनुरोध भेजा')
                  : tr('Follow', 'फ़ॉलो करें')}
                {followersCount > 0 ? ` (${followersCount})` : ''}
              </Text>
            </Pressable>
          ) : null}

          {player.userId ? (
            <Pressable
              onPress={() =>
                router.push(
                  `/users/${encodeURIComponent(
                    isOwnCard
                      ? user?.username || String(player.userId)
                      : String(player.userId)
                  )}` as never
                )
              }
              style={[styles.profileBtn, { flex: 1 }]}
            >
              <User size={15} color={COLORS.textPrimary} />
              <Text style={styles.shareBtnText} numberOfLines={1}>
                {tr('Profile', 'प्रोफ़ाइल')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Secondary Action Row: Share, Chat, Invite, QR (single row, icon-only) */}
        <View style={[styles.actionRow, { marginTop: -4 }]}>
          <Pressable
            onPress={() => void handleShare()}
            style={styles.iconActionBtn}
            accessibilityRole="button"
            accessibilityLabel={tr('Share', 'शेयर')}
          >
            <Share2 size={18} color={COLORS.textPrimary} />
          </Pressable>

          {!isOwnCard && player.userId ? (
            <Pressable
              disabled={chatBusy}
              onPress={() => void handleStartChat()}
              style={[styles.iconActionBtn, chatBusy && { opacity: 0.7 }]}
              accessibilityRole="button"
              accessibilityLabel={tr('Chat', 'चैट')}
            >
              {chatBusy ? (
                <ActivityIndicator size="small" color={COLORS.brand} />
              ) : (
                <MessageCircle size={18} color={COLORS.brand} />
              )}
            </Pressable>
          ) : null}

          {!isOwnCard ? (
            <Pressable
              onPress={() => {
                if (!user) {
                  router.push('/login');
                  return;
                }
                setInviteOpen(true);
              }}
              style={styles.iconActionBtn}
              accessibilityRole="button"
              accessibilityLabel={tr('Invite', 'आमंत्रित')}
            >
              <Users size={18} color={COLORS.emerald} />
            </Pressable>
          ) : null}

          {player.uniquePlayerId ? (
            <Pressable
              onPress={() => setQrOpen(true)}
              style={styles.iconActionBtn}
              accessibilityRole="button"
              accessibilityLabel={tr('QR Code', 'QR कोड')}
            >
              <QrCode size={18} color={COLORS.textPrimary} />
            </Pressable>
          ) : null}
        </View>

        {player.userId ? (
          <StoryHighlightsRow
            userId={player.userId}
            isOwner={isOwnCard}
            onAddNew={isOwnCard ? () => router.push('/story-settings' as never) : undefined}
          />
        ) : null}

        {/* Tabs with smooth auto-scroll */}
        <ScrollView
          ref={tabScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabRow}
          onLayout={(e) => {
            tabScrollWidthRef.current = e.nativeEvent.layout.width;
          }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onLayout={(e) => {
                  const { x, width } = e.nativeEvent.layout;
                  tabLayoutsRef.current[tab.id] = { x, width };
                }}
                onPress={() => {
                  setActiveTab(tab.id);
                  scrollTabIntoView(tab.id);
                }}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* TAB: OVERVIEW */}
        {activeTab === 'overview' ? (
          <View style={{ gap: 12 }}>
            {/* Player Details */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <User size={16} color={COLORS.brand} />
                <Text style={styles.cardTitle}>
                  {tr('Player Details', 'खिलाड़ी का विवरण')}
                </Text>
              </View>
              <DetailRow
                label="Playing Role"
                value={
                  primarySport?.playingRole ||
                  primarySport?.playingPosition ||
                  primarySport?.primaryRole ||
                  'Athlete'
                }
              />
              <DetailRow label="Primary Sport" value={primarySport?.sportName || '—'} />
              {primarySport?.battingStyle ? (
                <DetailRow label="Batting Style" value={primarySport.battingStyle} />
              ) : null}
              {primarySport?.bowlingStyle ? (
                <DetailRow label="Bowling Style" value={primarySport.bowlingStyle} />
              ) : null}
              {primarySport?.preferredFoot ? (
                <DetailRow label="Preferred Foot" value={primarySport.preferredFoot} />
              ) : null}
              {primarySport?.experienceLevel ? (
                <DetailRow label="Experience" value={primarySport.experienceLevel} />
              ) : null}
              {locationText ? <DetailRow label="Location" value={locationText} /> : null}
              {player.email ? (
                <DetailRow
                  label="Email"
                  value={player.email}
                  icon={<Mail size={12} color={COLORS.textMuted} />}
                />
              ) : null}
              {player.mobileNumber ? (
                <DetailRow
                  label="Phone"
                  value={player.mobileNumber}
                  icon={<Phone size={12} color={COLORS.textMuted} />}
                />
              ) : null}
            </View>

            {/* Career Stats Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Sparkles size={16} color={COLORS.brand} />
                <Text style={styles.cardTitle}>Career Stats</Text>
              </View>

              {sportFilterOptions.length > 1 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {['ALL', ...sportFilterOptions].map((opt) => {
                    const active = careerFilter === opt;
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => setCareerFilter(opt)}
                        style={[styles.filterChip, active && styles.filterChipActive]}
                      >
                        <Text
                          style={[
                            styles.filterChipText,
                            active && styles.filterChipTextActive,
                          ]}
                        >
                          {opt === 'ALL' ? 'Auto' : opt}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              {effectiveCareerSport.includes('kabaddi') ? (
                <View style={{ gap: 8 }}>
                  <View style={styles.threeGrid}>
                    <MiniStat label="Raid Pts" value={cardStats.kabaddi.raidPoints} />
                    <MiniStat label="Tackle Pts" value={cardStats.kabaddi.tacklePoints} />
                    <MiniStat label="Matches" value={cardStats.kabaddi.matches} />
                  </View>
                  <Text style={styles.inlineStats}>
                    Total {cardStats.kabaddi.totalPoints} · Bonus {cardStats.kabaddi.bonusPoints} · Super Raids {cardStats.kabaddi.superRaids} · Super Tackles {cardStats.kabaddi.superTackles}
                  </Text>
                </View>
              ) : effectiveCareerSport.includes('football') ? (
                <View style={{ gap: 8 }}>
                  <View style={styles.threeGrid}>
                    <MiniStat label="Goals" value={cardStats.football.goals} />
                    <MiniStat label="Assists" value={cardStats.football.assists} />
                    <MiniStat label="Matches" value={cardStats.football.matches} />
                  </View>
                  <Text style={styles.inlineStats}>
                    Saves {cardStats.football.saves} · Yellow {cardStats.football.yellowCards} · Red {cardStats.football.redCards}
                  </Text>
                </View>
              ) : effectiveCareerSport.includes('volleyball') ? (
                <View style={{ gap: 8 }}>
                  <View style={styles.threeGrid}>
                    <MiniStat label="Attack" value={cardStats.volleyball.attackPoints} />
                    <MiniStat label="Block" value={cardStats.volleyball.blockPoints} />
                    <MiniStat label="Matches" value={cardStats.volleyball.matches} />
                  </View>
                  <Text style={styles.inlineStats}>
                    Serve Aces {cardStats.volleyball.serveAces}
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  <View style={styles.threeGrid}>
                    <MiniStat label="Runs" value={cardStats.cricket.runs} />
                    <MiniStat label="Wickets" value={cardStats.cricket.wickets} />
                    <MiniStat
                      label="Matches"
                      value={cardStats.cricket.matches || cardStats.summary.matchesCount}
                    />
                  </View>
                  <Text style={styles.inlineStats}>
                    Bat Avg {cardStats.cricket.battingAverage} · SR {cardStats.cricket.strikeRate} · HS {cardStats.cricket.highestScore}
                  </Text>
                  <Text style={styles.inlineStats}>
                    Bowl Avg {cardStats.cricket.bowlingAverage} · Econ {cardStats.cricket.economy} · BBI {cardStats.cricket.bestBowling}
                  </Text>
                </View>
              )}
            </View>

            {/* Skill Reels Showcase */}
            <View style={styles.card}>
              <View style={styles.sectionLinkRow}>
                <View style={styles.cardHeader}>
                  <Film size={16} color={COLORS.brand} />
                  <Text style={styles.cardTitle}>
                    Skill Reels{showcaseReels.length ? ` (${showcaseReels.length})` : ''}
                  </Text>
                </View>
                <Pressable onPress={() => router.push('/(tabs)/reels')} hitSlop={8}>
                  <Text style={styles.linkText}>Explore →</Text>
                </Pressable>
              </View>
              {reelsQuery.isPending ? (
                <ActivityIndicator size="small" color={COLORS.brand} />
              ) : showcaseReels.length === 0 ? (
                <Text style={styles.emptyText}>No skill highlight reels uploaded yet.</Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {showcaseReels.map((reel) => {
                    const thumb = resolveApiMediaUrl(reel.thumbnailUrl);
                    return (
                      <Pressable
                        key={reel.id}
                        onPress={() => router.push('/(tabs)/reels')}
                        style={styles.reelTile}
                      >
                        {thumb ? (
                          <Image
                            source={{ uri: thumb }}
                            style={styles.reelImg}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.reelPlaceholder}>
                            <Film size={20} color={COLORS.textMuted} />
                          </View>
                        )}
                        <View style={styles.reelCaptionBox}>
                          <Text style={styles.reelCaption} numberOfLines={1}>
                            {reel.sportType || 'Reel'}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </View>
        ) : null}

        {/* TAB: STATS */}
        {activeTab === 'stats' ? (
          <View style={{ gap: 12 }}>
            {sports.map((sp, i) => (
              <View key={`${sp.sportName}-${i}`} style={styles.card}>
                <View style={styles.sectionLinkRow}>
                  <Text style={styles.cardTitle}>{sp.sportName}</Text>
                  {sp.jerseyNumber ? (
                    <View style={styles.jerseyChipDark}>
                      <Text style={styles.jerseyChipDarkText}>#{sp.jerseyNumber}</Text>
                    </View>
                  ) : null}
                </View>
                {sp.playingRole || sp.primaryRole ? (
                  <DetailRow label="Role" value={sp.playingRole || sp.primaryRole || ''} />
                ) : null}
                {sp.playingPosition ? (
                  <DetailRow label="Position" value={sp.playingPosition} />
                ) : null}
                {sp.battingStyle ? (
                  <DetailRow label="Batting" value={sp.battingStyle} />
                ) : null}
                {sp.bowlingStyle ? (
                  <DetailRow label="Bowling" value={sp.bowlingStyle} />
                ) : null}
                {sp.preferredFoot ? (
                  <DetailRow label="Foot" value={sp.preferredFoot} />
                ) : null}
                {sp.experienceLevel ? (
                  <DetailRow label="Experience" value={sp.experienceLevel} />
                ) : null}
              </View>
            ))}

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <BarChart3 size={16} color={COLORS.brand} />
                <Text style={styles.cardTitle}>Career Totals</Text>
              </View>
              <Text style={styles.inlineStats}>
                Cricket: {cardStats.cricket.matches}M · {cardStats.cricket.runs} runs (Avg{' '}
                {cardStats.cricket.battingAverage}, SR {cardStats.cricket.strikeRate}, HS{' '}
                {cardStats.cricket.highestScore}) · {cardStats.cricket.wickets} wkts (BBI{' '}
                {cardStats.cricket.bestBowling}) · {cardStats.cricket.catches} catches
              </Text>
              {cardStats.kabaddi.matches > 0 ? (
                <Text style={styles.inlineStats}>
                  Kabaddi: {cardStats.kabaddi.matches}M · {cardStats.kabaddi.raidPoints} Raid ·{' '}
                  {cardStats.kabaddi.tacklePoints} Tackle · {cardStats.kabaddi.superRaids} Super
                  Raids
                </Text>
              ) : null}
              {cardStats.football.matches > 0 ? (
                <Text style={styles.inlineStats}>
                  Football: {cardStats.football.matches}M · {cardStats.football.goals} Goals ·{' '}
                  {cardStats.football.assists} Assists · {cardStats.football.saves} Saves
                </Text>
              ) : null}
              {cardStats.volleyball.matches > 0 ? (
                <Text style={styles.inlineStats}>
                  Volleyball: {cardStats.volleyball.matches}M ·{' '}
                  {cardStats.volleyball.attackPoints} Attack ·{' '}
                  {cardStats.volleyball.blockPoints} Block · {cardStats.volleyball.serveAces} Aces
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* TAB: MATCHES */}
        {activeTab === 'matches' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Match History ({cardStats.matchHistory.length})
            </Text>
            {cardStats.matchHistory.length === 0 ? (
              <Text style={styles.emptyText}>No recorded match performances yet.</Text>
            ) : (
              cardStats.matchHistory.map((m) => (
                <Pressable
                  key={m.matchId}
                  onPress={() => router.push(`/match/${m.matchId}`)}
                  style={styles.listRow}
                >
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={styles.nameLine}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {m.matchTitle || `${m.teamAName || 'Team A'} vs ${m.teamBName || 'Team B'}`}
                      </Text>
                      {m.isMvp ? (
                        <View style={styles.mvpTag}>
                          <Text style={styles.mvpTagText}>★ MVP</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.rowMeta} numberOfLines={1}>
                      {[m.sportType, m.tournamentName, formatShortDate(m.matchDate)]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <Text style={styles.perfText} numberOfLines={1}>
                    {m.performanceSummary || m.status || ''}
                  </Text>
                </Pressable>
              ))
            )}
          </View>
        ) : null}

        {/* TAB: TOURNAMENTS */}
        {activeTab === 'tournaments' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Tournaments ({cardStats.tournaments.length})
            </Text>
            {cardStats.tournaments.length === 0 ? (
              <Text style={styles.emptyText}>No tournament participations recorded yet.</Text>
            ) : (
              cardStats.tournaments.map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => router.push(`/tournament/${t.id}`)}
                  style={styles.listRow}
                >
                  <TeamAvatar name={t.name} logoUrl={t.logoUrl} size={40} />
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {t.name}
                    </Text>
                    <Text style={styles.rowMeta} numberOfLines={1}>
                      {[t.sportType, t.teamName ? `Team: ${t.teamName}` : '', t.location]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={COLORS.textMuted} />
                </Pressable>
              ))
            )}
          </View>
        ) : null}

        {/* TAB: ACADEMIES */}
        {activeTab === 'academies' ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <GraduationCap size={16} color={COLORS.brand} />
              <Text style={styles.cardTitle}>
                Academy Affiliations ({linkedAcademies.length})
              </Text>
            </View>
            {linkedAcademies.length === 0 ? (
              <Text style={styles.emptyText}>No academy affiliations linked yet.</Text>
            ) : (
              linkedAcademies.map((ac) => (
                <Pressable
                  key={ac.id}
                  onPress={() => router.push(`/academies/${encodeURIComponent(ac.id)}`)}
                  style={styles.listRow}
                >
                  <View style={styles.iconBox}>
                    <Building2 size={16} color={COLORS.brand} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={styles.nameLine}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {ac.name}
                      </Text>
                      {ac.isVerified !== false ? (
                        <CheckCircle2 size={14} color={COLORS.emerald} />
                      ) : null}
                    </View>
                    <Text style={styles.rowMeta} numberOfLines={1}>
                      {[ac.city, ac.state].filter(Boolean).join(', ')}
                      {ac.joinedAt ? ` · Joined ${formatShortDate(ac.joinedAt)}` : ''}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={COLORS.textMuted} />
                </Pressable>
              ))
            )}
          </View>
        ) : null}

        {/* TAB: ACHIEVEMENTS */}
        {activeTab === 'achievements' ? (
          <View style={{ gap: 12 }}>
            {(() => {
              const milestones = derivePlayerMilestones({
                verified: Boolean(player.uniquePlayerId),
                matchesCount: cardStats.summary.matchesCount,
                tournamentsCount: cardStats.summary.tournamentsCount,
                mvpAwards: (cardStats.summary as { mvpAwards?: number }).mvpAwards,
                runs: cardStats.cricket.runs || cardStats.summary.runs,
                wickets: cardStats.cricket.wickets || cardStats.summary.wickets,
                goals: cardStats.football.goals,
                raidPoints: cardStats.kabaddi.raidPoints,
                achievementsCount: verifiedAchievements.length,
              });
              if (milestones.length === 0) return null;
              return (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Award size={16} color={COLORS.amber} />
                    <Text style={styles.cardTitle}>
                      {tr('Earned Milestones', 'अर्जित माइलस्टोन')} ({milestones.length})
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {milestones.map((b) => (
                      <View
                        key={b.id}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 7,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: 'rgba(245, 158, 11, 0.35)',
                          backgroundColor: 'rgba(245, 158, 11, 0.1)',
                          minWidth: '46%',
                          flexGrow: 1,
                        }}
                      >
                        <Text style={{ color: '#FDE68A', fontSize: 12, fontWeight: '700' }}>
                          {b.label}
                        </Text>
                        <Text style={{ color: '#94A3B8', fontSize: 10, marginTop: 2 }}>
                          {b.detail}
                        </Text>
                        {isOwnCard ? (
                          <Pressable
                            onPress={async () => {
                              triggerLightHaptic();
                              try {
                                await communityApi.createHuddle({
                                  mediaType: 'text',
                                  textCard: {
                                    text: `🏆 ${b.label}\n${b.detail}\n— ${player.fullName}`,
                                    bgStyle: 'ember',
                                  },
                                  caption: `${player.fullName} unlocked ${b.label}!`,
                                  privacy: 'public',
                                });
                                showToast(
                                  tr('Milestone shared to your Story!', 'माइलस्टोन आपकी स्टोरी पर शेयर हुआ!'),
                                  'success'
                                );
                              } catch (err) {
                                showToast(
                                  extractApiError(err, tr('Could not share milestone.', 'शेयर नहीं हो सका।')),
                                  'error'
                                );
                              }
                            }}
                            style={{
                              marginTop: 6,
                              alignSelf: 'flex-start',
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 6,
                              backgroundColor: '#FF6B00',
                            }}
                          >
                            <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
                              + {tr('Add to Story', 'स्टोरी में जोड़ें')}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    ))}
                  </View>
                </View>
              );
            })()}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Medal size={16} color={COLORS.brand} />
                <Text style={styles.cardTitle}>
                  Verified Achievements ({verifiedAchievements.length})
                </Text>
              </View>
            {verifiedAchievements.length === 0 ? (
              <Text style={styles.emptyText}>No verified achievements published yet.</Text>
            ) : (
              verifiedAchievements.map((ach) => (
                <View key={ach.id} style={styles.achCard}>
                  <View style={styles.sectionLinkRow}>
                    <View style={styles.levelPill}>
                      <Award size={11} color={COLORS.amber} />
                      <Text style={styles.levelPillText}>{ach.level || 'Achievement'}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <CheckCircle2 size={12} color={COLORS.emerald} />
                      <Text style={styles.achYear}>{ach.year}</Text>
                    </View>
                  </View>
                  <Text style={styles.rowTitle}>{ach.title}</Text>
                  <Text style={styles.rowMeta}>
                    {[ach.sportName, ach.organizationOrTournament].filter(Boolean).join(' · ')}
                  </Text>
                  {ach.description ? (
                    <Text style={styles.achDesc}>{ach.description}</Text>
                  ) : null}
                </View>
              ))
            )}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <InvitePlayerToTeamModal
        visible={inviteOpen}
        playerName={player.fullName}
        targetUserId={player.userId}
        uniquePlayerId={player.uniquePlayerId}
        onClose={() => setInviteOpen(false)}
      />

      <PlayerQrCardModal
        visible={qrOpen}
        playerName={player.fullName}
        uniquePlayerId={player.uniquePlayerId}
        sport={primarySport?.sportName}
        isVerified={isVerified}
        shareUrl={
          SHARE_ORIGIN && player.uniquePlayerId
            ? `${SHARE_ORIGIN}/players/${encodeURIComponent(player.uniquePlayerId)}`
            : ''
        }
        onClose={() => setQrOpen(false)}
      />
    </SafeAreaView>
  );
}

function DetailRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  const styles = useScreenStyles();
  return (
    <View style={styles.detailRow}>
      <View style={styles.metaItem}>
        {icon}
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <Text style={styles.detailValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  const styles = useScreenStyles();
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniStatVal}>{Number(value || 0).toLocaleString()}</Text>
      <Text style={styles.miniStatLabel}>{label}</Text>
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 30 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  mutedText: { color: COLORS.textMuted, fontSize: 13 },
  errorTitle: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  errorDesc: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center' },

  idCard: {
    backgroundColor: '#042F21',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.38)',
    padding: 15,
    gap: 13,
  },
  idTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  eyebrow: { color: COLORS.amber, fontSize: 10.5, fontWeight: '800', letterSpacing: 1 },
  roleSubtitle: { color: '#ECFDF5', fontSize: 12.5, fontWeight: '700', marginTop: 1 },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartBtnActive: {
    backgroundColor: 'rgba(244,63,94,0.24)',
    borderColor: 'rgba(251,113,133,0.55)',
  },
  idBodyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 13 },
  avatarFrame: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2.5,
    borderColor: 'rgba(52,211,153,0.85)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(6,78,59,0.6)',
  },
  idCodePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(6,58,39,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.5)',
  },
  idCodePillCopied: {
    backgroundColor: 'rgba(16,185,129,0.22)',
    borderColor: '#34D399',
  },
  idCodeText: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  playerName: { color: COLORS.white, fontSize: 20, fontWeight: '800' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  sportPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(5,55,38,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(110,231,183,0.35)',
  },
  sportPillText: { color: COLORS.white, fontSize: 10.5, fontWeight: '700' },
  jerseyPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  jerseyPillText: {
    color: COLORS.amber,
    fontSize: 10.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  availPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(110,231,183,0.45)',
  },
  availPillText: { color: '#D1FAE5', fontSize: 10, fontWeight: '700' },
  metaStack: { gap: 2, marginTop: 2 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: '#D1FAE5', fontSize: 11.5 },

  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiTile: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(7,13,26,0.55)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 2,
  },
  kpiVal: { fontSize: 19, fontWeight: '800' },
  kpiLabel: { color: '#CBD5E1', fontSize: 11, fontWeight: '600' },

  minorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    borderRadius: 12,
    padding: 11,
  },
  minorBannerText: { flex: 1, color: '#BAE6FD', fontSize: 11.5, lineHeight: 16 },
  errorBanner: {
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 10,
    padding: 10,
  },
  errorBannerText: { color: '#FECACA', fontSize: 12 },

  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  followingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  pendingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 13.5, fontWeight: '800' },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 12,
  },
  profileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  iconActionBtn: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
  },
  shareBtnText: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '700' },

  tabRow: { gap: 7, paddingVertical: 2 },
  tabPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPillActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  tabText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: COLORS.white },

  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  cardTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800' },
  sectionLinkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkText: { color: COLORS.brand, fontSize: 12, fontWeight: '800' },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  detailLabel: { color: COLORS.textMuted, fontSize: 12.5 },
  detailValue: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
  },

  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.brandSoft, borderColor: COLORS.brand },
  filterChipText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700' },
  filterChipTextActive: { color: COLORS.brand },

  threeGrid: { flexDirection: 'row', gap: 8 },
  miniStat: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  miniStatVal: { color: COLORS.textPrimary, fontSize: 17, fontWeight: '800' },
  miniStatLabel: { color: COLORS.textMuted, fontSize: 10.5, fontWeight: '600' },
  inlineStats: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 18 },
  emptyText: { color: COLORS.textMuted, fontSize: 12.5, paddingVertical: 6 },

  reelTile: {
    width: 96,
    height: 150,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reelImg: { width: '100%', height: '100%' },
  reelPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  reelCaptionBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 6,
    paddingVertical: 5,
    backgroundColor: 'rgba(0,0,0,0.68)',
  },
  reelCaption: { color: COLORS.white, fontSize: 10, fontWeight: '700' },

  jerseyChipDark: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  jerseyChipDarkText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '700' },
  rowMeta: { color: COLORS.textMuted, fontSize: 11.5 },
  perfText: { color: COLORS.brand, fontSize: 11.5, fontWeight: '800', maxWidth: 110 },
  mvpTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: 'rgba(245,158,11,0.18)',
  },
  mvpTagText: { color: COLORS.amber, fontSize: 10, fontWeight: '800' },

  achCard: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.32)',
    borderRadius: 12,
    padding: 12,
    gap: 5,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(245,158,11,0.16)',
  },
  levelPillText: { color: COLORS.amber, fontSize: 10.5, fontWeight: '800' },
  achYear: { color: COLORS.emerald, fontSize: 11, fontWeight: '800' },
  achDesc: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
});

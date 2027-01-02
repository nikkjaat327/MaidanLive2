import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Clapperboard,
  Clock,
  Flag,
  Grid3X3,
  Link2,
  Lock,
  MapPin,
  MoreVertical,
  Play,
  Share2,
  UserCheck,
  UserMinus,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useToast } from '../../src/context/ToastContext';
import { extractApiError, resolveApiMediaUrl } from '../../src/api/client';
import { getSocketClient, retainCommunityRoom } from '../../src/socket/client';
import {
  communityApi,
  REPORT_REASONS,
  type HuddleGroup,
  type HuddleItem,
  type PublicUserProfile,
  type SocialPostData,
} from '../../src/services/communityApi';
import { reelsApi } from '../../src/services/reelsApi';
import { type ReelItem } from '../../src/types/models';
import { StoryHighlightsRow } from '../../src/components/community/StoryHighlightsRow';
import { MediaLightboxModal } from '../../src/components/community/MediaLightboxModal';
import { HuddleStoryViewerModal } from '../../src/components/community/HuddleStoryViewerModal';
import { AvatarActionSheet } from '../../src/components/profile/AvatarActionSheet';
import { FollowListModal } from '../../src/components/profile/FollowListModal';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import {
  useThemedColors,
  type LegacyThemedColors,
} from '../../src/theme/themedPalette';
import { openLocationInMaps } from '../../src/utils/mapLink';
import { triggerLightHaptic } from '../../src/utils/haptics';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '')
  .trim()
  .replace(/\/+$/, '');

const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_GAP = 2;
const GRID_TILE_SIZE = Math.floor((SCREEN_WIDTH - GRID_GAP * 2) / 3);
const COVER_HEIGHT = 148;
const AVATAR_RING_SIZE = 90;

function formatCompactCount(value: number | undefined): string {
  const n = Math.max(0, Number(value || 0));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function UserProfileScreen() {
  const { COLORS } = useThemedColors();
  const { isDark, colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const identifier = typeof id === 'string' ? id.trim() : '';
  const { user: currentUser, refreshProfile } = useAuth();

  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [posts, setPosts] = useState<SocialPostData[]>([]);
  const [skills, setSkills] = useState<ReelItem[]>([]);
  const [activeHuddleGroup, setActiveHuddleGroup] = useState<HuddleGroup | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [redirectingSelf, setRedirectingSelf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlightsRefreshKey, setHighlightsRefreshKey] = useState(0);

  const [tab, setTab] = useState<'posts' | 'skills'>('posts');
  const [followBusy, setFollowBusy] = useState(false);
  const [unfollowOpen, setUnfollowOpen] = useState(false);
  const [cancelRequestOpen, setCancelRequestOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [listMode, setListMode] = useState<'followers' | 'following' | null>(
    null
  );

  // Fullscreen photo / Huddle viewer state
  const [avatarSheetOpen, setAvatarSheetOpen] = useState(false);
  const [huddleViewerOpen, setHuddleViewerOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    caption?: string;
  } | null>(null);

  // Report modal
  const [reportTarget, setReportTarget] = useState<{
    type: 'user' | 'post';
    id: string;
    label: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const notify = useCallback(
    (msg: string, type: 'ok' | 'err' = 'ok') => {
      showToast(msg, type, 2600);
    },
    [showToast]
  );

  const loadHuddleForUser = useCallback(async (targetUserId: string) => {
    try {
      const res = await communityApi.listHuddles();
      const match =
        (res.groups || []).find(
          (g) =>
            g.author?.id === targetUserId &&
            Array.isArray(g.items) &&
            g.items.length > 0
        ) || null;
      setActiveHuddleGroup(match);
    } catch {
      setActiveHuddleGroup(null);
    }
  }, []);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!identifier) {
        setLoading(false);
        setError(tr('Profile could not be found.', 'प्रोफ़ाइल नहीं मिली।'));
        return;
      }
      if (isRefresh) {
        setRefreshing(true);
        setHighlightsRefreshKey((k) => k + 1);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const fetched = await communityApi.getPublicProfile(identifier);

        // Unified Community Profile: own profile ALWAYS opens the main unified Profile screen
        if (fetched.isSelf) {
          setRedirectingSelf(true);
          router.replace('/(tabs)/profile' as never);
          return;
        }

        setProfile(fetched);

        if (
          fetched.canViewContent &&
          !fetched.hasBlockedMe &&
          !fetched.isBlockedByMe &&
          fetched.id
        ) {
          const [postsRes, reelsRes, huddlesRes] = await Promise.allSettled([
            communityApi.listPosts({ authorId: fetched.id, limit: 36 }),
            reelsApi.listReels({ authorId: fetched.id, limit: 36 }),
            communityApi.listHuddles(),
          ]);

          setPosts(
            postsRes.status === 'fulfilled' ? postsRes.value.posts || [] : []
          );
          setSkills(
            reelsRes.status === 'fulfilled' ? reelsRes.value.reels || [] : []
          );
          if (huddlesRes.status === 'fulfilled') {
            const match =
              (huddlesRes.value.groups || []).find(
                (g) =>
                  g.author?.id === fetched.id &&
                  Array.isArray(g.items) &&
                  g.items.length > 0
              ) || null;
            setActiveHuddleGroup(match);
          } else {
            setActiveHuddleGroup(null);
          }
        } else {
          setPosts([]);
          setSkills([]);
          setActiveHuddleGroup(null);
        }
      } catch (err) {
        setError(
          extractApiError(
            err,
            tr('Profile could not be found.', 'प्रोफ़ाइल नहीं मिली।')
          )
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [identifier, tr]
  );

  useEffect(() => {
    setTab('posts');
    setRedirectingSelf(false);
    void loadData(false);
  }, [loadData]);

  // Real-time community follow updates
  useEffect(() => retainCommunityRoom(), []);

  useEffect(() => {
    const socket = getSocketClient();
    const onFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
      following?: boolean;
      targetFollowersCount?: number;
      followerFollowingCount?: number;
    }) => {
      if (!payload) return;
      const targetId = payload.targetUserId || payload.followingUserId || '';
      const followerId = payload.followerUserId || '';
      const nextStatus: 'NONE' | 'PENDING' | 'ACCEPTED' =
        payload.followStatus || (payload.following ? 'ACCEPTED' : 'NONE');
      const isAccepted = nextStatus === 'ACCEPTED';

      setProfile((prev) => {
        if (!prev) return prev;
        let next = prev;
        if (targetId === prev.id) {
          const updatedCount =
            typeof payload.targetFollowersCount === 'number'
              ? payload.targetFollowersCount
              : prev.followersCount;
          if (currentUser && followerId === currentUser.id) {
            next = {
              ...next,
              followStatus: nextStatus,
              isMutual: isAccepted && next.followsMe,
              followersCount: updatedCount,
            };
          } else {
            next = { ...next, followersCount: updatedCount };
          }
        }
        if (followerId === prev.id) {
          const updatedFollowingCount =
            typeof payload.followerFollowingCount === 'number'
              ? payload.followerFollowingCount
              : prev.followingCount;
          if (currentUser && targetId === currentUser.id) {
            next = {
              ...next,
              followsMe: isAccepted,
              isMutual: next.followStatus === 'ACCEPTED' && isAccepted,
              followingCount: updatedFollowingCount,
            };
          } else {
            next = { ...next, followingCount: updatedFollowingCount };
          }
        }
        return next;
      });
    };

    socket.on('community:follow-changed', onFollowChanged);
    return () => {
      socket.off('community:follow-changed', onFollowChanged);
    };
  }, [currentUser]);

  const handleFollowToggle = async (skipConfirm = false) => {
    if (!profile) return;
    if (!currentUser) {
      router.push('/login');
      return;
    }
    if (!skipConfirm && profile.followStatus === 'ACCEPTED') {
      void Haptics.selectionAsync();
      setUnfollowOpen(true);
      return;
    }
    if (!skipConfirm && profile.followStatus === 'PENDING') {
      void Haptics.selectionAsync();
      setCancelRequestOpen(true);
      return;
    }
    const mode: 'follow' | 'unfollow' | 'cancel' =
      profile.followStatus === 'ACCEPTED'
        ? 'unfollow'
        : profile.followStatus === 'PENDING'
          ? 'cancel'
          : 'follow';
    setUnfollowOpen(false);
    setCancelRequestOpen(false);
    setFollowBusy(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await communityApi.toggleFollowUser(profile.id, mode);
      const isFollowingNow = res.followStatus === 'ACCEPTED';
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              followStatus: res.followStatus,
              followsMe: res.followsMe ?? prev.followsMe,
              isMutual: res.isMutual ?? false,
              followersCount: res.followersCount,
            }
          : prev
      );
      void refreshProfile();
      if (isFollowingNow && !profile.canViewContent) {
        void loadData(true);
      }
      if (res.followStatus === 'NONE') {
        void Haptics.selectionAsync();
        notify(
          mode === 'cancel'
            ? tr('Follow request cancelled.', 'फ़ॉलो अनुरोध रद्द किया गया।')
            : tr(
                `Unfollowed ${profile.username ? `@${profile.username}` : profile.name}.`,
                `${profile.username ? `@${profile.username}` : profile.name} को अनफ़ॉलो किया।`
              )
        );
      } else if (res.followStatus === 'PENDING') {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
        notify(tr('Follow request sent.', 'फ़ॉलो अनुरोध भेजा गया।'));
      } else {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
        notify(
          tr(
            `Following ${profile.username ? `@${profile.username}` : profile.name}.`,
            `${profile.username ? `@${profile.username}` : profile.name} को फ़ॉलो किया।`
          )
        );
      }
    } catch (err) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      notify(
        extractApiError(err, 'Unable to update follow status.'),
        'err'
      );
    } finally {
      setFollowBusy(false);
    }
  };

  const handleMuteToggle = async () => {
    if (!profile || !currentUser) return;
    setMenuOpen(false);
    try {
      const res = await communityApi.toggleMuteUser(profile.id);
      setProfile((prev) => (prev ? { ...prev, isMutedByMe: res.muted } : prev));
      notify(
        res.muted
          ? tr('Updates muted.', 'अपडेट म्यूट किए गए।')
          : tr('Updates unmuted.', 'अपडेट अनम्यूट किए गए।')
      );
    } catch (err) {
      notify(extractApiError(err, 'Failed to update mute setting.'), 'err');
    }
  };

  const handleBlockToggle = async () => {
    if (!profile || !currentUser) return;
    setMenuOpen(false);
    try {
      const res = await communityApi.toggleBlockUser(profile.id);
      notify(
        res.blocked
          ? tr('User blocked.', 'यूज़र ब्लॉक किया गया।')
          : tr('User unblocked.', 'यूज़र अनब्लॉक किया गया।')
      );
      void loadData(true);
    } catch (err) {
      notify(extractApiError(err, 'Failed to update block setting.'), 'err');
    }
  };

  const handleShareProfile = async () => {
    if (!profile) return;
    triggerLightHaptic();
    const handle = profile.username || profile.id;
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/u/${handle}` : '';
    try {
      await Share.share({
        title: `${profile.name} on MaidanLive`,
        message: url
          ? `Follow ${profile.name} on MaidanLive\n${url}`
          : `Follow ${profile.name} on MaidanLive`,
      });
    } catch {}
  };

  const handleShareHuddle = async (_group: HuddleGroup, huddle: HuddleItem) => {
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/updates` : '';
    try {
      await Share.share({
        title: `${profile?.name || 'MaidanLive'} Huddle`,
        message:
          [huddle.caption, url].filter(Boolean).join('\n') ||
          'MaidanLive Huddle',
      });
    } catch {}
  };

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    if (!currentUser) {
      setReportTarget(null);
      router.push('/login');
      return;
    }
    setReportBusy(true);
    try {
      await communityApi.submitContentReport({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportTarget(null);
      setReportDetails('');
      notify(
        tr(
          'Report submitted. Thank you for helping keep MaidanLive safe.',
          'रिपोर्ट सबमिट की गई। धन्यवाद।'
        )
      );
    } catch (err) {
      notify(extractApiError(err, 'Could not submit report.'), 'err');
    } finally {
      setReportBusy(false);
    }
  };

  const openSkillVideo = (reel: ReelItem) => {
    triggerLightHaptic();
    const rid = String(reel?.id || '').trim();
    const creatorId = String(profile?.id || reel?.authorUserId || '').trim();
    if (rid) {
      router.push({
        pathname: '/skills/[id]',
        params: creatorId ? { id: rid, authorId: creatorId } : { id: rid },
      } as never);
    } else {
      router.push('/(tabs)/reels' as never);
    }
  };

  if (loading || redirectingSelf) {
    return (
      <SafeAreaView
        style={[styles.center, { backgroundColor: colors.bg }]}
        edges={['top']}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="small" color={colors.brand} />
      </SafeAreaView>
    );
  }

  if (error || !profile) {
    return (
      <SafeAreaView
        style={[styles.center, { backgroundColor: colors.bg }]}
        edges={['top']}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <View
          style={[
            styles.errorCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            {error || tr('Member Not Found', 'सदस्य नहीं मिला')}
          </Text>
          <Pressable
            onPress={() => void loadData(false)}
            style={[styles.retryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.retryBtnText}>{tr('Retry', 'पुनः प्रयास')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isBlocked = Boolean(profile.hasBlockedMe || profile.isBlockedByMe);
  const canInspectMedia = Boolean(profile.canViewContent && !isBlocked);
  const coverUri = profile.coverPhotoUrl
    ? resolveApiMediaUrl(profile.coverPhotoUrl) || profile.coverPhotoUrl
    : '';
  const avatarUri = profile.avatarUrl
    ? resolveApiMediaUrl(profile.avatarUrl) || profile.avatarUrl
    : '';
  const displaySport =
    profile.favoriteSport ||
    profile.linkedPlayerProfile?.sportType ||
    profile.teams?.[0]?.sportType ||
    '';
  const postsCount = Math.max(profile.postsCount || 0, posts.length);
  const isVerified = Boolean(profile.linkedPlayerProfile?.uniquePlayerId);

  const handleTapCover = () => {
    if (!coverUri) return;
    triggerLightHaptic();
    if (!canInspectMedia) {
      notify(
        profile.isPrivateProfile
          ? tr('This account is private.', 'यह अकाउंट प्राइवेट है।')
          : tr('Profile unavailable.', 'प्रोफ़ाइल उपलब्ध नहीं है।'),
        'err'
      );
      return;
    }
    setLightboxState({
      images: [coverUri],
      caption: `${profile.name} · ${tr('Cover Photo', 'कवर फ़ोटो')}`,
    });
  };

  const handleTapAvatar = () => {
    triggerLightHaptic();
    if (!canInspectMedia) {
      notify(
        profile.isPrivateProfile
          ? tr('This account is private.', 'यह अकाउंट प्राइवेट है।')
          : tr('Profile unavailable.', 'प्रोफ़ाइल उपलब्ध नहीं है।'),
        'err'
      );
      return;
    }
    if (activeHuddleGroup) {
      setAvatarSheetOpen(true);
      return;
    }
    if (avatarUri) {
      setLightboxState({
        images: [avatarUri],
        caption: profile.name,
      });
    } else {
      notify(
        tr(
          'No profile picture uploaded yet.',
          'अभी कोई प्रोफ़ाइल फ़ोटो नहीं लगी है।'
        )
      );
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={['top']}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* UNIFIED TOP BAR */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.bg,
            borderBottomColor: isDark
              ? 'rgba(255,255,255,0.06)'
              : colors.border,
          },
        ]}
      >
        <View style={styles.topBarLeft}>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              if (router.canGoBack()) {
                router.back();
              } else {
                router.push('/updates' as never);
              }
            }}
            style={styles.topIconBtn}
            hitSlop={8}
            accessibilityLabel={tr('Back', 'वापस')}
          >
            <ArrowLeft size={22} color={colors.text} strokeWidth={2.2} />
          </Pressable>
          <View style={styles.topUsernameRow}>
            <Text
              style={[styles.topUsername, { color: colors.text }]}
              numberOfLines={1}
            >
              {profile.username || profile.name}
            </Text>
            {isVerified ? <BadgeCheck size={17} color="#0095F6" /> : null}
            {profile.isPrivateProfile ? (
              <Lock size={14} color={colors.muted} />
            ) : null}
          </View>
        </View>

        <View style={styles.topBarRight}>
          {currentUser && !profile.hasBlockedMe ? (
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setMenuOpen(true);
              }}
              style={styles.topIconBtn}
              hitSlop={8}
              accessibilityLabel={tr('More options', 'और विकल्प')}
            >
              <MoreVertical size={22} color={colors.text} strokeWidth={2.2} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={colors.brand}
            colors={[colors.brand]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {/* COVER PHOTO BANNER */}
        <Pressable
          onPress={handleTapCover}
          disabled={!coverUri}
          style={[
            styles.coverBanner,
            { backgroundColor: isDark ? '#0F172A' : '#E2E8F0' },
          ]}
          accessibilityLabel={tr('Cover photo', 'कवर फ़ोटो')}
        >
          {coverUri && canInspectMedia ? (
            <Image
              source={{ uri: coverUri }}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.coverFallback,
                { backgroundColor: isDark ? '#111827' : '#CBD5E1' },
              ]}
            >
              <Svg
                width={SCREEN_WIDTH}
                height={COVER_HEIGHT}
                style={StyleSheet.absoluteFill}
              >
                <Defs>
                  <LinearGradient
                    id="userCoverGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <Stop
                      offset="0%"
                      stopColor={isDark ? '#1E293B' : '#CBD5E1'}
                    />
                    <Stop
                      offset="60%"
                      stopColor={isDark ? '#0F172A' : '#E2E8F0'}
                    />
                    <Stop
                      offset="100%"
                      stopColor={isDark ? '#431407' : '#FED7AA'}
                    />
                  </LinearGradient>
                </Defs>
                <Circle
                  cx={SCREEN_WIDTH * 0.85}
                  cy={COVER_HEIGHT * 0.25}
                  r={120}
                  fill="url(#userCoverGrad)"
                  opacity={0.45}
                />
              </Svg>
            </View>
          )}
          <View style={styles.coverScrim} />
        </Pressable>

        {/* AVATAR (with active Huddle ring) + 3 STATS */}
        <View style={styles.profileTopSection}>
          <View style={styles.avatarAndStatsRow}>
            <Pressable
              onPress={handleTapAvatar}
              style={[
                styles.avatarRingWrap,
                styles.avatarOverlap,
                { backgroundColor: colors.bg },
              ]}
              accessibilityLabel={tr('Profile picture', 'प्रोफ़ाइल फ़ोटो')}
            >
              {activeHuddleGroup && canInspectMedia ? (
                <Svg
                  width={AVATAR_RING_SIZE}
                  height={AVATAR_RING_SIZE}
                  style={StyleSheet.absoluteFill}
                >
                  <Defs>
                    <LinearGradient
                      id="userRingGrad"
                      x1="0%"
                      y1="100%"
                      x2="100%"
                      y2="0%"
                    >
                      <Stop offset="0%" stopColor="#FF9E00" />
                      <Stop offset="45%" stopColor="#FF3D00" />
                      <Stop offset="78%" stopColor="#EC4899" />
                      <Stop offset="100%" stopColor="#8B5CF6" />
                    </LinearGradient>
                  </Defs>
                  <Circle
                    cx={AVATAR_RING_SIZE / 2}
                    cy={AVATAR_RING_SIZE / 2}
                    r={AVATAR_RING_SIZE / 2 - 2.5}
                    stroke="url(#userRingGrad)"
                    strokeWidth={3}
                    fill="none"
                  />
                </Svg>
              ) : (
                <View
                  style={[
                    styles.subtleAvatarRing,
                    {
                      borderColor: isDark
                        ? 'rgba(255,255,255,0.18)'
                        : colors.borderStrong,
                    },
                  ]}
                />
              )}
              <View
                style={[
                  styles.avatarInnerBorder,
                  { backgroundColor: colors.bg },
                ]}
              >
                <TeamAvatar
                  name={profile.name}
                  logoUrl={profile.avatarUrl}
                  size={76}
                />
              </View>
            </Pressable>

            <View style={styles.statsRow}>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setTab('posts');
                }}
                style={styles.statCol}
              >
                <Text style={[styles.statNum, { color: colors.text }]}>
                  {formatCompactCount(postsCount)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textBody }]}>
                  {tr('Posts', 'पोस्ट')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (!canInspectMedia) return;
                  triggerLightHaptic();
                  setListMode('followers');
                }}
                style={styles.statCol}
              >
                <Text style={[styles.statNum, { color: colors.text }]}>
                  {formatCompactCount(profile.followersCount)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textBody }]}>
                  {tr('Followers', 'फ़ॉलोअर्स')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (!canInspectMedia) return;
                  triggerLightHaptic();
                  setListMode('following');
                }}
                style={styles.statCol}
              >
                <Text style={[styles.statNum, { color: colors.text }]}>
                  {formatCompactCount(profile.followingCount)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textBody }]}>
                  {tr('Following', 'फ़ॉलोइंग')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* IDENTITY / BIO BLOCK */}
          <View style={styles.bioBlock}>
            <View style={styles.nameInlineRow}>
              <Text style={[styles.fullName, { color: colors.text }]}>
                {profile.name}
              </Text>
              {profile.isMutual ? (
                <View
                  style={[
                    styles.relationChip,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16,185,129,0.16)'
                        : 'rgba(16,185,129,0.12)',
                    },
                  ]}
                >
                  <Text style={styles.relationChipEmerald}>
                    {tr('Mutual', 'म्यूचुअल')}
                  </Text>
                </View>
              ) : profile.followsMe ? (
                <View
                  style={[
                    styles.relationChip,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.08)'
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.relationChipMuted,
                      { color: colors.textBody },
                    ]}
                  >
                    {tr('Follows you', 'आपको फ़ॉलो करते हैं')}
                  </Text>
                </View>
              ) : null}
            </View>
            {profile.bio ? (
              <Text style={[styles.bioText, { color: colors.textBody }]}>
                {profile.bio}
              </Text>
            ) : null}
            {displaySport || profile.city ? (
              <View style={styles.metaInlineRow}>
                {displaySport ? (
                  <Text style={[styles.metaAccent, { color: colors.brand }]}>
                    {displaySport}
                  </Text>
                ) : null}
                {displaySport && profile.city ? (
                  <Text style={[styles.metaDot, { color: colors.muted }]}>
                    ·
                  </Text>
                ) : null}
                {profile.city ? (
                  <Pressable
                    onPress={() => void openLocationInMaps(profile.city)}
                    style={styles.cityRow}
                  >
                    <MapPin size={12} color={colors.muted} />
                    <Text style={[styles.metaMuted, { color: colors.muted }]}>
                      {profile.city}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            {profile.linkedPlayerProfile?.uniquePlayerId ? (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  if (profile.linkedPlayerProfile?.id) {
                    router.push(
                      `/verified-player/${encodeURIComponent(profile.linkedPlayerProfile.id)}` as never
                    );
                  }
                }}
                style={styles.linkRow}
              >
                <Link2 size={13} color="#38BDF8" />
                <Text style={styles.linkText}>
                  {profile.linkedPlayerProfile.uniquePlayerId}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* ACTION BUTTONS ROW: Follow | Message | Share icon-only */}
          {!profile.hasBlockedMe ? (
            <View style={styles.actionsRow}>
              {profile.isBlockedByMe ? (
                <Pressable
                  onPress={() => void handleBlockToggle()}
                  style={({ pressed }) => [
                    styles.secondaryActionBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.10)'
                        : colors.surfaceMuted,
                      borderColor: isDark
                        ? 'rgba(255,255,255,0.12)'
                        : colors.border,
                    },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text
                    style={[
                      styles.secondaryActionText,
                      { color: colors.text },
                    ]}
                  >
                    {tr('Unblock', 'अनब्लॉक')}
                  </Text>
                </Pressable>
              ) : (
                <>
                  <Pressable
                    disabled={followBusy}
                    onPress={() => void handleFollowToggle(false)}
                    style={({ pressed }) => [
                      profile.followStatus === 'ACCEPTED'
                        ? [
                            styles.secondaryActionBtn,
                            {
                              backgroundColor: isDark
                                ? 'rgba(255,255,255,0.10)'
                                : colors.surfaceMuted,
                              borderColor: isDark
                                ? 'rgba(255,255,255,0.12)'
                                : colors.border,
                            },
                          ]
                        : profile.followStatus === 'PENDING'
                          ? [
                              styles.secondaryActionBtn,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(245,158,11,0.16)'
                                  : 'rgba(245,158,11,0.12)',
                                borderColor: 'rgba(245,158,11,0.35)',
                              },
                            ]
                          : [
                              styles.primaryActionBtn,
                              { backgroundColor: '#0095F6' },
                            ],
                      followBusy && { opacity: 0.6 },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    {profile.followStatus === 'ACCEPTED' ? (
                      <View style={styles.btnInnerRow}>
                        <UserCheck size={14} color="#10B981" />
                        <Text
                          style={[
                            styles.secondaryActionText,
                            { color: colors.text },
                          ]}
                        >
                          {tr('Following', 'फ़ॉलोइंग')}
                        </Text>
                      </View>
                    ) : profile.followStatus === 'PENDING' ? (
                      <View style={styles.btnInnerRow}>
                        <Clock size={14} color="#F59E0B" />
                        <Text
                          style={[
                            styles.secondaryActionText,
                            { color: '#F59E0B' },
                          ]}
                        >
                          {tr('Requested', 'अनुरोधित')}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.btnInnerRow}>
                        <UserPlus size={14} color="#FFFFFF" />
                        <Text style={styles.primaryActionText}>
                          {profile.followsMe
                            ? tr('Follow Back', 'फ़ॉलो बैक')
                            : tr('Follow', 'फ़ॉलो')}
                        </Text>
                      </View>
                    )}
                  </Pressable>

                  {currentUser ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        router.push(
                          `/messages?userId=${encodeURIComponent(profile.id)}` as never
                        );
                      }}
                      style={({ pressed }) => [
                        styles.secondaryActionBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255,255,255,0.10)'
                            : colors.surfaceMuted,
                          borderColor: isDark
                            ? 'rgba(255,255,255,0.12)'
                            : colors.border,
                        },
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.secondaryActionText,
                          { color: colors.text },
                        ]}
                      >
                        {tr('Message', 'मैसेज')}
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={() => void handleShareProfile()}
                    style={({ pressed }) => [
                      styles.iconSquareBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.10)'
                          : colors.surfaceMuted,
                        borderColor: isDark
                          ? 'rgba(255,255,255,0.12)'
                          : colors.border,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                    accessibilityLabel={tr(
                      'Share Profile',
                      'प्रोफ़ाइल शेयर करें'
                    )}
                  >
                    <Share2 size={18} color={colors.text} strokeWidth={2} />
                  </Pressable>
                </>
              )}
            </View>
          ) : null}

          {/* TEAMS CHIPS (real data if any) */}
          {canInspectMedia && profile.teams && profile.teams.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.teamsRow}
            >
              {profile.teams.map((tm) => (
                <Pressable
                  key={tm.id}
                  onPress={() => {
                    triggerLightHaptic();
                    router.push(`/teams/${encodeURIComponent(tm.id)}` as never);
                  }}
                  style={[
                    styles.teamChip,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.06)'
                        : colors.surfaceMuted,
                      borderColor: isDark
                        ? 'rgba(255,255,255,0.10)'
                        : colors.border,
                    },
                  ]}
                >
                  <TeamAvatar name={tm.name} logoUrl={tm.logoUrl} size={22} />
                  <Text
                    style={[styles.teamChipText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {tm.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>

        {/* STORY HIGHLIGHTS (real backend highlights) */}
        {canInspectMedia ? (
          <View style={styles.highlightsWrap}>
            <StoryHighlightsRow
              userId={profile.id}
              isOwner={false}
              refreshKey={highlightsRefreshKey}
            />
          </View>
        ) : (
          <View style={{ height: 12 }} />
        )}

        {/* BLOCKED / PRIVATE GATES */}
        {profile.hasBlockedMe ? (
          <View
            style={[
              styles.gateCard,
              {
                borderTopColor: isDark
                  ? 'rgba(255,255,255,0.08)'
                  : colors.border,
              },
            ]}
          >
            <Ban size={30} color={colors.muted} />
            <Text style={[styles.gateTitle, { color: colors.text }]}>
              {tr('Profile unavailable', 'प्रोफ़ाइल उपलब्ध नहीं है')}
            </Text>
            <Text style={[styles.gateDesc, { color: colors.muted }]}>
              {tr(
                'You cannot view this profile or its content.',
                'आप यह प्रोफ़ाइल या इसका कंटेंट नहीं देख सकते।'
              )}
            </Text>
          </View>
        ) : profile.isBlockedByMe ? (
          <View
            style={[
              styles.gateCard,
              {
                borderTopColor: isDark
                  ? 'rgba(255,255,255,0.08)'
                  : colors.border,
              },
            ]}
          >
            <Ban size={30} color="#EF4444" />
            <Text style={[styles.gateTitle, { color: colors.text }]}>
              {tr('You blocked this user', 'आपने इस यूज़र को ब्लॉक किया है')}
            </Text>
            <Text style={[styles.gateDesc, { color: colors.muted }]}>
              {tr(
                `Unblock ${profile.name} to view their posts, skills, and teams.`,
                `${profile.name} की पोस्ट और स्किल्स देखने के लिए अनब्लॉक करें।`
              )}
            </Text>
          </View>
        ) : !profile.canViewContent ? (
          <View
            style={[
              styles.gateCard,
              {
                borderTopColor: isDark
                  ? 'rgba(255,255,255,0.08)'
                  : colors.border,
              },
            ]}
          >
            <Lock size={30} color={colors.brand} />
            <Text style={[styles.gateTitle, { color: colors.text }]}>
              {tr('This account is private', 'यह अकाउंट प्राइवेट है')}
            </Text>
            <Text style={[styles.gateDesc, { color: colors.muted }]}>
              {tr(
                `Follow ${profile.username ? `@${profile.username}` : profile.name} to see their posts, skills, and profile photo.`,
                `${profile.username ? `@${profile.username}` : profile.name} की पोस्ट, स्किल्स और फ़ोटो देखने के लिए फ़ॉलो करें।`
              )}
            </Text>
          </View>
        ) : (
          <>
            {/* 2-TAB CONTENT SWITCHER: Posts | Skills */}
            <View
              style={[
                styles.gridTabBar,
                {
                  borderTopColor: isDark
                    ? 'rgba(255,255,255,0.08)'
                    : colors.border,
                  borderBottomColor: isDark
                    ? 'rgba(255,255,255,0.08)'
                    : colors.border,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setTab('posts');
                }}
                style={[
                  styles.gridTabBtn,
                  tab === 'posts' && {
                    borderBottomColor: colors.text,
                    borderBottomWidth: 2,
                  },
                ]}
                accessibilityLabel={tr('Posts', 'पोस्ट')}
              >
                <Grid3X3
                  size={21}
                  color={tab === 'posts' ? colors.text : colors.muted}
                  strokeWidth={tab === 'posts' ? 2.2 : 1.7}
                />
              </Pressable>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setTab('skills');
                }}
                style={[
                  styles.gridTabBtn,
                  tab === 'skills' && {
                    borderBottomColor: colors.text,
                    borderBottomWidth: 2,
                  },
                ]}
                accessibilityLabel={tr('Skills', 'स्किल्स')}
              >
                <Clapperboard
                  size={21}
                  color={tab === 'skills' ? colors.text : colors.muted}
                  strokeWidth={tab === 'skills' ? 2.2 : 1.7}
                />
              </Pressable>
            </View>

            {/* 3-COLUMN REAL DATA GRID */}
            {tab === 'posts' ? (
              posts.length === 0 ? (
                <View style={styles.gridEmpty}>
                  <Grid3X3 size={34} color={colors.muted} />
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    {tr('No posts yet', 'अभी कोई पोस्ट नहीं है')}
                  </Text>
                  <Text style={[styles.emptySub, { color: colors.muted }]}>
                    {tr(
                      `${profile.name} hasn't posted any updates yet.`,
                      `${profile.name} ने अभी कोई पोस्ट नहीं डाली है।`
                    )}
                  </Text>
                </View>
              ) : (
                <View style={styles.mediaGrid}>
                  {posts.map((post) => {
                    const media = Array.isArray(post.mediaItems)
                      ? post.mediaItems[0]
                      : undefined;
                    const rawThumb =
                      media?.thumbnailUrl ||
                      (media?.type === 'image' ? media?.url : '') ||
                      '';
                    const thumb = rawThumb
                      ? resolveApiMediaUrl(rawThumb) || rawThumb
                      : '';
                    const isVideo = media?.type === 'video';
                    return (
                      <Pressable
                        key={post.id}
                        onPress={() => {
                          triggerLightHaptic();
                          router.push(
                            `/updates/${encodeURIComponent(post.id)}` as never
                          );
                        }}
                        style={[
                          styles.gridTile,
                          {
                            backgroundColor: isDark
                              ? '#1E293B'
                              : colors.surfaceMuted,
                          },
                        ]}
                      >
                        {thumb ? (
                          <Image
                            source={{ uri: thumb }}
                            style={styles.gridImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.textTileFill}>
                            <Text
                              style={[
                                styles.textTileCaption,
                                { color: colors.textBody },
                              ]}
                              numberOfLines={4}
                            >
                              {post.caption || tr('Post', 'पोस्ट')}
                            </Text>
                          </View>
                        )}
                        {isVideo ? (
                          <View style={styles.videoCornerBadge}>
                            <Clapperboard size={14} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              )
            ) : skills.length === 0 ? (
              <View style={styles.gridEmpty}>
                <Clapperboard size={34} color={colors.muted} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {tr('No skills yet', 'अभी कोई स्किल वीडियो नहीं है')}
                </Text>
                <Text style={[styles.emptySub, { color: colors.muted }]}>
                  {tr(
                    `${profile.name} hasn't uploaded any skill videos yet.`,
                    `${profile.name} ने अभी कोई स्किल वीडियो अपलोड नहीं किया है।`
                  )}
                </Text>
              </View>
            ) : (
              <View style={styles.mediaGrid}>
                {skills.map((reel) => {
                  const thumb = reel.thumbnailUrl
                    ? resolveApiMediaUrl(reel.thumbnailUrl) || reel.thumbnailUrl
                    : '';
                  return (
                    <Pressable
                      key={reel.id}
                      onPress={() => openSkillVideo(reel)}
                      style={[
                        styles.gridTile,
                        {
                          backgroundColor: isDark
                            ? '#1E293B'
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      {thumb ? (
                        <Image
                          source={{ uri: thumb }}
                          style={styles.gridImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.textTileFill}>
                          <Play size={22} color={colors.muted} />
                        </View>
                      )}
                      <View style={styles.videoCornerBadge}>
                        <Clapperboard size={14} color="#FFFFFF" />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* AVATAR ACTION SHEET (View Profile Picture / View Huddle) */}
      <AvatarActionSheet
        visible={avatarSheetOpen}
        displayName={profile.name}
        hasProfilePhoto={Boolean(avatarUri)}
        onClose={() => setAvatarSheetOpen(false)}
        onViewPhoto={() => {
          if (avatarUri) {
            setLightboxState({
              images: [avatarUri],
              caption: profile.name,
            });
          }
        }}
        onViewHuddle={() => {
          if (activeHuddleGroup) {
            setHuddleViewerOpen(true);
          }
        }}
      />

      {/* FULLSCREEN LIGHTBOX (Cover Photo & Profile Picture) */}
      <MediaLightboxModal
        visible={Boolean(lightboxState)}
        images={lightboxState?.images || []}
        caption={lightboxState?.caption}
        onClose={() => setLightboxState(null)}
      />

      {/* ACTIVE HUDDLE VIEWER */}
      <HuddleStoryViewerModal
        visible={huddleViewerOpen}
        groups={activeHuddleGroup ? [activeHuddleGroup] : []}
        standaloneGroup={activeHuddleGroup}
        initialGroupIdx={null}
        currentUserId={currentUser?.id}
        isDark={isDark}
        onClose={() => setHuddleViewerOpen(false)}
        onDeleteHuddle={() => {}}
        onOpenViewers={() => {}}
        onShareHuddle={(g, h) => void handleShareHuddle(g, h)}
        onRefetchHuddles={() => void loadHuddleForUser(profile.id)}
        onNotice={(type, msg) => notify(msg, type)}
      />

      {/* FOLLOWERS / FOLLOWING MODAL */}
      <FollowListModal
        mode={listMode}
        userId={profile.id}
        currentUserId={currentUser?.id}
        isSelf={false}
        onClose={() => setListMode(null)}
      />

      {/* Unfollow confirmation */}
      <Modal
        visible={unfollowOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUnfollowOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setUnfollowOpen(false)}
        >
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: isDark ? '#111827' : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {}}
          >
            <Text style={[styles.sheetHeading, { color: colors.muted }]}>
              {tr(
                `Unfollow ${profile.username ? `@${profile.username}` : profile.name}?`,
                `${profile.username ? `@${profile.username}` : profile.name} को अनफ़ॉलो करें?`
              )}
            </Text>
            <Pressable
              onPress={() => void handleFollowToggle(true)}
              style={[styles.sheetRow, { borderBottomColor: colors.border }]}
            >
              <UserMinus size={18} color="#EF4444" />
              <Text style={[styles.sheetRowText, { color: '#EF4444' }]}>
                {tr('Unfollow', 'अनफ़ॉलो')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setUnfollowOpen(false)}
              style={[styles.sheetRow, { borderBottomWidth: 0 }]}
            >
              <Text style={[styles.sheetRowText, { color: colors.text }]}>
                {tr('Cancel', 'रद्द करें')}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Cancel Follow Request confirmation */}
      <Modal
        visible={cancelRequestOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelRequestOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setCancelRequestOpen(false)}
        >
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: isDark ? '#111827' : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {}}
          >
            <Text style={[styles.sheetHeading, { color: colors.muted }]}>
              {tr(
                `Cancel request to ${profile.username ? `@${profile.username}` : profile.name}?`,
                `${profile.username ? `@${profile.username}` : profile.name} को भेजा अनुरोध रद्द करें?`
              )}
            </Text>
            <Pressable
              onPress={() => void handleFollowToggle(true)}
              style={[styles.sheetRow, { borderBottomColor: colors.border }]}
            >
              <UserMinus size={18} color="#EF4444" />
              <Text style={[styles.sheetRowText, { color: '#EF4444' }]}>
                {tr('Cancel Request', 'अनुरोध रद्द करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setCancelRequestOpen(false)}
              style={[styles.sheetRow, { borderBottomWidth: 0 }]}
            >
              <Text style={[styles.sheetRowText, { color: colors.text }]}>
                {tr('Keep Request', 'अनुरोध रखें')}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* More Options Menu */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: isDark ? '#111827' : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {}}
          >
            <Pressable
              onPress={() => void handleMuteToggle()}
              style={[styles.sheetRow, { borderBottomColor: colors.border }]}
            >
              {profile.isMutedByMe ? (
                <Volume2 size={18} color="#10B981" />
              ) : (
                <VolumeX size={18} color={colors.muted} />
              )}
              <Text style={[styles.sheetRowText, { color: colors.text }]}>
                {profile.isMutedByMe
                  ? tr('Unmute Updates', 'अपडेट अनम्यूट करें')
                  : tr('Mute Updates', 'अपडेट म्यूट करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                setReportReason(REPORT_REASONS[0]);
                setReportDetails('');
                setReportTarget({
                  type: 'user',
                  id: profile.id,
                  label: tr(
                    `Report ${profile.name}`,
                    `${profile.name} को रिपोर्ट करें`
                  ),
                });
              }}
              style={[styles.sheetRow, { borderBottomColor: colors.border }]}
            >
              <Flag size={18} color="#F59E0B" />
              <Text style={[styles.sheetRowText, { color: colors.text }]}>
                {tr('Report User', 'यूज़र रिपोर्ट करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleBlockToggle()}
              style={[styles.sheetRow, { borderBottomWidth: 0 }]}
            >
              <Ban size={18} color="#EF4444" />
              <Text style={[styles.sheetRowText, { color: '#EF4444' }]}>
                {profile.isBlockedByMe
                  ? tr('Unblock User', 'यूज़र अनब्लॉक करें')
                  : tr('Block User', 'यूज़र ब्लॉक करें')}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Report Modal */}
      <Modal
        visible={Boolean(reportTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setReportTarget(null)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setReportTarget(null)}
        >
          <Pressable
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#111827' : colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {reportTarget?.label || tr('Submit Report', 'रिपोर्ट सबमिट करें')}
              </Text>
              <Pressable onPress={() => setReportTarget(null)} hitSlop={8}>
                <X size={19} color={colors.muted} />
              </Pressable>
            </View>
            <View style={styles.reasonList}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReportReason(r)}
                  style={[
                    styles.reasonChip,
                    {
                      borderColor:
                        reportReason === r ? colors.brand : colors.border,
                      backgroundColor:
                        reportReason === r
                          ? isDark
                            ? 'rgba(249,115,22,0.16)'
                            : 'rgba(249,115,22,0.10)'
                          : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.reasonText,
                      {
                        color:
                          reportReason === r ? colors.brand : colors.textBody,
                      },
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder={tr('Optional details...', 'अतिरिक्त जानकारी...')}
              placeholderTextColor={colors.muted}
              multiline
              style={[
                styles.reportInput,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.04)'
                    : colors.surfaceMuted,
                },
              ]}
            />
            <Pressable
              disabled={reportBusy}
              onPress={() => void handleSubmitReport()}
              style={[
                styles.retryBtn,
                { backgroundColor: COLORS.brand },
                reportBusy && { opacity: 0.6 },
              ]}
            >
              <Text style={styles.retryBtnText}>
                {reportBusy
                  ? tr('Submitting...', 'सबमिट हो रहा है...')
                  : tr('Submit Report', 'रिपोर्ट सबमिट करें')}
              </Text>
            </Pressable>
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

const createStyles = (_COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    container: { flex: 1 },
    scrollContent: { paddingBottom: 48 },

    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    topBarLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
      minWidth: 0,
    },
    topUsernameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      flex: 1,
      minWidth: 0,
    },
    topUsername: {
      fontSize: 19,
      fontWeight: '800',
      letterSpacing: -0.3,
      flexShrink: 1,
    },
    topBarRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    topIconBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
    },

    coverBanner: {
      width: '100%',
      height: COVER_HEIGHT,
      overflow: 'hidden',
    },
    coverImage: {
      width: '100%',
      height: '100%',
    },
    coverFallback: { flex: 1 },
    coverScrim: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.12)',
    },

    profileTopSection: {
      paddingHorizontal: 16,
      paddingTop: 4,
      gap: 12,
    },
    avatarAndStatsRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 16,
    },
    avatarRingWrap: {
      width: AVATAR_RING_SIZE,
      height: AVATAR_RING_SIZE,
      borderRadius: AVATAR_RING_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarOverlap: {
      marginTop: -38,
    },
    subtleAvatarRing: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: AVATAR_RING_SIZE / 2,
      borderWidth: 2,
    },
    avatarInnerBorder: {
      width: 82,
      height: 82,
      borderRadius: 41,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    statsRow: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingBottom: 6,
    },
    statCol: { alignItems: 'center', gap: 2 },
    statNum: {
      fontSize: 18,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    statLabel: { fontSize: 12.5, fontWeight: '500' },

    bioBlock: { gap: 3 },
    nameInlineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      flexWrap: 'wrap',
    },
    fullName: { fontSize: 14.5, fontWeight: '800' },
    relationChip: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    relationChipEmerald: {
      color: '#10B981',
      fontSize: 10.5,
      fontWeight: '700',
    },
    relationChipMuted: { fontSize: 10.5, fontWeight: '600' },
    bioText: { fontSize: 13.5, lineHeight: 19 },
    metaInlineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 2,
      flexWrap: 'wrap',
    },
    metaAccent: { fontSize: 12.5, fontWeight: '700' },
    metaDot: { fontSize: 12.5, fontWeight: '700' },
    cityRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    metaMuted: { fontSize: 12.5 },
    linkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 3,
      alignSelf: 'flex-start',
    },
    linkText: { color: '#38BDF8', fontSize: 13, fontWeight: '600' },

    actionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: 2,
    },
    btnInnerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    primaryActionBtn: {
      flex: 1,
      height: 36,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryActionText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },
    secondaryActionBtn: {
      flex: 1,
      height: 36,
      borderRadius: 9,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryActionText: { fontSize: 13.5, fontWeight: '700' },
    iconSquareBtn: {
      width: 38,
      height: 36,
      borderRadius: 9,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },

    teamsRow: {
      gap: 8,
      paddingTop: 2,
    },
    teamChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 10,
      borderWidth: StyleSheet.hairlineWidth,
      maxWidth: 170,
    },
    teamChipText: {
      fontSize: 12,
      fontWeight: '700',
      flexShrink: 1,
    },

    highlightsWrap: {
      paddingHorizontal: 14,
      paddingTop: 12,
      paddingBottom: 10,
    },

    gridTabBar: {
      flexDirection: 'row',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    gridTabBtn: {
      flex: 1,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },

    mediaGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: GRID_GAP,
      marginTop: GRID_GAP,
    },
    gridTile: {
      width: GRID_TILE_SIZE,
      height: GRID_TILE_SIZE,
      overflow: 'hidden',
    },
    gridImage: { width: '100%', height: '100%' },
    textTileFill: {
      flex: 1,
      padding: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textTileCaption: {
      fontSize: 11.5,
      lineHeight: 15,
      textAlign: 'center',
      fontWeight: '600',
    },
    videoCornerBadge: {
      position: 'absolute',
      top: 7,
      right: 7,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(0,0,0,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    gridEmpty: {
      paddingVertical: 48,
      paddingHorizontal: 28,
      alignItems: 'center',
      gap: 8,
    },
    emptyTitle: { fontSize: 15.5, fontWeight: '800', marginTop: 4 },
    emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 18 },

    gateCard: {
      paddingVertical: 48,
      paddingHorizontal: 28,
      alignItems: 'center',
      gap: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    gateTitle: { fontSize: 16, fontWeight: '800', marginTop: 4 },
    gateDesc: { fontSize: 13, textAlign: 'center', lineHeight: 19 },

    errorCard: {
      marginHorizontal: 24,
      padding: 20,
      borderRadius: 16,
      borderWidth: 1,
      alignItems: 'center',
      gap: 12,
    },
    errorTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
    retryBtn: {
      paddingHorizontal: 20,
      height: 40,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    retryBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },

    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.58)',
      justifyContent: 'flex-end',
    },
    sheet: {
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderWidth: 1,
      borderBottomWidth: 0,
      paddingHorizontal: 18,
      paddingTop: 14,
      paddingBottom: 28,
    },
    sheetHeading: {
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 8,
      textAlign: 'center',
    },
    sheetRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    sheetRowText: { fontSize: 15, fontWeight: '700' },

    modalCard: {
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderWidth: 1,
      borderBottomWidth: 0,
      padding: 18,
      paddingBottom: 28,
      gap: 12,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    modalTitle: { fontSize: 16, fontWeight: '800' },
    reasonList: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    reasonChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      borderWidth: 1,
    },
    reasonText: { fontSize: 12.5, fontWeight: '700' },
    reportInput: {
      minHeight: 74,
      borderRadius: 12,
      borderWidth: 1,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 13.5,
      textAlignVertical: 'top',
    },
  });

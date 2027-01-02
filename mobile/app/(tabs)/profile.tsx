import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Clapperboard,
  FileText,
  Film,
  GraduationCap,
  Grid3X3,
  HelpCircle,
  Link2,
  LogIn,
  MapPin,
  MoreVertical,
  Newspaper,
  Play,
  QrCode,
  Radio,
  Shield,
  Trophy,
  User,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react-native";
import { useAuth } from "../../src/context/AuthContext";
import { useTheme } from "../../src/context/ThemeContext";
import { useLanguage } from "../../src/context/LanguageContext";
import { useToast } from "../../src/context/ToastContext";
import {
  communityApi,
  type FollowRequestItem,
  type SocialPostData,
} from "../../src/services/communityApi";
import { reelsApi } from "../../src/services/reelsApi";
import { academiesApi } from "../../src/services/academiesApi";
import {
  playersApi,
  type MyPlayerSummary,
} from "../../src/services/playersApi";
import { teamsApi } from "../../src/services/teamsApi";
import { extractApiError, resolveApiMediaUrl } from "../../src/api/client";
import type { ReelItem } from "../../src/types/models";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../src/theme/themedPalette";
import { TeamAvatar } from "../../src/components/home/TeamAvatar";
import { EditProfileModal } from "../../src/components/profile/EditProfileModal";
import { SavedItemsModal } from "../../src/components/profile/SavedItemsModal";
import { ActiveSessionsModal } from "../../src/components/profile/ActiveSessionsModal";
import { TwoFactorModal } from "../../src/components/profile/TwoFactorModal";
import { FollowRequestsModal } from "../../src/components/profile/FollowRequestsModal";
import {
  ProfileInfoModal,
  type ProfileInfoDocKey,
} from "../../src/components/profile/ProfileInfoModal";
import { ProfileMenuDrawerModal } from "../../src/components/profile/ProfileMenuDrawerModal";
import { triggerLightHaptic } from "../../src/utils/haptics";

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || "")
  .trim()
  .replace(/\/+$/, "");

const SCREEN_WIDTH = Dimensions.get("window").width;
const GRID_GAP = 2;
const GRID_TILE_SIZE = Math.floor((SCREEN_WIDTH - GRID_GAP * 2) / 3);

type ContentTab = "posts" | "reels" | "saved";

function formatCompactCount(value: number | undefined): string {
  const n = Math.max(0, Number(value || 0));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

const HIGHLIGHT_SHORTCUTS: Array<{
  key: string;
  label: string;
  labelHi: string;
  color: string;
  route: string;
  Icon: typeof Radio;
}> = [
  {
    key: "live",
    label: "Live",
    labelHi: "लाइव",
    color: "#EF4444",
    route: "/(tabs)/live",
    Icon: Radio,
  },
  {
    key: "tournaments",
    label: "Tournaments",
    labelHi: "टूर्नामेंट",
    color: "#F59E0B",
    route: "/(tabs)/tournaments",
    Icon: Trophy,
  },
  {
    key: "highlights",
    label: "Highlights",
    labelHi: "हाइलाइट्स",
    color: "#F97316",
    route: "/replays",
    Icon: Clapperboard,
  },
  {
    key: "players",
    label: "Players",
    labelHi: "खिलाड़ी",
    color: "#FB923C",
    route: "/players",
    Icon: Users,
  },
  {
    key: "teams",
    label: "Teams",
    labelHi: "टीमें",
    color: "#F97316",
    route: "/teams",
    Icon: Shield,
  },
  {
    key: "academies",
    label: "Academies",
    labelHi: "एकेडमी",
    color: "#F59E0B",
    route: "/academies",
    Icon: GraduationCap,
  },
];

export default function ProfileTabScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { user, loading, logout, refreshProfile, setUser } = useAuth();
  const { isDark, colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [refreshing, setRefreshing] = useState(false);
  const [contentTab, setContentTab] = useState<ContentTab>("posts");

  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [followReqsOpen, setFollowReqsOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [infoDoc, setInfoDoc] = useState<ProfileInfoDocKey>(null);

  const [savedCount, setSavedCount] = useState(0);
  const [myTeamsCount, setMyTeamsCount] = useState(0);
  const [archivedTeams, setArchivedTeams] = useState<
    Array<{ id: string; name: string; sportType?: string }>
  >([]);
  const [deletedTeams, setDeletedTeams] = useState<
    Array<{
      id: string;
      name: string;
      sportType?: string;
      scheduledPermanentDeleteAt?: string | null;
    }>
  >([]);
  const [playerSummary, setPlayerSummary] = useState<MyPlayerSummary | null>(
    null,
  );
  const [academyOwnedCount, setAcademyOwnedCount] = useState(0);
  const [academyUnread, setAcademyUnread] = useState(0);
  const [followRequests, setFollowRequests] = useState<FollowRequestItem[]>([]);
  const [followReqBusy, setFollowReqBusy] = useState<
    Record<string, "ACCEPT" | "REJECT" | undefined>
  >({});
  const [blockedUsers, setBlockedUsers] = useState<
    Array<{
      id: string;
      name: string;
      username?: string;
      avatarUrl?: string;
    }>
  >([]);

  const [posts, setPosts] = useState<SocialPostData[]>([]);
  const [postsTotal, setPostsTotal] = useState(0);
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [savedPosts, setSavedPosts] = useState<SocialPostData[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [profileCounts, setProfileCounts] = useState<{
    posts: number;
    followers: number;
    following: number;
  }>({ posts: 0, followers: 0, following: 0 });

  const loadSummaries = useCallback(async () => {
    if (!user) return;
    setMediaLoading(true);
    try {
      const handle = user.username || user.id;
      const [
        publicRes,
        myPostsRes,
        myReelsRes,
        savedPostsRes,
        savedAcadRes,
        teamsRes,
        allTeamsRes,
        playerRes,
        acadRes,
        reqsRes,
        blockedRes,
      ] = await Promise.allSettled([
        communityApi.getPublicProfile(handle),
        communityApi.listPosts({ authorId: user.id, limit: 36 }),
        reelsApi.listReels({ authorId: user.id, limit: 36 }),
        communityApi.listPosts({ savedOnly: true, limit: 36 }),
        academiesApi.getMyBookmarks(),
        teamsApi.getMyTeams(),
        teamsApi.listTeams(),
        playersApi.getMyPlayerSummary(),
        academiesApi.getMySummary(),
        communityApi.listFollowRequests(),
        communityApi.listBlockedUsers(),
      ]);

      const fetchedPosts =
        myPostsRes.status === "fulfilled" ? myPostsRes.value.posts || [] : [];
      const fetchedPostsTotal =
        myPostsRes.status === "fulfilled"
          ? Number(myPostsRes.value.total || fetchedPosts.length)
          : 0;
      setPosts(fetchedPosts);
      setPostsTotal(fetchedPostsTotal);

      if (myReelsRes.status === "fulfilled") {
        setReels(myReelsRes.value.reels || []);
      }

      const fetchedSaved =
        savedPostsRes.status === "fulfilled"
          ? savedPostsRes.value.posts || []
          : [];
      setSavedPosts(fetchedSaved);
      const postSavedTotal =
        savedPostsRes.status === "fulfilled"
          ? Number(savedPostsRes.value.total || fetchedSaved.length)
          : 0;
      const acadSaved =
        savedAcadRes.status === "fulfilled" ? savedAcadRes.value.length : 0;
      const followedIds = new Set(user.followedTeamIds || []);
      const allTeamsList =
        allTeamsRes.status === "fulfilled" ? allTeamsRes.value || [] : [];
      const teamSaved = allTeamsList.filter((t) => followedIds.has(t.id)).length;
      setSavedCount(postSavedTotal + acadSaved + teamSaved);

      if (publicRes.status === "fulfilled" && publicRes.value) {
        setProfileCounts({
          posts: Number(publicRes.value.postsCount ?? fetchedPostsTotal),
          followers: Number(
            publicRes.value.followersCount ?? user.followersCount ?? 0,
          ),
          following: Number(
            publicRes.value.followingCount ?? user.followingCount ?? 0,
          ),
        });
      } else {
        setProfileCounts({
          posts: fetchedPostsTotal,
          followers: Number(user.followersCount || 0),
          following: Number(user.followingCount || 0),
        });
      }

      if (teamsRes.status === "fulfilled") {
        setMyTeamsCount(teamsRes.value.teams?.length || 0);
        setArchivedTeams(teamsRes.value.archivedTeams || []);
        setDeletedTeams(teamsRes.value.deletedTeams || []);
      }
      if (playerRes.status === "fulfilled") setPlayerSummary(playerRes.value);
      if (acadRes.status === "fulfilled") {
        setAcademyOwnedCount(acadRes.value.ownedCount || 0);
        setAcademyUnread(acadRes.value.unreadEnquiries || 0);
      }
      if (reqsRes.status === "fulfilled") setFollowRequests(reqsRes.value);
      if (blockedRes.status === "fulfilled") setBlockedUsers(blockedRes.value);
    } finally {
      setMediaLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadSummaries();
    }
  }, [user?.id, loadSummaries]);

  const onRefresh = useCallback(async () => {
    triggerLightHaptic();
    setRefreshing(true);
    try {
      await Promise.all([refreshProfile(), loadSummaries()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshProfile, loadSummaries]);

  const handleShareProfile = async () => {
    if (!user) return;
    triggerLightHaptic();
    const handle = user.username || user.id;
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/u/${handle}` : "";
    try {
      await Share.share({
        title: user.name,
        message: url
          ? `Follow ${user.name} on MaidanLive\n${url}`
          : `Follow ${user.name} on MaidanLive`,
      });
    } catch {}
  };

  const handleRespondFollowReq = async (
    followerUserId: string,
    action: "ACCEPT" | "REJECT",
  ) => {
    if (followReqBusy[followerUserId]) return;
    triggerLightHaptic();
    setFollowReqBusy((prev) => ({ ...prev, [followerUserId]: action }));
    try {
      await communityApi.respondFollowRequest(followerUserId, action);
      setFollowRequests((prev) =>
        prev.filter((r) => r.userId !== followerUserId),
      );
      if (action === "ACCEPT" && user) {
        setProfileCounts((prev) => ({
          ...prev,
          followers: prev.followers + 1,
        }));
        setUser({
          ...user,
          followersCount: Number(user.followersCount || 0) + 1,
        });
      }
      showToast(
        action === "ACCEPT"
          ? tr("Follow request accepted.", "फ़ॉलो अनुरोध स्वीकार किया गया।")
          : tr("Follow request rejected.", "फ़ॉलो अनुरोध अस्वीकार किया गया।"),
        "ok",
        3000,
      );
    } catch (err) {
      const status =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      if (status === 409 || status === 404) {
        setFollowRequests((prev) =>
          prev.filter((r) => r.userId !== followerUserId),
        );
      }
      showToast(
        extractApiError(err, "Could not update follow request."),
        "err",
        3800,
      );
    } finally {
      setFollowReqBusy((prev) => {
        const next = { ...prev };
        delete next[followerUserId];
        return next;
      });
    }
  };

  const openSkillVideo = (reel: ReelItem) => {
    triggerLightHaptic();
    const rid = String(reel?.id || "").trim();
    const creatorId = String(user?.id || reel?.authorUserId || "").trim();
    if (rid) {
      router.push({
        pathname: "/skills/[id]",
        params: creatorId ? { id: rid, authorId: creatorId } : { id: rid },
      } as never);
    } else {
      router.push("/(tabs)/reels" as never);
    }
  };

  const isVerified = Boolean(
    playerSummary?.hasVerificationBadge || user?.isVerifiedPlayer,
  );
  const menuHasAttention = followRequests.length > 0 || academyUnread > 0;
  const activeGridPosts = contentTab === "posts" ? posts : savedPosts;
  const avatarRingSize = 90;

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.center, { backgroundColor: colors.bg }]}
        edges={["top"]}
      >
        <ActivityIndicator size="small" color={colors.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={["top"]}
    >
      {user ? (
        <>
          {/* TOP BAR (matches attached Instagram-style header) */}
          <View
            style={[
              styles.topBar,
              {
                backgroundColor: colors.bg,
                borderBottomColor: isDark
                  ? "rgba(255,255,255,0.06)"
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
                    router.push("/(tabs)/" as never);
                  }
                }}
                style={styles.topIconBtn}
                hitSlop={8}
                accessibilityLabel={tr("Back", "वापस")}
              >
                <ArrowLeft size={22} color={colors.text} strokeWidth={2.2} />
              </Pressable>
              <View style={styles.topUsernameRow}>
                <Text
                  style={[styles.topUsername, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {user.username || user.name}
                </Text>
                {isVerified ? (
                  <BadgeCheck size={17} color="#0095F6" />
                ) : null}
              </View>
            </View>

            <View style={styles.topBarRight}>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  router.push("/notifications" as never);
                }}
                style={styles.topIconBtn}
                hitSlop={8}
                accessibilityLabel={tr("Notifications", "सूचनाएं")}
              >
                <Bell size={22} color={colors.text} strokeWidth={2} />
              </Pressable>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setMenuOpen(true);
                }}
                style={styles.topIconBtn}
                hitSlop={8}
                accessibilityLabel={tr("Profile menu", "प्रोफ़ाइल मेन्यू")}
              >
                <MoreVertical size={22} color={colors.text} strokeWidth={2.2} />
                {menuHasAttention ? <View style={styles.dotBadge} /> : null}
              </Pressable>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.brand}
                colors={[colors.brand]}
                progressBackgroundColor={colors.surface}
              />
            }
          >
            {/* AVATAR WITH GRADIENT RING + 3 STATS */}
            <View style={styles.profileTopSection}>
              <View style={styles.avatarAndStatsRow}>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    router.push(
                      `/users/${encodeURIComponent(user.username || user.id)}`,
                    );
                  }}
                  style={styles.avatarRingWrap}
                >
                  <Svg
                    width={avatarRingSize}
                    height={avatarRingSize}
                    style={StyleSheet.absoluteFill}
                  >
                    <Defs>
                      <LinearGradient
                        id="profileRingGrad"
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
                      cx={avatarRingSize / 2}
                      cy={avatarRingSize / 2}
                      r={avatarRingSize / 2 - 2.5}
                      stroke="url(#profileRingGrad)"
                      strokeWidth={3}
                      fill="none"
                    />
                  </Svg>
                  <View
                    style={[
                      styles.avatarInnerBorder,
                      { backgroundColor: colors.bg },
                    ]}
                  >
                    <TeamAvatar
                      name={user.name}
                      logoUrl={user.avatarUrl}
                      size={76}
                    />
                  </View>
                </Pressable>

                <View style={styles.statsRow}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setContentTab("posts");
                    }}
                    style={styles.statCol}
                  >
                    <Text style={[styles.statNum, { color: colors.text }]}>
                      {formatCompactCount(profileCounts.posts || postsTotal)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textBody }]}>
                      {tr("Posts", "पोस्ट")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push(
                        `/users/${encodeURIComponent(user.username || user.id)}`,
                      );
                    }}
                    style={styles.statCol}
                  >
                    <Text style={[styles.statNum, { color: colors.text }]}>
                      {formatCompactCount(profileCounts.followers)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textBody }]}>
                      {tr("Followers", "फ़ॉलोअर्स")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/following" as never);
                    }}
                    style={styles.statCol}
                  >
                    <Text style={[styles.statNum, { color: colors.text }]}>
                      {formatCompactCount(profileCounts.following)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textBody }]}>
                      {tr("Following", "फ़ॉलोइंग")}
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* IDENTITY / BIO BLOCK */}
              <View style={styles.bioBlock}>
                <Text style={[styles.fullName, { color: colors.text }]}>
                  {user.name}
                </Text>
                {user.bio ? (
                  <Text style={[styles.bioText, { color: colors.textBody }]}>
                    {user.bio}
                  </Text>
                ) : null}
                {user.city || user.favoriteSport ? (
                  <View style={styles.metaInlineRow}>
                    {user.favoriteSport ? (
                      <Text
                        style={[styles.metaAccent, { color: colors.brand }]}
                      >
                        {user.favoriteSport}
                      </Text>
                    ) : null}
                    {user.favoriteSport && user.city ? (
                      <Text style={[styles.metaDot, { color: colors.muted }]}>
                        ·
                      </Text>
                    ) : null}
                    {user.city ? (
                      <View style={styles.cityRow}>
                        <MapPin size={12} color={colors.muted} />
                        <Text
                          style={[styles.metaMuted, { color: colors.muted }]}
                        >
                          {user.city}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
                {playerSummary?.isApproved && playerSummary.uniquePlayerId ? (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/my-player-id" as never);
                    }}
                    style={styles.linkRow}
                  >
                    <Link2 size={13} color="#38BDF8" />
                    <Text style={styles.linkText}>
                      {playerSummary.uniquePlayerId}
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {/* ACTION BUTTONS ROW: Edit Profile | Share | Icon */}
              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setEditOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    { backgroundColor: "#0095F6" },
                    pressed && { opacity: 0.88 },
                  ]}
                >
                  <Text style={styles.primaryActionText}>
                    {tr("Edit Profile", "एडिट प्रोफ़ाइल")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleShareProfile()}
                  style={({ pressed }) => [
                    styles.secondaryActionBtn,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.10)"
                        : colors.surfaceMuted,
                      borderColor: isDark
                        ? "rgba(255,255,255,0.12)"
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
                    {tr("Share", "शेयर")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    if (playerSummary?.isApproved) {
                      router.push("/my-player-id" as never);
                    } else {
                      router.push(
                        `/users/${encodeURIComponent(user.username || user.id)}`,
                      );
                    }
                  }}
                  style={({ pressed }) => [
                    styles.iconSquareBtn,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.10)"
                        : colors.surfaceMuted,
                      borderColor: isDark
                        ? "rgba(255,255,255,0.12)"
                        : colors.border,
                    },
                    pressed && { opacity: 0.85 },
                  ]}
                  accessibilityLabel={
                    playerSummary?.isApproved
                      ? tr("My Player ID", "मेरी प्लेयर आईडी")
                      : tr("View Public Profile", "पब्लिक प्रोफ़ाइल देखें")
                  }
                >
                  {playerSummary?.isApproved ? (
                    <QrCode size={18} color={colors.text} strokeWidth={2} />
                  ) : (
                    <User size={18} color={colors.text} strokeWidth={2} />
                  )}
                </Pressable>
              </View>
            </View>

            {/* CIRCULAR HIGHLIGHTS / SHORTCUTS ROW */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.highlightsRow}
            >
              {HIGHLIGHT_SHORTCUTS.map(({ key, label, labelHi, color, route, Icon }) => (
                <Pressable
                  key={key}
                  onPress={() => {
                    triggerLightHaptic();
                    router.push(route as never);
                  }}
                  style={({ pressed }) => [
                    styles.highlightItem,
                    pressed && { opacity: 0.78 },
                  ]}
                >
                  <View
                    style={[
                      styles.highlightOuterRing,
                      {
                        borderColor: isDark
                          ? "rgba(255,255,255,0.22)"
                          : colors.borderStrong,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.highlightInnerCircle,
                        {
                          backgroundColor: isDark
                            ? "#111827"
                            : colors.surface,
                        },
                      ]}
                    >
                      <Icon size={22} color={color} strokeWidth={2.2} />
                    </View>
                  </View>
                  <Text
                    style={[styles.highlightLabel, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {tr(label, labelHi)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* 3-TAB CONTENT SWITCHER */}
            <View
              style={[
                styles.gridTabBar,
                {
                  borderTopColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : colors.border,
                  borderBottomColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : colors.border,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setContentTab("posts");
                }}
                style={[
                  styles.gridTabBtn,
                  contentTab === "posts" && {
                    borderBottomColor: colors.text,
                    borderBottomWidth: 2,
                  },
                ]}
                accessibilityLabel={tr("Posts", "पोस्ट")}
              >
                <Grid3X3
                  size={21}
                  color={contentTab === "posts" ? colors.text : colors.muted}
                  strokeWidth={contentTab === "posts" ? 2.2 : 1.7}
                />
              </Pressable>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setContentTab("reels");
                }}
                style={[
                  styles.gridTabBtn,
                  contentTab === "reels" && {
                    borderBottomColor: colors.text,
                    borderBottomWidth: 2,
                  },
                ]}
                accessibilityLabel={tr("Highlights & Reels", "रील्स")}
              >
                <Clapperboard
                  size={21}
                  color={contentTab === "reels" ? colors.text : colors.muted}
                  strokeWidth={contentTab === "reels" ? 2.2 : 1.7}
                />
              </Pressable>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setContentTab("saved");
                }}
                style={[
                  styles.gridTabBtn,
                  contentTab === "saved" && {
                    borderBottomColor: colors.text,
                    borderBottomWidth: 2,
                  },
                ]}
                accessibilityLabel={tr("Saved", "सेव किया गया")}
              >
                <Bookmark
                  size={21}
                  color={contentTab === "saved" ? colors.text : colors.muted}
                  strokeWidth={contentTab === "saved" ? 2.2 : 1.7}
                />
              </Pressable>
            </View>

            {/* 3-COLUMN MEDIA GRID */}
            {mediaLoading && posts.length === 0 && reels.length === 0 ? (
              <View style={styles.gridEmpty}>
                <ActivityIndicator size="small" color={colors.brand} />
              </View>
            ) : contentTab === "reels" ? (
              reels.length === 0 ? (
                <View style={styles.gridEmpty}>
                  <Clapperboard size={34} color={colors.muted} />
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    {tr("No Reels yet", "अभी कोई रील नहीं है")}
                  </Text>
                  <Text style={[styles.emptySub, { color: colors.muted }]}>
                    {tr(
                      "Share your best ground moments as skill reels.",
                      "मैदान के बेहतरीन पल स्किल रील के रूप में शेयर करें।",
                    )}
                  </Text>
                </View>
              ) : (
                <View style={styles.mediaGrid}>
                  {reels.map((reel) => {
                    const thumb = reel.thumbnailUrl
                      ? resolveApiMediaUrl(reel.thumbnailUrl) || reel.thumbnailUrl
                      : "";
                    return (
                      <Pressable
                        key={reel.id}
                        onPress={() => openSkillVideo(reel)}
                        style={[
                          styles.gridTile,
                          {
                            backgroundColor: isDark
                              ? "#1E293B"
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
              )
            ) : activeGridPosts.length === 0 ? (
              <View style={styles.gridEmpty}>
                {contentTab === "saved" ? (
                  <Bookmark size={34} color={colors.muted} />
                ) : (
                  <Grid3X3 size={34} color={colors.muted} />
                )}
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {contentTab === "saved"
                    ? tr("No saved posts yet", "अभी कोई सेव की गई पोस्ट नहीं है")
                    : tr("No posts yet", "अभी कोई पोस्ट नहीं है")}
                </Text>
                <Text style={[styles.emptySub, { color: colors.muted }]}>
                  {contentTab === "saved"
                    ? tr(
                        "Bookmark posts to view them quickly here.",
                        "जल्दी देखने के लिए पोस्ट बुकमार्क करें।",
                      )
                    : tr(
                        "Posts you publish in the community appear here.",
                        "कम्युनिटी में साझा की गई आपकी पोस्ट यहाँ दिखेंगी।",
                      )}
                </Text>
                {contentTab === "saved" && savedCount > 0 ? (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setSavedOpen(true);
                    }}
                    style={[
                      styles.emptyCtaBtn,
                      { backgroundColor: colors.brand },
                    ]}
                  >
                    <Text style={styles.emptyCtaText}>
                      {tr(
                        `View All Saved (${savedCount})`,
                        `सभी सेव देखें (${savedCount})`,
                      )}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={styles.mediaGrid}>
                {activeGridPosts.map((post) => {
                  const media = Array.isArray(post.mediaItems)
                    ? post.mediaItems[0]
                    : undefined;
                  const rawThumb =
                    media?.thumbnailUrl ||
                    (media?.type === "image" ? media?.url : "") ||
                    "";
                  const thumb = rawThumb
                    ? resolveApiMediaUrl(rawThumb) || rawThumb
                    : "";
                  const isVideo = media?.type === "video";
                  return (
                    <Pressable
                      key={post.id}
                      onPress={() => {
                        triggerLightHaptic();
                        router.push(
                          `/updates/${encodeURIComponent(post.id)}` as never,
                        );
                      }}
                      style={[
                        styles.gridTile,
                        {
                          backgroundColor: isDark
                            ? "#1E293B"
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
                            {post.caption || tr("Post", "पोस्ट")}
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
            )}
          </ScrollView>

          {/* THREE-DOT SETTINGS & MENU SHEET (holds all organized sections) */}
          <ProfileMenuDrawerModal
            visible={menuOpen}
            user={user}
            savedCount={savedCount}
            myTeamsCount={myTeamsCount}
            archivedTeams={archivedTeams}
            deletedTeams={deletedTeams}
            playerSummary={playerSummary}
            academyOwnedCount={academyOwnedCount}
            academyUnread={academyUnread}
            followRequests={followRequests}
            blockedUsers={blockedUsers}
            onClose={() => setMenuOpen(false)}
            onUserChange={(updated) => setUser(updated)}
            onBlockedUsersChange={(next) => setBlockedUsers(next)}
            onReloadSummaries={loadSummaries}
            onOpenSaved={() => setSavedOpen(true)}
            onOpenFollowRequests={() => setFollowReqsOpen(true)}
            onOpenSessions={() => setSessionsOpen(true)}
            onOpenTwoFactor={() => setTwoFactorOpen(true)}
            onOpenInfo={(doc) => setInfoDoc(doc)}
            onLogout={() => void logout()}
          />

          <EditProfileModal
            visible={editOpen}
            user={user}
            onClose={() => setEditOpen(false)}
            onSaved={(updated) => {
              setUser(updated);
              showToast(
                tr(
                  "Profile updated successfully.",
                  "प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।",
                ),
                "ok",
                2600,
              );
            }}
          />

          <SavedItemsModal
            visible={savedOpen}
            onClose={() => setSavedOpen(false)}
          />

          <FollowRequestsModal
            visible={followReqsOpen}
            requests={followRequests}
            busyMap={followReqBusy}
            onClose={() => setFollowReqsOpen(false)}
            onRespond={(id, action) => void handleRespondFollowReq(id, action)}
          />

          <ActiveSessionsModal
            visible={sessionsOpen}
            onClose={() => setSessionsOpen(false)}
            onSignedOutAll={() => void logout()}
          />

          <TwoFactorModal
            visible={twoFactorOpen}
            user={user}
            onClose={() => setTwoFactorOpen(false)}
            onUpdated={(updated) => setUser(updated)}
          />

          <ProfileInfoModal
            docKey={infoDoc}
            onClose={() => setInfoDoc(null)}
          />
        </>
      ) : (
        <ScrollView contentContainerStyle={styles.guestScroll}>
          <View style={styles.guestCard}>
            <Text style={styles.guestTitle}>
              {tr("Join MaidanLive", "MaidanLive से जुड़ें")}
            </Text>
            <Text style={styles.guestDesc}>
              {tr(
                "Sign in to manage your player ID, create teams or tournaments, follow athletes, chat, and upload highlights.",
                "अपनी प्लेयर आईडी प्रबंधित करने, टीम या टूर्नामेंट बनाने, खिलाड़ियों को फ़ॉलो करने, चैट और हाइलाइट्स अपलोड करने के लिए साइन इन करें।",
              )}
            </Text>
            <Pressable
              onPress={() => router.push("/login")}
              style={styles.primaryBtn}
            >
              <LogIn size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {tr("Sign In", "साइन इन")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/register")}
              style={styles.secondaryBtn}
            >
              <UserPlus size={16} color={COLORS.lightText} />
              <Text style={styles.secondaryBtnText}>
                {tr("Create Account", "अकाउंट बनाएं")}
              </Text>
            </Pressable>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>
              {tr("Explore", "एक्सप्लोर")}
            </Text>
            <GuestMenuLink
              icon={<Film size={17} color={COLORS.brand} />}
              label={tr("Replays & Highlights", "रीप्ले और हाइलाइट्स")}
              onPress={() => router.push("/replays")}
            />
            <GuestMenuLink
              icon={<CalendarDays size={17} color={COLORS.brand} />}
              label={tr("Match Calendar", "मैच कैलेंडर")}
              onPress={() => router.push("/calendar")}
            />
            <GuestMenuLink
              icon={<Award size={17} color={COLORS.brand} />}
              label={tr("Leaderboards", "लीडरबोर्ड")}
              onPress={() => router.push("/leaderboards")}
            />
            <GuestMenuLink
              icon={<Users size={17} color={COLORS.brand} />}
              label={tr("Teams & Clubs", "टीमें और क्लब")}
              onPress={() => router.push("/teams")}
            />
            <GuestMenuLink
              icon={<UserCheck size={17} color={COLORS.brand} />}
              label={tr("Players Directory", "खिलाड़ी डायरेक्टरी")}
              onPress={() => router.push("/players")}
            />
            <GuestMenuLink
              icon={<GraduationCap size={17} color={COLORS.indigoText} />}
              label={tr("Sports Academies", "स्पोर्ट्स एकेडमी")}
              onPress={() => router.push("/academies")}
            />
            <GuestMenuLink
              icon={<Newspaper size={17} color={COLORS.brand} />}
              label={tr("Community Updates", "कम्युनिटी अपडेट")}
              onPress={() => router.push("/updates")}
              last
            />
          </View>

          <View style={styles.guestFooter}>
            <Pressable
              onPress={() => setInfoDoc("help")}
              style={styles.footerLinkBtn}
            >
              <HelpCircle size={14} color={colors.muted} />
              <Text style={styles.footerLinkText}>
                {tr("Help & Support", "सहायता")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setInfoDoc("terms")}
              style={styles.footerLinkBtn}
            >
              <FileText size={14} color={colors.muted} />
              <Text style={styles.footerLinkText}>{tr("Terms", "शर्तें")}</Text>
            </Pressable>
            <Pressable
              onPress={() => setInfoDoc("privacy")}
              style={styles.footerLinkBtn}
            >
              <Shield size={14} color={colors.muted} />
              <Text style={styles.footerLinkText}>
                {tr("Privacy", "गोपनीयता")}
              </Text>
            </Pressable>
          </View>

          <ProfileInfoModal
            docKey={infoDoc}
            onClose={() => setInfoDoc(null)}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function GuestMenuLink({
  icon,
  label,
  onPress,
  last = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.menuRow,
        !last && styles.menuRowBorder,
        pressed && { opacity: 0.75 },
      ]}
    >
      <View style={styles.menuRowLeft}>
        {icon}
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <ChevronRight size={17} color={COLORS.lightMuted} />
    </Pressable>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    container: { flex: 1 },
    scrollContent: { paddingBottom: 92 },

    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    topBarLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flex: 1,
      minWidth: 0,
    },
    topUsernameRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      flex: 1,
      minWidth: 0,
    },
    topUsername: {
      fontSize: 19,
      fontWeight: "800",
      letterSpacing: -0.3,
      flexShrink: 1,
    },
    topBarRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
    },
    topIconBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
    },
    dotBadge: {
      position: "absolute",
      top: 7,
      right: 7,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: "#EF4444",
    },

    profileTopSection: {
      paddingHorizontal: 16,
      paddingTop: 14,
      gap: 12,
    },
    avatarAndStatsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 18,
    },
    avatarRingWrap: {
      width: 90,
      height: 90,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarInnerBorder: {
      width: 82,
      height: 82,
      borderRadius: 41,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    statsRow: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
    },
    statCol: {
      alignItems: "center",
      gap: 2,
    },
    statNum: {
      fontSize: 18,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    statLabel: {
      fontSize: 12.5,
      fontWeight: "500",
    },

    bioBlock: {
      gap: 3,
    },
    fullName: {
      fontSize: 14.5,
      fontWeight: "800",
    },
    bioText: {
      fontSize: 13.5,
      lineHeight: 19,
    },
    metaInlineRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 2,
      flexWrap: "wrap",
    },
    metaAccent: {
      fontSize: 12.5,
      fontWeight: "700",
    },
    metaDot: { fontSize: 12.5, fontWeight: "700" },
    cityRow: { flexDirection: "row", alignItems: "center", gap: 3 },
    metaMuted: { fontSize: 12.5 },
    linkRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: 3,
      alignSelf: "flex-start",
    },
    linkText: {
      color: "#38BDF8",
      fontSize: 13,
      fontWeight: "600",
    },

    actionsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      marginTop: 2,
    },
    primaryActionBtn: {
      flex: 1,
      height: 36,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryActionText: {
      color: "#FFFFFF",
      fontSize: 13.5,
      fontWeight: "700",
    },
    secondaryActionBtn: {
      flex: 1,
      height: 36,
      borderRadius: 9,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryActionText: {
      fontSize: 13.5,
      fontWeight: "700",
    },
    iconSquareBtn: {
      width: 38,
      height: 36,
      borderRadius: 9,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
    },

    highlightsRow: {
      paddingHorizontal: 14,
      paddingTop: 18,
      paddingBottom: 14,
      gap: 14,
    },
    highlightItem: {
      alignItems: "center",
      gap: 6,
      width: 64,
    },
    highlightOuterRing: {
      width: 62,
      height: 62,
      borderRadius: 31,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
      padding: 2,
    },
    highlightInnerCircle: {
      width: "100%",
      height: "100%",
      borderRadius: 29,
      alignItems: "center",
      justifyContent: "center",
    },
    highlightLabel: {
      fontSize: 11,
      fontWeight: "600",
      textAlign: "center",
    },

    gridTabBar: {
      flexDirection: "row",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    gridTabBtn: {
      flex: 1,
      height: 46,
      alignItems: "center",
      justifyContent: "center",
      borderBottomWidth: 2,
      borderBottomColor: "transparent",
    },

    mediaGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: GRID_GAP,
      marginTop: GRID_GAP,
    },
    gridTile: {
      width: GRID_TILE_SIZE,
      height: GRID_TILE_SIZE,
      overflow: "hidden",
    },
    gridImage: {
      width: "100%",
      height: "100%",
    },
    textTileFill: {
      flex: 1,
      padding: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    textTileCaption: {
      fontSize: 11.5,
      lineHeight: 15,
      textAlign: "center",
      fontWeight: "600",
    },
    videoCornerBadge: {
      position: "absolute",
      top: 7,
      right: 7,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center",
      justifyContent: "center",
    },

    gridEmpty: {
      paddingVertical: 48,
      paddingHorizontal: 28,
      alignItems: "center",
      gap: 8,
    },
    emptyTitle: {
      fontSize: 15.5,
      fontWeight: "800",
      marginTop: 4,
    },
    emptySub: {
      fontSize: 13,
      textAlign: "center",
      lineHeight: 18,
    },
    emptyCtaBtn: {
      marginTop: 8,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 10,
    },
    emptyCtaText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "700",
    },

    guestScroll: { padding: 14, paddingBottom: 92, gap: 12 },
    guestCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      padding: 18,
      gap: 12,
    },
    guestTitle: { color: COLORS.lightText, fontSize: 20, fontWeight: "800" },
    guestDesc: { color: COLORS.lightMuted, fontSize: 13, lineHeight: 19 },
    primaryBtn: {
      height: 44,
      borderRadius: 12,
      backgroundColor: COLORS.brand,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
    primaryBtnText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "800" },
    secondaryBtn: {
      height: 44,
      borderRadius: 12,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
    secondaryBtnText: {
      color: COLORS.lightText,
      fontSize: 13.5,
      fontWeight: "700",
    },
    sectionCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      padding: 14,
      gap: 6,
    },
    sectionLabel: {
      color: COLORS.lightMuted,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.3,
    },
    menuRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 10,
    },
    menuRowBorder: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.lightBorder,
    },
    menuRowLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
    menuLabel: { color: COLORS.lightText, fontSize: 13.5, fontWeight: "600" },
    guestFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
      backgroundColor: COLORS.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      padding: 10,
    },
    footerLinkBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingVertical: 6,
      paddingHorizontal: 8,
    },
    footerLinkText: {
      color: COLORS.lightMuted,
      fontSize: 12,
      fontWeight: "700",
    },
  });

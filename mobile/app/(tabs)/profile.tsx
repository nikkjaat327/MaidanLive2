import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Archive,
  Award,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Eye,
  EyeOff,
  FileText,
  Film,
  GraduationCap,
  HardDrive,
  Heart,
  HelpCircle,
  KeyRound,
  Languages,
  Link2,
  Lock,
  LogIn,
  LogOut,
  MessageSquareText,
  Monitor,
  MonitorSmartphone,
  Newspaper,
  Pencil,
  QrCode,
  Radio,
  RotateCcw,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  User,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  Users,
  Vibrate,
  Wifi,
} from "lucide-react-native";
import { useAuth } from "../../src/context/AuthContext";
import { usePreferences } from "../../src/context/PreferencesContext";
import { ACCENT_PRESETS, useTheme } from "../../src/context/ThemeContext";
import { useLanguage } from "../../src/context/LanguageContext";
import { useToast } from "../../src/context/ToastContext";
import { authApi } from "../../src/services/authApi";
import {
  communityApi,
  type FollowRequestItem,
} from "../../src/services/communityApi";
import { academiesApi } from "../../src/services/academiesApi";
import {
  playersApi,
  type MyPlayerSummary,
} from "../../src/services/playersApi";
import { teamsApi } from "../../src/services/teamsApi";
import {
  notificationsApi,
  type NotificationPreferences,
} from "../../src/services/notificationsApi";
import { extractApiError } from "../../src/api/client";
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
import { triggerLightHaptic } from "../../src/utils/haptics";
import {
  checkBiometricAvailability,
  isBiometricLockEnabled,
  promptBiometricAuth,
  setBiometricLockEnabled,
} from "../../src/utils/biometricLock";
import { getStudioAccess } from "../../src/utils/studioPermissions";
import {
  clearAppOfflineCache,
  getAppCacheSizeBytes,
} from "../../src/utils/queryCachePersistence";

const STADIUM_BANNER = require("../../assets/profile-stadium-banner.jpg");
const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || "")
  .trim()
  .replace(/\/+$/, "");

const DEFAULT_PREFS: NotificationPreferences = {
  matchStart: true,
  matchLive: true,
  matchDelayed: true,
  matchResumed: true,
  followedTeams: true,
  favoritePlayers: true,
  scoreUpdates: false,
  matchResults: true,
  tournamentUpdates: true,
  browserPushEnabled: true,
  socialFollows: true,
  socialLikes: true,
  socialComments: true,
  socialMentions: true,
  followedUserPosts: true,
  teamInvites: true,
  directMessages: true,
};

const ALERT_PREF_ROWS: Array<{
  key: keyof NotificationPreferences;
  label: string;
  labelHi: string;
}> = [
  {
    key: "matchLive",
    label: "Live match start alerts",
    labelHi: "लाइव मैच शुरू होने के अलर्ट",
  },
  {
    key: "matchResults",
    label: "Match results & finals",
    labelHi: "मैच के परिणाम और फ़ाइनल",
  },
  {
    key: "scoreUpdates",
    label: "Ball-by-ball score alerts",
    labelHi: "बॉल-बाय-बॉल स्कोर अलर्ट",
  },
  {
    key: "followedTeams",
    label: "Followed teams updates",
    labelHi: "फ़ॉलो की गई टीमों के अपडेट",
  },
  {
    key: "tournamentUpdates",
    label: "Tournament announcements",
    labelHi: "टूर्नामेंट घोषणाएं",
  },
  {
    key: "directMessages",
    label: "Direct messages",
    labelHi: "डायरेक्ट मैसेज",
  },
  {
    key: "socialFollows",
    label: "New followers & requests",
    labelHi: "नए फ़ॉलोअर्स और अनुरोध",
  },
  {
    key: "socialComments",
    label: "Likes & comments",
    labelHi: "लाइक्स और कमेंट्स",
  },
  {
    key: "teamInvites",
    label: "Team & squad invites",
    labelHi: "टीम और स्क्वाड आमंत्रण",
  },
];

type SectionKey = "sports" | "activity" | "preferences" | "privacy";

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatCompactCount(value: number | undefined): string {
  const n = Math.max(0, Number(value || 0));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function ProfileTabScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const queryClient = useQueryClient();
  const { user, loading, logout, refreshProfile, setUser } = useAuth();
  const { isDark, setMode, accentKey, setAccentKey, accent, colors } =
    useTheme();
  const { language, setLanguage, tr } = useLanguage();
  const { showToast } = useToast();

  const studioAccess = useMemo(() => getStudioAccess(user), [user]);

  const [refreshing, setRefreshing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [followReqsOpen, setFollowReqsOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [infoDoc, setInfoDoc] = useState<ProfileInfoDocKey>(null);

  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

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
  const [teamActionId, setTeamActionId] = useState<string | null>(null);
  const [showTeamsDetails, setShowTeamsDetails] = useState(false);

  const [playerSummary, setPlayerSummary] = useState<MyPlayerSummary | null>(
    null,
  );
  const [academyOwnedCount, setAcademyOwnedCount] = useState(0);
  const [academyUnread, setAcademyUnread] = useState(0);
  const [followRequests, setFollowRequests] = useState<FollowRequestItem[]>([]);
  const [followReqBusy, setFollowReqBusy] = useState<
    Record<string, "ACCEPT" | "REJECT" | undefined>
  >({});

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState("Biometric App Lock");
  const [privacyBusy, setPrivacyBusy] = useState(false);

  const [blockedUsers, setBlockedUsers] = useState<
    Array<{
      id: string;
      name: string;
      username?: string;
      avatarUrl?: string;
    }>
  >([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showBlockedList, setShowBlockedList] = useState(false);

  const [cacheBytes, setCacheBytes] = useState(0);
  const [clearingCache, setClearingCache] = useState(false);

  // Default My Sports open so core sports actions are immediately discoverable.
  const [openSection, setOpenSection] = useState<SectionKey | null>("sports");
  const toggleSection = useCallback((key: SectionKey) => {
    triggerLightHaptic();
    setOpenSection((prev) => (prev === key ? null : key));
  }, []);

  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_PREFS);
  const [savingPrefKey, setSavingPrefKey] = useState<string | null>(null);
  const {
    spoilerFree,
    setSpoilerFree,
    dataSaver,
    setDataSaver,
    hapticsEnabled,
    setHapticsEnabled,
  } = usePreferences();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  const loadCacheSize = useCallback(async () => {
    const size = await getAppCacheSizeBytes();
    setCacheBytes(size);
  }, []);

  const loadSummaries = useCallback(async () => {
    if (!user) return;

    const [
      savedPostsRes,
      savedAcadRes,
      teamsRes,
      allTeamsRes,
      playerRes,
      acadRes,
      reqsRes,
      blockedRes,
    ] = await Promise.allSettled([
      communityApi.listPosts({ savedOnly: true, limit: 1 }),
      academiesApi.getMyBookmarks(),
      teamsApi.getMyTeams(),
      teamsApi.listTeams(),
      playersApi.getMyPlayerSummary(),
      academiesApi.getMySummary(),
      communityApi.listFollowRequests(),
      communityApi.listBlockedUsers(),
    ]);

    const postSaved =
      savedPostsRes.status === "fulfilled" ? savedPostsRes.value.total : 0;
    const acadSaved =
      savedAcadRes.status === "fulfilled" ? savedAcadRes.value.length : 0;
    const followedIds = new Set(user.followedTeamIds || []);
    const allTeamsList =
      allTeamsRes.status === "fulfilled" ? allTeamsRes.value || [] : [];
    const teamSaved = allTeamsList.filter((t) => followedIds.has(t.id)).length;
    setSavedCount(postSaved + acadSaved + teamSaved);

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
  }, [user]);

  useEffect(() => {
    if (user?.notificationPreferences) {
      setPrefs({
        ...DEFAULT_PREFS,
        ...(user.notificationPreferences as Partial<NotificationPreferences>),
      });
    }
  }, [user?.notificationPreferences]);

  useEffect(() => {
    void loadSummaries();
    void loadCacheSize();
  }, [loadSummaries, loadCacheSize]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const [enabled, avail] = await Promise.all([
          isBiometricLockEnabled(),
          checkBiometricAvailability(),
        ]);
        if (!mounted) return;
        setBiometricEnabled(enabled);
        if (avail?.label) setBiometricLabel(avail.label);
      } catch {
        // Ignore biometric probe failures on unsupported environments.
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const onRefresh = useCallback(async () => {
    triggerLightHaptic();
    setRefreshing(true);
    try {
      await Promise.all([refreshProfile(), loadSummaries(), loadCacheSize()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshProfile, loadSummaries, loadCacheSize]);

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

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 4000);
    return () => clearTimeout(t);
  }, [banner]);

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

  const handleTogglePrivateAccount = async (nextVal: boolean) => {
    if (!user || privacyBusy) return;
    triggerLightHaptic();
    setPrivacyBusy(true);
    const prevUser = user;
    setUser({ ...user, isPrivateProfile: nextVal });
    try {
      const updated = await authApi.updateProfile({
        isPrivateProfile: nextVal,
      });
      setUser(updated);
      showToast(
        nextVal
          ? tr("Account is now Private.", "अकाउंट अब प्राइवेट है।")
          : tr("Account is now Public.", "अकाउंट अब पब्लिक है।"),
        "ok",
        2600,
      );
    } catch (err) {
      setUser(prevUser);
      showToast(
        extractApiError(
          err,
          tr("Unable to update privacy setting.", "प्राइवेसी सेटिंग बदली नहीं जा सकी।"),
        ),
        "err",
        3500,
      );
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleTogglePref = async (key: keyof NotificationPreferences) => {
    if (!user) return;
    triggerLightHaptic();
    const nextVal = !prefs[key];
    const prev = prefs;
    const optimistic = { ...prefs, [key]: nextVal };
    setPrefs(optimistic);
    setSavingPrefKey(key);
    try {
      const saved = await notificationsApi.updatePreferences(optimistic);
      setPrefs({ ...DEFAULT_PREFS, ...saved });
      setUser({
        ...user,
        notificationPreferences: saved as unknown as Partial<
          Record<string, boolean>
        >,
      });
      showToast(
        tr("Alert preferences updated.", "अलर्ट प्राथमिकता अपडेट की गई।"),
        "ok",
        2600,
      );
    } catch (err) {
      setPrefs(prev);
      showToast(
        extractApiError(err, "Failed to save preferences."),
        "err",
        3800,
      );
    } finally {
      setSavingPrefKey(null);
    }
  };

  const handleClearCache = async () => {
    if (clearingCache) return;
    triggerLightHaptic();
    setClearingCache(true);
    try {
      const cleared = await clearAppOfflineCache(queryClient);
      setCacheBytes(0);
      showToast(
        tr(
          `Cleared ${formatBytes(cleared)} of cached data.`,
          `${formatBytes(cleared)} कैश डेटा साफ़ किया गया।`,
        ),
        "ok",
        2800,
      );
    } finally {
      setClearingCache(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      showToast(
        tr(
          "Enter current password and a new password (min 6 chars).",
          "वर्तमान पासवर्ड और नया पासवर्ड (कम से कम 6 अक्षर) दर्ज करें।",
        ),
        "err",
        3800,
      );
      return;
    }
    triggerLightHaptic();
    setPwBusy(true);
    setBanner(null);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setShowPasswordForm(false);
      showToast(
        res.message || tr("Password updated.", "पासवर्ड अपडेट हो गया।"),
        "ok",
        3200,
      );
    } catch (err) {
      showToast(
        extractApiError(err, "Could not change password."),
        "err",
        3800,
      );
    } finally {
      setPwBusy(false);
    }
  };

  const isVerified = Boolean(
    playerSummary?.hasVerificationBadge || user?.isVerifiedPlayer,
  );
  const teamsTotalNote =
    archivedTeams.length + deletedTeams.length > 0
      ? tr(
          `${myTeamsCount} active · ${archivedTeams.length} archived · ${deletedTeams.length} deleted`,
          `${myTeamsCount} सक्रिय · ${archivedTeams.length} आर्काइव · ${deletedTeams.length} हटाई गईं`,
        )
      : myTeamsCount > 0
        ? tr(
            `${myTeamsCount} active squad(s) & invites`,
            `${myTeamsCount} सक्रिय टीम और आमंत्रण`,
          )
        : tr("Manage squads & invites", "टीम और आमंत्रण प्रबंधित करें");

  if (loading) {
    return (
      <SafeAreaView style={styles.center} edges={["top"]}>
        <ActivityIndicator size="small" color={COLORS.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={["top"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {user ? (
          <>
            {/* ══════════════════════════════════════════════════
                1. TOP PROFILE HEADER — ALWAYS VISIBLE
               ══════════════════════════════════════════════════ */}
            <ImageBackground
              source={STADIUM_BANNER}
              style={styles.heroCard}
              imageStyle={styles.heroBgImage}
              resizeMode="cover"
            >
              <View style={styles.heroOverlay} />
              <View style={styles.heroInner}>
                <View style={styles.heroTopRow}>
                  <View style={styles.heroAvatarRing}>
                    <TeamAvatar
                      name={user.name}
                      logoUrl={user.avatarUrl}
                      size={64}
                    />
                  </View>

                  <View style={styles.heroIdentity}>
                    <View style={styles.nameRow}>
                      <Text style={styles.heroName} numberOfLines={1}>
                        {user.name}
                      </Text>
                      {isVerified ? (
                        <BadgeCheck size={17} color="#34D399" />
                      ) : null}
                    </View>
                    <Text style={styles.heroHandle} numberOfLines={1}>
                      {user.username ? `@${user.username}` : user.email}
                    </Text>
                    <View style={styles.heroStatsRow}>
                      <Text style={styles.heroStatText}>
                        <Text style={styles.heroStatNum}>
                          {formatCompactCount(user.followersCount)}
                        </Text>{" "}
                        {tr("Followers", "फ़ॉलोअर्स")}
                      </Text>
                      <Text style={styles.heroStatDot}>·</Text>
                      <Text style={styles.heroStatText}>
                        <Text style={styles.heroStatNum}>
                          {formatCompactCount(user.followingCount)}
                        </Text>{" "}
                        {tr("Following", "फ़ॉलोइंग")}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.heroActionRow}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setEditOpen(true);
                    }}
                    style={styles.heroPrimaryAction}
                    accessibilityLabel={tr("Edit Profile", "प्रोफ़ाइल संपादित करें")}
                  >
                    <Pencil size={13} color="#C2410C" strokeWidth={2.3} />
                    <Text style={styles.heroPrimaryActionText} numberOfLines={1}>
                      {tr("Edit Profile", "एडिट")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleShareProfile()}
                    style={styles.heroGhostAction}
                    accessibilityLabel={tr("Share Profile", "प्रोफ़ाइल शेयर करें")}
                  >
                    <Share2 size={13} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.heroGhostActionText} numberOfLines={1}>
                      {tr("Share", "शेयर")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push(
                        `/users/${encodeURIComponent(
                          user.username || user.id,
                        )}`,
                      );
                    }}
                    style={styles.heroGhostAction}
                    accessibilityLabel={tr("View Public Profile", "पब्लिक प्रोफ़ाइल देखें")}
                  >
                    <User size={13} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.heroGhostActionText} numberOfLines={1}>
                      {tr("Public Profile", "प्रोफ़ाइल")}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </ImageBackground>

            {banner ? (
              <Pressable
                onPress={() => setBanner(null)}
                style={[
                  styles.banner,
                  banner.type === "ok" ? styles.bannerOk : styles.bannerErr,
                ]}
              >
                <Text
                  style={[
                    styles.bannerText,
                    {
                      color:
                        banner.type === "ok" ? "#047857" : COLORS.dangerText,
                    },
                  ]}
                >
                  {banner.text}
                </Text>
              </Pressable>
            ) : null}

            {/* ══════════════════════════════════════════════════
                2. MY SPORTS
               ══════════════════════════════════════════════════ */}
            <SectionCard
              title={tr("My Sports", "मेरे खेल")}
              subtitle={tr(
                "My sports identity, teams and tournament participation.",
                "मेरी खेल पहचान, टीमें और टूर्नामेंट भागीदारी।",
              )}
              icon={<Trophy size={20} color={COLORS.brand} />}
              iconBg={COLORS.brandOrangeSoft}
              expanded={openSection === "sports"}
              onToggle={() => toggleSection("sports")}
            >
              {/* 1. Player ID / Register */}
              <ItemRow
                icon={
                  playerSummary?.isApproved ? (
                    <ShieldCheck size={17} color={COLORS.emeraldLightText} />
                  ) : (
                    <UserCheck size={17} color={COLORS.emeraldLightText} />
                  )
                }
                iconBg={COLORS.emeraldLightBg}
                title={
                  playerSummary?.isApproved
                    ? playerSummary.hasVerificationBadge
                      ? tr("Verified Player ID", "सत्यापित प्लेयर आईडी")
                      : tr("Player ID", "प्लेयर आईडी")
                    : tr("Register as a Player", "खिलाड़ी के रूप में जुड़ें")
                }
                subtitle={
                  playerSummary?.isApproved && playerSummary.uniquePlayerId
                    ? playerSummary.uniquePlayerId
                    : playerSummary?.hasProfile
                      ? tr(
                          `Status: ${(
                            playerSummary.approvalStatus || ""
                          ).replace(/_/g, " ")}`,
                          `स्थिति: ${(
                            playerSummary.approvalStatus || ""
                          ).replace(/_/g, " ")}`,
                        )
                      : tr(
                          "Get your MLP ID & verified QR card",
                          "अपनी MLP आईडी और सत्यापित QR कार्ड पाएं",
                        )
                }
                badge={
                  playerSummary?.isApproved &&
                  playerSummary.hasVerificationBadge ? (
                    <CheckCircle2 size={16} color="#16A34A" />
                  ) : undefined
                }
                onPress={() =>
                  router.push(
                    playerSummary?.isApproved
                      ? "/my-player-id"
                      : "/players/register",
                  )
                }
                trailingAction={
                  playerSummary?.isApproved ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        router.push("/players/register");
                      }}
                      style={styles.miniActionBtn}
                      accessibilityLabel={tr("Edit Player Profile", "प्लेयर प्रोफ़ाइल संपादित करें")}
                    >
                      <Pencil size={13} color={colors.text} />
                    </Pressable>
                  ) : undefined
                }
              />

              {/* 2. My Teams & Squad Invites (Active + Archived + Deleted together) */}
              <ItemRow
                icon={<Users size={17} color={COLORS.emeraldLightText} />}
                iconBg={COLORS.emeraldLightBg}
                title={tr("My Teams & Squad Invites", "मेरी टीमें और आमंत्रण")}
                subtitle={teamsTotalNote}
                onPress={() => router.push("/teams?tab=my-teams")}
                trailingAction={
                  archivedTeams.length + deletedTeams.length > 0 ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setShowTeamsDetails((v) => !v);
                      }}
                      style={styles.miniActionBtn}
                      accessibilityLabel={tr("Toggle archived and deleted teams", "आर्काइव व हटाई गई टीमें देखें")}
                    >
                      <ChevronDown
                        size={14}
                        color={colors.text}
                        style={
                          showTeamsDetails
                            ? { transform: [{ rotate: "180deg" }] }
                            : undefined
                        }
                      />
                    </Pressable>
                  ) : undefined
                }
              />

              <View style={styles.inlineTeamBuckets}>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    router.push("/teams?tab=my-teams");
                  }}
                  style={styles.bucketChip}
                >
                  <Text style={styles.bucketChipText}>
                    {tr(`Active (${myTeamsCount})`, `सक्रिय (${myTeamsCount})`)}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setShowTeamsDetails(true);
                  }}
                  style={styles.bucketChip}
                >
                  <Archive size={11} color={colors.textBody} />
                  <Text style={styles.bucketChipText}>
                    {tr(
                      `Archived (${archivedTeams.length})`,
                      `आर्काइव (${archivedTeams.length})`,
                    )}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setShowTeamsDetails(true);
                  }}
                  style={styles.bucketChip}
                >
                  <Trash2 size={11} color={colors.dangerText} />
                  <Text
                    style={[
                      styles.bucketChipText,
                      deletedTeams.length > 0 && { color: colors.dangerText },
                    ]}
                  >
                    {tr(
                      `Deleted (${deletedTeams.length})`,
                      `हटाई गईं (${deletedTeams.length})`,
                    )}
                  </Text>
                </Pressable>
              </View>

              {showTeamsDetails ? (
                <View style={styles.nestedCard}>
                  <Text style={styles.subGroupHeading}>
                    {tr(
                      `Archived Teams (${archivedTeams.length})`,
                      `आर्काइव टीमें (${archivedTeams.length})`,
                    )}
                  </Text>
                  {archivedTeams.length === 0 ? (
                    <Text style={styles.emptyNote}>
                      {tr("No archived teams.", "कोई आर्काइव टीम नहीं है।")}
                    </Text>
                  ) : (
                    archivedTeams.map((t) => (
                      <View key={t.id} style={styles.nestedTeamRow}>
                        <Pressable
                          onPress={() =>
                            router.push(`/teams/${encodeURIComponent(t.id)}`)
                          }
                          style={{ flex: 1, minWidth: 0 }}
                        >
                          <Text style={styles.nestedTeamName} numberOfLines={1}>
                            {t.name}
                          </Text>
                          {t.sportType ? (
                            <Text style={styles.emptyNote}>{t.sportType}</Text>
                          ) : null}
                        </Pressable>
                        <Pressable
                          disabled={teamActionId === t.id}
                          onPress={async () => {
                            triggerLightHaptic();
                            setTeamActionId(t.id);
                            try {
                              await teamsApi.unarchiveTeam(t.id);
                              showToast(`${t.name} unarchived!`, "ok", 2800);
                              await loadSummaries();
                            } catch (err) {
                              showToast(
                                extractApiError(
                                  err,
                                  "Unable to unarchive team.",
                                ),
                                "err",
                                3500,
                              );
                            } finally {
                              setTeamActionId(null);
                            }
                          }}
                          style={[
                            styles.smallPillBtn,
                            { backgroundColor: colors.brandSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.smallPillBtnText,
                              { color: colors.brand },
                            ]}
                          >
                            {teamActionId === t.id
                              ? "..."
                              : tr("Unarchive", "अनआर्काइव")}
                          </Text>
                        </Pressable>
                      </View>
                    ))
                  )}

                  <View style={styles.innerDivider} />

                  <Text style={styles.subGroupHeading}>
                    {tr(
                      `Deleted Teams (${deletedTeams.length})`,
                      `हटाई गई टीमें (${deletedTeams.length})`,
                    )}
                  </Text>
                  {deletedTeams.length === 0 ? (
                    <Text style={styles.emptyNote}>
                      {tr("No deleted teams.", "कोई हटाई गई टीम नहीं है।")}
                    </Text>
                  ) : (
                    deletedTeams.map((t) => (
                      <View key={t.id} style={styles.nestedTeamRow}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.nestedTeamName} numberOfLines={1}>
                            {t.name}
                          </Text>
                          {t.sportType ? (
                            <Text style={styles.emptyNote}>{t.sportType}</Text>
                          ) : null}
                        </View>
                        <Pressable
                          disabled={teamActionId === t.id}
                          onPress={async () => {
                            triggerLightHaptic();
                            setTeamActionId(t.id);
                            try {
                              await teamsApi.restoreTeam(t.id);
                              showToast(`${t.name} restored!`, "ok", 2800);
                              await loadSummaries();
                            } catch (err) {
                              showToast(
                                extractApiError(err, "Unable to restore team."),
                                "err",
                                3500,
                              );
                            } finally {
                              setTeamActionId(null);
                            }
                          }}
                          style={[
                            styles.smallPillBtn,
                            { backgroundColor: colors.emeraldSoft },
                          ]}
                        >
                          <RotateCcw size={11} color={colors.emerald} />
                          <Text
                            style={[
                              styles.smallPillBtnText,
                              { color: colors.emerald },
                            ]}
                          >
                            {teamActionId === t.id
                              ? "..."
                              : tr("Restore", "रीस्टोर")}
                          </Text>
                        </Pressable>
                      </View>
                    ))
                  )}
                </View>
              ) : null}

              {/* 3. Tournament Applications */}
              <ItemRow
                icon={<Trophy size={17} color={COLORS.brand} />}
                iconBg={COLORS.brandOrangeSoft}
                title={tr("Tournament Applications", "टूर्नामेंट आवेदन")}
                subtitle={tr(
                  "Track, verify and get refund updates",
                  "ट्रैक करें, सत्यापित करें और रिफंड अपडेट पाएं",
                )}
                onPress={() =>
                  router.push("/(tabs)/tournaments?tab=my-applications")
                }
              />

              {/* 4. Sports Academy Portal */}
              <View style={styles.subGroupBlock}>
                <Text style={styles.subGroupHeading}>
                  {tr("Sports Academy Portal", "स्पोर्ट्स एकेडमी पोर्टल")}
                </Text>
                <ItemRow
                  icon={<GraduationCap size={17} color={COLORS.indigoText} />}
                  iconBg={COLORS.indigoLightBg}
                  title={
                    academyOwnedCount > 0
                      ? tr("My Academy Dashboard", "मेरी एकेडमी डैशबोर्ड")
                      : tr("Explore & Register Academy", "एकेडमी खोजें और जुड़ें")
                  }
                  subtitle={
                    academyOwnedCount > 0
                      ? tr(
                          `Managing ${academyOwnedCount} listing(s)`,
                          `${academyOwnedCount} एकेडमी प्रबंधित`,
                        )
                      : tr(
                          "Browse verified academies for training",
                          "ट्रेनिंग के लिए सत्यापित एकेडमी देखें",
                        )
                  }
                  onPress={() =>
                    router.push(
                      academyOwnedCount > 0 ? "/my-academy" : "/academies",
                    )
                  }
                />
                {academyOwnedCount > 0 ? (
                  <ItemRow
                    icon={
                      <MessageSquareText size={17} color={COLORS.indigoText} />
                    }
                    iconBg={COLORS.indigoLightBg}
                    title={tr("Academy Enquiries", "एकेडमी पूछताछ")}
                    subtitle={
                      academyUnread > 0
                        ? tr(
                            `${academyUnread} unread message(s)`,
                            `${academyUnread} अपठित संदेश`,
                          )
                        : tr(
                            "View student enquiries & trial requests",
                            "छात्र पूछताछ और ट्रायल अनुरोध देखें",
                          )
                    }
                    badge={
                      academyUnread > 0 ? (
                        <View style={styles.countBadge}>
                          <Text style={styles.countBadgeText}>
                            {academyUnread}
                          </Text>
                        </View>
                      ) : undefined
                    }
                    onPress={() => router.push("/my-academy?tab=enquiries")}
                  />
                ) : null}
              </View>

              {/* 5. Organizer & Tools — STRICT ROLE-BASED VISIBILITY */}
              {studioAccess.hasAnyAccess ? (
                <View style={styles.subGroupBlock}>
                  <Text style={styles.subGroupHeading}>
                    {tr("Organizer & Tools", "ऑर्गनाइज़र और टूल्स")}
                  </Text>
                  <View style={styles.roleNoteCard}>
                    <Text style={styles.roleNoteText}>
                      {tr(
                        `Authorized role: ${user.role}`,
                        `अधिकृत भूमिका: ${user.role}`,
                      )}
                    </Text>
                  </View>
                  {studioAccess.canBroadcast ? (
                    <ItemRow
                      icon={<Radio size={17} color={colors.brand} />}
                      iconBg={colors.brandSoft}
                      title={tr("Broadcast Studio", "ब्रॉडकास्ट स्टूडियो")}
                      subtitle={tr(
                        "Stream monitoring & broadcast controls",
                        "स्ट्रीम मॉनिटरिंग और ब्रॉडकास्ट कंट्रोल",
                      )}
                      onPress={() => router.push("/studio?tab=portals" as never)}
                    />
                  ) : null}
                  {studioAccess.canScore ? (
                    <ItemRow
                      icon={<Trophy size={17} color={colors.brand} />}
                      iconBg={colors.brandSoft}
                      title={tr("Live Scorer", "लाइव स्कोरर")}
                      subtitle={tr(
                        "Update live match scores & undo events",
                        "लाइव स्कोर अपडेट और अनडू करें",
                      )}
                      onPress={() => router.push("/studio?tab=scorer" as never)}
                    />
                  ) : null}
                  {studioAccess.canManageObs ? (
                    <ItemRow
                      icon={<Monitor size={17} color={colors.brand} />}
                      iconBg={colors.brandSoft}
                      title={tr("OBS Control", "OBS कंट्रोल")}
                      subtitle={tr(
                        "Graphics overlays & Preview/Program tools",
                        "ग्राफिक्स ओवरले और कंट्रोल रूम",
                      )}
                      onPress={() => router.push("/studio?tab=portals" as never)}
                    />
                  ) : null}
                  {studioAccess.canOrganizeTournaments ||
                  studioAccess.canAccessAdminOps ? (
                    <ItemRow
                      icon={<ShieldCheck size={17} color={colors.brand} />}
                      iconBg={colors.brandSoft}
                      title={
                        studioAccess.canAccessAdminOps
                          ? tr(
                              "Admin & Organizer Tools",
                              "एडमिन और ऑर्गनाइज़र टूल्स",
                            )
                          : tr(
                              "Tournament Organizer Tools",
                              "टूर्नामेंट ऑर्गनाइज़र टूल्स",
                            )
                      }
                      subtitle={tr(
                        "Open authorized studio portals",
                        "अधिकृत स्टूडियो पोर्टल खोलें",
                      )}
                      onPress={() => router.push("/studio?tab=portals" as never)}
                    />
                  ) : null}
                </View>
              ) : null}
            </SectionCard>

            {/* ══════════════════════════════════════════════════
                3. ACTIVITY
               ══════════════════════════════════════════════════ */}
            <SectionCard
              title={tr("Activity", "गतिविधि")}
              subtitle={tr(
                "My social activity and saved content.",
                "मेरी सोशल गतिविधि और सेव की गई सामग्री।",
              )}
              icon={<Activity size={20} color={COLORS.skyText} />}
              iconBg={COLORS.skyLightBg}
              expanded={openSection === "activity"}
              onToggle={() => toggleSection("activity")}
            >
              {/* Single location for Follow Requests + badge */}
              <ItemRow
                icon={<UserPlus size={17} color="#4F46E5" />}
                iconBg={isDark ? "rgba(99,102,241,0.18)" : "#EEF2FF"}
                title={tr("Follow Requests", "फ़ॉलो अनुरोध")}
                subtitle={
                  user.isPrivateProfile
                    ? tr(
                        "Private account · Review pending requests",
                        "प्राइवेट अकाउंट · लंबित अनुरोध देखें",
                      )
                    : tr(
                        "Review received follow requests",
                        "प्राप्त फ़ॉलो अनुरोध देखें",
                      )
                }
                badge={
                  followRequests.length > 0 ? (
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>
                        {followRequests.length}
                      </Text>
                    </View>
                  ) : undefined
                }
                onPress={() => setFollowReqsOpen(true)}
              />

              <ItemRow
                icon={<Bookmark size={17} color={COLORS.brand} />}
                iconBg={COLORS.brandOrangeSoft}
                title={tr("Saved Items", "सेव किया गया")}
                subtitle={tr(
                  "Posts, teams & academies",
                  "पोस्ट, टीमें और एकेडमी",
                )}
                badge={
                  savedCount > 0 ? (
                    <View style={styles.neutralCountPill}>
                      <Text style={styles.neutralCountText}>{savedCount}</Text>
                    </View>
                  ) : undefined
                }
                onPress={() => setSavedOpen(true)}
              />

              <ItemRow
                icon={<Heart size={17} color={COLORS.brand} />}
                iconBg={COLORS.brandOrangeSoft}
                title={tr("Following & Favorites", "फ़ॉलोइंग और पसंदीदा")}
                subtitle={tr(
                  "Teams, players & tournaments you follow",
                  "टीमें, खिलाड़ी और टूर्नामेंट जिन्हें आप फ़ॉलो करते हैं",
                )}
                onPress={() => router.push("/following")}
              />

              <ItemRow
                icon={<CalendarDays size={17} color={COLORS.skyText} />}
                iconBg={COLORS.skyLightBg}
                title={tr("Match Calendar", "मैच कैलेंडर")}
                subtitle={tr(
                  "Upcoming schedules & reminders",
                  "आगामी मैच शेड्यूल और रिमाइंडर",
                )}
                onPress={() => router.push("/calendar")}
              />

              <ItemRow
                icon={<Film size={17} color={COLORS.violetText} />}
                iconBg={COLORS.violetLightBg}
                title={tr("Replays & Highlights", "रीप्ले और हाइलाइट्स")}
                subtitle={tr(
                  "Full match replays & top moments",
                  "पूरे मैच रीप्ले और मुख्य क्षण",
                )}
                onPress={() => router.push("/replays")}
              />

              <ItemRow
                icon={<Newspaper size={17} color={COLORS.emeraldLightText} />}
                iconBg={COLORS.emeraldLightBg}
                title={tr("My Posts & Comments", "मेरी पोस्ट और कमेंट्स")}
                subtitle={tr(
                  "Opens your Posts feed (comment log coming later)",
                  "आपकी पोस्ट फ़ीड खुलेगी",
                )}
                onPress={() =>
                  router.push(
                    `/users/${encodeURIComponent(user.username || user.id)}`,
                  )
                }
              />

              {/* Compact Quick Links (no duplicate Messages / Notifications / Search) */}
              <View style={styles.quickLinksWrap}>
                <Text style={styles.subGroupHeading}>
                  {tr("Quick Links", "त्वरित लिंक")}
                </Text>
                <View style={styles.quickLinksRow}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/qr-scanner");
                    }}
                    style={styles.quickChip}
                  >
                    <QrCode size={13} color={colors.brand} />
                    <Text style={styles.quickChipText}>
                      {tr("Scan QR", "QR स्कैन")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/leaderboards");
                    }}
                    style={styles.quickChip}
                  >
                    <Award size={13} color={colors.brand} />
                    <Text style={styles.quickChipText}>
                      {tr("Leaderboards", "लीडरबोर्ड")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/updates");
                    }}
                    style={styles.quickChip}
                  >
                    <Newspaper size={13} color={colors.brand} />
                    <Text style={styles.quickChipText}>
                      {tr("Updates", "अपडेट")}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </SectionCard>

            {/* ══════════════════════════════════════════════════
                4. PREFERENCES
               ══════════════════════════════════════════════════ */}
            <SectionCard
              title={tr("Preferences", "प्राथमिकताएं")}
              subtitle={tr(
                "How the application looks, behaves and sends alerts.",
                "ऐप का रूप, व्यवहार और अलर्ट नियंत्रण।",
              )}
              icon={<SlidersHorizontal size={20} color={COLORS.brand} />}
              iconBg={COLORS.brandOrangeSoft}
              expanded={openSection === "preferences"}
              onToggle={() => toggleSection("preferences")}
            >
              {/* Appearance & Language */}
              <Text style={styles.subGroupHeading}>
                {tr("Appearance & Language", "दिखावट और भाषा")}
              </Text>

              <View style={styles.settingSubRow}>
                <View style={styles.settingSubLeft}>
                  <View
                    style={[
                      styles.settingIconBox,
                      { backgroundColor: colors.brandSoft },
                    ]}
                  >
                    <Sun size={17} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.settingTitle}>
                      {tr("Theme Mode", "थीम मोड")}
                    </Text>
                    <Text style={styles.settingSub}>
                      {isDark
                        ? tr("Dark Arena", "डार्क एरीना")
                        : tr("Light Arena", "लाइट एरीना")}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setMode(isDark ? "light" : "dark");
                  }}
                  style={styles.langToggle}
                >
                  <Text
                    style={[
                      styles.langChip,
                      !isDark && styles.langChipActive,
                    ]}
                  >
                    {tr("Light", "लाइट")}
                  </Text>
                  <Text
                    style={[
                      styles.langChip,
                      isDark && styles.langChipActive,
                    ]}
                  >
                    {tr("Dark", "डार्क")}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.accentBox}>
                <Text style={styles.settingTitle}>
                  {tr("Accent Color", "एक्सेंट रंग")} ({accent.label})
                </Text>
                <View style={styles.accentRow}>
                  {ACCENT_PRESETS.map((preset) => {
                    const selected = preset.key === accentKey;
                    return (
                      <Pressable
                        key={preset.key}
                        onPress={() => {
                          triggerLightHaptic();
                          setAccentKey(preset.key);
                        }}
                        style={[
                          styles.accentDot,
                          { backgroundColor: preset.brand },
                          selected && {
                            borderWidth: 2.5,
                            borderColor: isDark ? "#FFFFFF" : "#0B162B",
                          },
                        ]}
                        accessibilityLabel={`Set theme color ${preset.label}`}
                      >
                        {selected ? (
                          <Check size={15} color="#FFFFFF" strokeWidth={3} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.settingSubRow}>
                <View style={styles.settingSubLeft}>
                  <View
                    style={[
                      styles.settingIconBox,
                      { backgroundColor: COLORS.skyLightBg },
                    ]}
                  >
                    <Languages size={17} color={COLORS.skyText} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.settingTitle}>
                      {tr("Language", "भाषा")}
                    </Text>
                    <Text style={styles.settingSub}>
                      {language === "en" ? "English" : "हिन्दी"}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setLanguage(language === "en" ? "hi" : "en");
                  }}
                  style={styles.langToggle}
                >
                  <Text
                    style={[
                      styles.langChip,
                      language === "en" && styles.langChipActive,
                    ]}
                  >
                    EN
                  </Text>
                  <Text
                    style={[
                      styles.langChip,
                      language === "hi" && styles.langChipActive,
                    ]}
                  >
                    हि
                  </Text>
                </Pressable>
              </View>

              <View style={styles.settingSubRow}>
                <View style={styles.settingSubLeft}>
                  <View
                    style={[
                      styles.settingIconBox,
                      { backgroundColor: COLORS.skyLightBg },
                    ]}
                  >
                    <Vibrate size={17} color={COLORS.skyText} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.settingTitle}>
                      {tr("Haptic Feedback", "हैप्टिक फ़ीडबैक")}
                    </Text>
                    <Text style={styles.settingSub}>
                      {tr(
                        "Vibration on taps and actions",
                        "टैप और एक्शन पर हल्का वाइब्रेशन",
                      )}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={hapticsEnabled}
                  onValueChange={(v) => {
                    setHapticsEnabled(v);
                    if (v) triggerLightHaptic();
                  }}
                  trackColor={{
                    false: colors.borderStrong,
                    true: "#1CA32D",
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Playback & Data */}
              <View style={styles.subGroupBlock}>
                <Text style={styles.subGroupHeading}>
                  {tr("Playback & Data", "प्लेबैक और डेटा")}
                </Text>

                <View style={styles.settingSubRow}>
                  <View style={styles.settingSubLeft}>
                    <View
                      style={[
                        styles.settingIconBox,
                        { backgroundColor: COLORS.violetLightBg },
                      ]}
                    >
                      {spoilerFree ? (
                        <EyeOff size={17} color={COLORS.violetText} />
                      ) : (
                        <Eye size={17} color={COLORS.violetText} />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.settingTitle}>
                        {tr("Spoiler-Free Mode", "स्पॉइलर-फ़्री मोड")}
                      </Text>
                      <Text style={styles.settingSub}>
                        {tr(
                          "Hide scores on completed replays",
                          "पूरे हुए रीप्ले पर स्कोर छुपाएं",
                        )}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={spoilerFree}
                    onValueChange={(v) => {
                      triggerLightHaptic();
                      setSpoilerFree(v);
                    }}
                    trackColor={{
                      false: colors.borderStrong,
                      true: "#1CA32D",
                    }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.settingSubRow}>
                  <View style={styles.settingSubLeft}>
                    <View
                      style={[
                        styles.settingIconBox,
                        { backgroundColor: COLORS.emeraldLightBg },
                      ]}
                    >
                      <Wifi size={17} color={COLORS.emeraldLightText} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.settingTitle}>
                        {tr("Data Saver", "डेटा सेवर")}
                      </Text>
                      <Text style={styles.settingSub}>
                        {tr(
                          "Lower-data video streams on mobile data",
                          "मोबाइल डेटा पर कम डेटा वाले वीडियो",
                        )}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={dataSaver}
                    onValueChange={(v) => {
                      triggerLightHaptic();
                      setDataSaver(v);
                    }}
                    trackColor={{
                      false: colors.borderStrong,
                      true: "#1CA32D",
                    }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.settingSubRow}>
                  <View style={styles.settingSubLeft}>
                    <View
                      style={[
                        styles.settingIconBox,
                        { backgroundColor: colors.surfaceMuted },
                      ]}
                    >
                      <HardDrive size={17} color={colors.textBody} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.settingTitle}>
                        {tr("Data & Storage Management", "डेटा और स्टोरेज प्रबंधन")}
                      </Text>
                      <Text style={styles.settingSub}>
                        {tr(
                          `Cached offline data: ${formatBytes(cacheBytes)}`,
                          `कैश्ड ऑफ़लाइन डेटा: ${formatBytes(cacheBytes)}`,
                        )}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    disabled={clearingCache}
                    onPress={() => void handleClearCache()}
                    style={styles.clearCacheBtn}
                  >
                    {clearingCache ? (
                      <ActivityIndicator size="small" color={colors.brand} />
                    ) : (
                      <>
                        <Database size={12} color={colors.brand} />
                        <Text style={styles.clearCacheText}>
                          {tr("Clear", "साफ़ करें")}
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>

              {/* Alert Preferences */}
              <View style={styles.subGroupBlock}>
                <Text style={styles.subGroupHeading}>
                  {tr("Alert Preferences", "अलर्ट प्राथमिकताएं")}
                </Text>
                <View style={styles.nestedCard}>
                  {ALERT_PREF_ROWS.map((row, idx) => (
                    <View
                      key={row.key}
                      style={[
                        styles.prefRow,
                        idx < ALERT_PREF_ROWS.length - 1 && styles.prefRowBorder,
                      ]}
                    >
                      <Text style={styles.prefLabel}>
                        {tr(row.label, row.labelHi)}
                      </Text>
                      <Switch
                        value={Boolean(prefs[row.key])}
                        disabled={savingPrefKey === row.key}
                        onValueChange={() => void handleTogglePref(row.key)}
                        trackColor={{
                          false: colors.borderStrong,
                          true: "#1CA32D",
                        }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  ))}
                </View>
              </View>
            </SectionCard>

            {/* ══════════════════════════════════════════════════
                5. PRIVACY & SECURITY
               ══════════════════════════════════════════════════ */}
            <SectionCard
              title={tr("Privacy & Security", "प्राइवेसी और सुरक्षा")}
              subtitle={tr(
                "Account safety and control over personal information.",
                "अकाउंट सुरक्षा और व्यक्तिगत जानकारी पर नियंत्रण।",
              )}
              icon={<Shield size={20} color={COLORS.violetText} />}
              iconBg={COLORS.violetLightBg}
              expanded={openSection === "privacy"}
              onToggle={() => toggleSection("privacy")}
            >
              {/* Account Privacy */}
              <Text style={styles.subGroupHeading}>
                {tr("Account Privacy", "अकाउंट प्राइवेसी")}
              </Text>
              <View style={styles.settingSubRow}>
                <View style={styles.settingSubLeft}>
                  <View
                    style={[
                      styles.settingIconBox,
                      { backgroundColor: COLORS.violetLightBg },
                    ]}
                  >
                    <Lock size={17} color={COLORS.violetText} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.settingTitle}>
                      {user.isPrivateProfile
                        ? tr("Private Account", "प्राइवेट अकाउंट")
                        : tr("Public Account", "पब्लिक अकाउंट")}
                    </Text>
                    <Text style={styles.settingSub}>
                      {user.isPrivateProfile
                        ? tr(
                            "Only approved followers see your activity",
                            "केवल स्वीकृत फ़ॉलोअर्स आपकी गतिविधि देख सकते हैं",
                          )
                        : tr(
                            "Anyone can follow and view your profile",
                            "कोई भी आपको फ़ॉलो और प्रोफ़ाइल देख सकता है",
                          )}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={Boolean(user.isPrivateProfile)}
                  disabled={privacyBusy}
                  onValueChange={(v) => void handleTogglePrivateAccount(v)}
                  trackColor={{
                    false: colors.borderStrong,
                    true: colors.brand,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Story Settings */}
              <View style={styles.subGroupBlock}>
                <Text style={styles.subGroupHeading}>
                  {tr("Story Settings", "स्टोरी सेटिंग्स")}
                </Text>
                <ItemRow
                  icon={<Sparkles size={17} color={COLORS.brand} />}
                  iconBg={COLORS.brandOrangeSoft}
                  title={tr("Story Settings", "स्टोरी सेटिंग्स")}
                  subtitle={tr(
                    "Close Friends, Hide Story From, Custom Lists, Replies, Reactions & Archive",
                    "क्लोज़ फ्रेंड्स, छुपाएं, कस्टम लिस्ट, रिप्लाई, रिएक्शन और आर्काइव",
                  )}
                  onPress={() => router.push("/story-settings" as never)}
                />
              </View>

              {/* Account Security */}
              <View style={styles.subGroupBlock}>
                <Text style={styles.subGroupHeading}>
                  {tr("Account Security", "अकाउंट सुरक्षा")}
                </Text>

                {/* Blocked Users */}
                <ItemRow
                  icon={<UserX size={17} color={colors.dangerText} />}
                  iconBg={colors.dangerBg}
                  title={tr(
                    `Blocked Users (${blockedUsers.length})`,
                    `ब्लॉक किए गए यूज़र्स (${blockedUsers.length})`,
                  )}
                  subtitle={tr(
                    "Manage blocked accounts",
                    "ब्लॉक किए गए अकाउंट प्रबंधित करें",
                  )}
                  onPress={() => setShowBlockedList((v) => !v)}
                  trailingAction={
                    <ChevronDown
                      size={17}
                      color={colors.muted}
                      style={
                        showBlockedList
                          ? { transform: [{ rotate: "180deg" }] }
                          : undefined
                      }
                    />
                  }
                />
                {showBlockedList ? (
                  <View style={styles.nestedCard}>
                    {blockedUsers.length === 0 ? (
                      <Text style={styles.emptyNote}>
                        {tr(
                          "You haven't blocked any accounts.",
                          "आपने किसी अकाउंट को ब्लॉक नहीं किया है।",
                        )}
                      </Text>
                    ) : (
                      blockedUsers.map((bu) => (
                        <View key={bu.id} style={styles.nestedTeamRow}>
                          <View
                            style={{
                              flex: 1,
                              minWidth: 0,
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 9,
                            }}
                          >
                            <TeamAvatar
                              name={bu.name}
                              logoUrl={bu.avatarUrl}
                              size={32}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={styles.nestedTeamName}
                                numberOfLines={1}
                              >
                                {bu.name}
                              </Text>
                              {bu.username ? (
                                <Text style={styles.emptyNote} numberOfLines={1}>
                                  @{bu.username}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                          <Pressable
                            disabled={unblockingId === bu.id}
                            onPress={() => {
                              void (async () => {
                                triggerLightHaptic();
                                setUnblockingId(bu.id);
                                try {
                                  await communityApi.toggleBlockUser(bu.id);
                                  setBlockedUsers((prev) =>
                                    prev.filter((u) => u.id !== bu.id),
                                  );
                                  showToast(
                                    tr(
                                      `${bu.name} unblocked.`,
                                      `${bu.name} अनब्लॉक हो गए।`,
                                    ),
                                    "ok",
                                    2500,
                                  );
                                } catch (err) {
                                  showToast(
                                    extractApiError(
                                      err,
                                      "Unable to unblock user.",
                                    ),
                                    "err",
                                    3200,
                                  );
                                } finally {
                                  setUnblockingId(null);
                                }
                              })();
                            }}
                            style={[
                              styles.smallPillBtn,
                              {
                                backgroundColor: colors.surfaceMuted,
                                borderWidth: 1,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.smallPillBtnText,
                                { color: colors.text },
                              ]}
                            >
                              {unblockingId === bu.id
                                ? "..."
                                : tr("Unblock", "अनब्लॉक")}
                            </Text>
                          </Pressable>
                        </View>
                      ))
                    )}
                  </View>
                ) : null}

                {/* Change Password */}
                <ItemRow
                  icon={<KeyRound size={17} color={COLORS.violetText} />}
                  iconBg={COLORS.violetLightBg}
                  title={tr("Change Password", "पासवर्ड बदलें")}
                  subtitle={tr(
                    "Update your account password",
                    "अपने अकाउंट का पासवर्ड अपडेट करें",
                  )}
                  onPress={() => setShowPasswordForm((v) => !v)}
                  trailingAction={
                    <ChevronDown
                      size={17}
                      color={colors.muted}
                      style={
                        showPasswordForm
                          ? { transform: [{ rotate: "180deg" }] }
                          : undefined
                      }
                    />
                  }
                />
                {showPasswordForm ? (
                  <View style={styles.nestedCard}>
                    <TextInput
                      value={currentPassword}
                      onChangeText={setCurrentPassword}
                      placeholder={tr("Current password", "वर्तमान पासवर्ड")}
                      placeholderTextColor={colors.muted}
                      secureTextEntry
                      style={styles.input}
                    />
                    <TextInput
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder={tr(
                        "New password (min 6 chars)",
                        "नया पासवर्ड (कम से कम 6 अक्षर)",
                      )}
                      placeholderTextColor={colors.muted}
                      secureTextEntry
                      style={styles.input}
                    />
                    <Pressable
                      onPress={() => void handleChangePassword()}
                      disabled={pwBusy}
                      style={[styles.primaryBtn, pwBusy && { opacity: 0.6 }]}
                    >
                      {pwBusy ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Lock size={15} color="#FFFFFF" />
                          <Text style={styles.primaryBtnText}>
                            {tr("Update Password", "पासवर्ड अपडेट करें")}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                ) : null}

                {/* Biometric App Lock (moved here from Broadcast Studio area) */}
                <View style={styles.settingSubRow}>
                  <View style={styles.settingSubLeft}>
                    <View
                      style={[
                        styles.settingIconBox,
                        { backgroundColor: colors.surfaceMuted },
                      ]}
                    >
                      <Lock size={17} color={colors.textBody} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.settingTitle}>{biometricLabel}</Text>
                      <Text style={styles.settingSub}>
                        {tr(
                          "Protect your account with device biometrics",
                          "डिवाइस लॉक से अपना अकाउंट सुरक्षित रखें",
                        )}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={biometricEnabled}
                    onValueChange={(next) => {
                      void (async () => {
                        if (next) {
                          const ok = await promptBiometricAuth(
                            tr("Enable MaidanLive Lock", "लॉक चालू करें"),
                          );
                          if (!ok) return;
                        }
                        setBiometricEnabled(next);
                        await setBiometricLockEnabled(next);
                        showToast(
                          next
                            ? tr(
                                "Biometric lock enabled",
                                "बायोमेट्रिक लॉक चालू हो गया",
                              )
                            : tr(
                                "Biometric lock disabled",
                                "बायोमेट्रिक लॉक बंद हो गया",
                              ),
                          "ok",
                          2200,
                        );
                      })();
                    }}
                    trackColor={{
                      false: colors.borderStrong,
                      true: colors.brand,
                    }}
                    thumbColor={colors.white}
                  />
                </View>

                {/* Two-Factor Authentication (2FA) — Real backend endpoints */}
                <ItemRow
                  icon={<ShieldCheck size={17} color={COLORS.emeraldLightText} />}
                  iconBg={COLORS.emeraldLightBg}
                  title={tr("Two-Factor Authentication (2FA)", "टू-फ़ैक्टर ऑथेंटिकेशन (2FA)")}
                  subtitle={
                    user.totpEnabled || user.twoFactorEnabled
                      ? tr(
                          "Enabled (Admin Portal login)",
                          "चालू (एडमिन पोर्टल लॉगिन)",
                        )
                      : tr(
                          "Off · TOTP setup (Admin Portal scope)",
                          "बंद · TOTP सेटअप",
                        )
                  }
                  onPress={() => setTwoFactorOpen(true)}
                />

                {/* Active Sessions — Real backend endpoints */}
                <ItemRow
                  icon={<MonitorSmartphone size={17} color={COLORS.skyText} />}
                  iconBg={COLORS.skyLightBg}
                  title={tr("Active Sessions", "सक्रिय सेशन")}
                  subtitle={tr(
                    "View & sign out logged-in devices",
                    "लॉग-इन डिवाइस देखें और हटाएं",
                  )}
                  onPress={() => setSessionsOpen(true)}
                />

                {/* Connected Accounts — Honestly unavailable */}
                <UnavailableRow
                  icon={<Link2 size={17} color={colors.muted} />}
                  title={tr("Manage Connected Accounts", "जुड़े हुए अकाउंट")}
                  subtitle={tr(
                    "Unavailable — account linking API is not available yet",
                    "अनुपलब्ध — अकाउंट लिंकिंग अभी उपलब्ध नहीं है",
                  )}
                />
              </View>

              {/* Account Management (separated from Sign Out) */}
              <View style={styles.subGroupBlock}>
                <Text style={styles.subGroupHeading}>
                  {tr("Account Management", "अकाउंट प्रबंधन")}
                </Text>
                <UnavailableRow
                  icon={<UserMinus size={17} color={colors.muted} />}
                  title={tr("Deactivate Account", "अकाउंट निष्क्रिय करें")}
                  subtitle={tr(
                    "Unavailable — self-service deactivation isn't supported yet",
                    "अनुपलब्ध — स्वयं निष्क्रिय करने की सुविधा अभी नहीं है",
                  )}
                />
                <UnavailableRow
                  icon={<ShieldAlert size={17} color={colors.muted} />}
                  title={tr("Delete Account", "अकाउंट हटाएं")}
                  subtitle={tr(
                    "Unavailable — self-service deletion isn't supported yet",
                    "अनुपलब्ध — स्वयं हटाने की सुविधा अभी नहीं है",
                  )}
                />
              </View>
            </SectionCard>

            {/* ══════════════════════════════════════════════════
                6. COMPACT FOOTER
               ══════════════════════════════════════════════════ */}
            <View style={styles.footerCard}>
              <View style={styles.footerLinksRow}>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setInfoDoc("help");
                  }}
                  style={styles.footerLinkBtn}
                >
                  <HelpCircle size={14} color={colors.muted} />
                  <Text style={styles.footerLinkText}>
                    {tr("Help & Support", "सहायता")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setInfoDoc("terms");
                  }}
                  style={styles.footerLinkBtn}
                >
                  <FileText size={14} color={colors.muted} />
                  <Text style={styles.footerLinkText}>
                    {tr("Terms", "शर्तें")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setInfoDoc("privacy");
                  }}
                  style={styles.footerLinkBtn}
                >
                  <Shield size={14} color={colors.muted} />
                  <Text style={styles.footerLinkText}>
                    {tr("Privacy", "गोपनीयता")}
                  </Text>
                </Pressable>
              </View>

              {confirmLogout ? (
                <View style={styles.confirmCard}>
                  <Text style={styles.confirmText}>
                    {tr(
                      "Sign out from this device?",
                      "इस डिवाइस से साइन आउट करें?",
                    )}
                  </Text>
                  <View style={styles.pairBtns}>
                    <Pressable
                      onPress={() => setConfirmLogout(false)}
                      style={[styles.cancelBtn, { flex: 1 }]}
                    >
                      <Text style={styles.cancelBtnText}>
                        {tr("Cancel", "रद्द करें")}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setConfirmLogout(false);
                        void logout();
                      }}
                      style={[styles.logoutBtn, { flex: 1 }]}
                    >
                      <LogOut size={16} color={COLORS.dangerText} />
                      <Text style={styles.logoutText}>
                        {tr("Confirm", "पुष्टि करें")}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setConfirmLogout(true);
                  }}
                  style={({ pressed }) => [
                    styles.logoutBtn,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <LogOut size={16} color={COLORS.dangerText} />
                  <Text style={styles.logoutText}>
                    {tr("Sign Out", "साइन आउट")}
                  </Text>
                </Pressable>
              )}
            </View>

            <EditProfileModal
              visible={editOpen}
              user={user}
              onClose={() => setEditOpen(false)}
              onSaved={(updated) => {
                setUser(updated);
                setBanner({
                  type: "ok",
                  text: tr(
                    "Profile updated successfully.",
                    "प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।",
                  ),
                });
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
          <>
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
              <MenuLink
                icon={<Film size={17} color={COLORS.brand} />}
                label={tr("Replays & Highlights", "रीप्ले और हाइलाइट्स")}
                onPress={() => router.push("/replays")}
              />
              <MenuLink
                icon={<CalendarDays size={17} color={COLORS.brand} />}
                label={tr("Match Calendar", "मैच कैलेंडर")}
                onPress={() => router.push("/calendar")}
              />
              <MenuLink
                icon={<Award size={17} color={COLORS.brand} />}
                label={tr("Leaderboards", "लीडरबोर्ड")}
                onPress={() => router.push("/leaderboards")}
              />
              <MenuLink
                icon={<Users size={17} color={COLORS.brand} />}
                label={tr("Teams & Clubs", "टीमें और क्लब")}
                onPress={() => router.push("/teams")}
              />
              <MenuLink
                icon={<UserCheck size={17} color={COLORS.brand} />}
                label={tr("Players Directory", "खिलाड़ी डायरेक्टरी")}
                onPress={() => router.push("/players")}
              />
              <MenuLink
                icon={<GraduationCap size={17} color={COLORS.indigoText} />}
                label={tr("Sports Academies", "स्पोर्ट्स एकेडमी")}
                onPress={() => router.push("/academies")}
              />
              <MenuLink
                icon={<Newspaper size={17} color={COLORS.brand} />}
                label={tr("Community Updates", "कम्युनिटी अपडेट")}
                onPress={() => router.push("/updates")}
                last
              />
            </View>

            <View style={styles.footerCard}>
              <View style={styles.footerLinksRow}>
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
                  <Text style={styles.footerLinkText}>
                    {tr("Terms", "शर्तें")}
                  </Text>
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
            </View>

            <ProfileInfoModal
              docKey={infoDoc}
              onClose={() => setInfoDoc(null)}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* SECTION CARD */
function SectionCard({
  title,
  subtitle,
  icon,
  iconBg,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBg: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <View style={styles.accordionCard}>
      <Pressable onPress={onToggle} style={styles.accordionHeader}>
        <View style={styles.cardLeft}>
          <View style={[styles.cardIconBox, { backgroundColor: iconBg }]}>
            {icon}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardSub} numberOfLines={2}>
              {subtitle}
            </Text>
          </View>
        </View>
        <ChevronDown
          size={19}
          color={COLORS.lightMuted}
          style={expanded ? { transform: [{ rotate: "180deg" }] } : undefined}
        />
      </Pressable>
      {expanded ? <View style={styles.accordionBody}>{children}</View> : null}
    </View>
  );
}

/* ITEM ROW */
function ItemRow({
  icon,
  iconBg,
  title,
  subtitle,
  badge,
  onPress,
  trailingAction,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  onPress: () => void;
  trailingAction?: React.ReactNode;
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
        styles.settingSubRow,
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.settingSubLeft}>
        <View style={[styles.settingIconBox, { backgroundColor: iconBg }]}>
          {icon}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.settingTitle} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.settingSub} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.rowRight}>
        {badge}
        {trailingAction ? (
          trailingAction
        ) : (
          <ChevronRight size={17} color={COLORS.lightMuted} />
        )}
      </View>
    </Pressable>
  );
}

/* UNAVAILABLE ROW — honest non-fake placeholder for unsupported backend features */
function UnavailableRow({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  return (
    <View style={[styles.settingSubRow, { opacity: 0.72 }]}>
      <View style={styles.settingSubLeft}>
        <View
          style={[
            styles.settingIconBox,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          {icon}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.settingTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.settingSub} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </View>
      <View style={styles.unavailableChip}>
        <Text style={styles.unavailableChipText}>
          {tr("Soon", "जल्द")}
        </Text>
      </View>
    </View>
  );
}

/* MENU LINK */
function MenuLink({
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

/* STYLES */
function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    center: {
      flex: 1,
      backgroundColor: COLORS.lightBg,
      alignItems: "center",
      justifyContent: "center",
    },
    container: { flex: 1, backgroundColor: COLORS.lightBg },
    scrollContent: { padding: 14, paddingBottom: 32, gap: 11 },

    heroCard: {
      borderRadius: 22,
      overflow: "hidden",
      backgroundColor: "#0F172A",
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 16,
      elevation: 6,
    },
    heroBgImage: { borderRadius: 22 },
    heroOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(8, 15, 32, 0.74)",
    },
    heroInner: {
      padding: 15,
      gap: 12,
    },
    heroTopRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    heroAvatarRing: {
      borderRadius: 34,
      borderWidth: 2,
      borderColor: "rgba(255,255,255,0.38)",
      overflow: "hidden",
    },
    heroIdentity: { flex: 1, minWidth: 0, gap: 2 },
    nameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
    heroName: {
      color: "#FFFFFF",
      fontSize: 18,
      fontWeight: "800",
      letterSpacing: -0.3,
      flexShrink: 1,
    },
    heroHandle: {
      color: "rgba(226, 232, 240, 0.88)",
      fontSize: 12.5,
      fontWeight: "500",
    },
    heroStatsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 4,
    },
    heroStatText: {
      color: "rgba(226, 232, 240, 0.9)",
      fontSize: 12,
      fontWeight: "500",
    },
    heroStatNum: {
      color: "#FFFFFF",
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    heroStatDot: {
      color: "rgba(226, 232, 240, 0.65)",
      fontSize: 12,
      fontWeight: "700",
    },
    heroActionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },
    heroPrimaryAction: {
      flex: 1,
      minHeight: 36,
      borderRadius: 10,
      backgroundColor: "#FFF4EA",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingHorizontal: 8,
    },
    heroPrimaryActionText: {
      color: "#C2410C",
      fontSize: 12,
      fontWeight: "800",
    },
    heroGhostAction: {
      flex: 1,
      minHeight: 36,
      borderRadius: 10,
      backgroundColor: "rgba(255,255,255,0.14)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.28)",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingHorizontal: 8,
    },
    heroGhostActionText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "700",
    },

    banner: { borderRadius: 12, padding: 11, borderWidth: 1 },
    bannerOk: {
      backgroundColor: COLORS.emeraldLightBg,
      borderColor: "#A7F3D0",
    },
    bannerErr: {
      backgroundColor: COLORS.dangerLightBg,
      borderColor: COLORS.dangerLightBorder,
    },
    bannerText: { fontSize: 12.5, fontWeight: "700" },

    sectionCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      padding: 14,
      gap: 6,
    },
    cardLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minWidth: 0,
    },
    cardIconBox: {
      width: 42,
      height: 42,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    cardTitle: {
      color: COLORS.lightText,
      fontSize: 15,
      fontWeight: "800",
      letterSpacing: -0.2,
    },
    cardSub: {
      color: COLORS.lightMuted,
      fontSize: 12,
      marginTop: 1,
      lineHeight: 16,
    },

    accordionCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      overflow: "hidden",
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
      elevation: 2,
    },
    accordionHeader: {
      paddingHorizontal: 14,
      paddingVertical: 13,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    accordionBody: {
      borderTopWidth: 1,
      borderTopColor: COLORS.lightBorderSoft,
      paddingHorizontal: 12,
      paddingVertical: 12,
      gap: 8,
    },

    subGroupBlock: {
      marginTop: 6,
      paddingTop: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.lightBorder,
      gap: 8,
    },
    subGroupHeading: {
      color: COLORS.lightMuted,
      fontSize: 11.5,
      fontWeight: "800",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      paddingHorizontal: 2,
    },
    roleNoteCard: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
      backgroundColor: COLORS.brandOrangeSoft,
      alignSelf: "flex-start",
    },
    roleNoteText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: COLORS.brandOrangeDark,
    },

    settingSubRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      backgroundColor: COLORS.lightSubtle,
      borderRadius: 13,
      padding: 10,
    },
    settingSubLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minWidth: 0,
    },
    settingIconBox: {
      width: 36,
      height: 36,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    settingTitle: {
      color: COLORS.lightText,
      fontSize: 13.5,
      fontWeight: "700",
    },
    settingSub: {
      color: COLORS.lightMuted,
      fontSize: 11.5,
      lineHeight: 15,
      marginTop: 1,
    },
    rowRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },

    countBadge: {
      minWidth: 24,
      height: 22,
      borderRadius: 11,
      backgroundColor: COLORS.brand,
      paddingHorizontal: 7,
      alignItems: "center",
      justifyContent: "center",
    },
    countBadgeText: {
      color: "#FFFFFF",
      fontSize: 11.5,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    neutralCountPill: {
      minWidth: 24,
      height: 22,
      borderRadius: 11,
      backgroundColor: COLORS.lightBorderSoft,
      paddingHorizontal: 7,
      alignItems: "center",
      justifyContent: "center",
    },
    neutralCountText: {
      color: COLORS.lightTextBody,
      fontSize: 11.5,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    miniActionBtn: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      alignItems: "center",
      justifyContent: "center",
    },

    inlineTeamBuckets: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      paddingHorizontal: 2,
    },
    bucketChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
    },
    bucketChipText: {
      color: COLORS.lightTextBody,
      fontSize: 11.5,
      fontWeight: "700",
    },

    nestedCard: {
      backgroundColor: COLORS.lightSubtle,
      borderRadius: 13,
      padding: 11,
      gap: 8,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
    },
    nestedTeamRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 3,
    },
    nestedTeamName: {
      color: COLORS.lightText,
      fontSize: 13,
      fontWeight: "700",
    },
    emptyNote: {
      color: COLORS.lightMuted,
      fontSize: 11.5,
    },
    innerDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: COLORS.lightBorder,
      marginVertical: 2,
    },
    smallPillBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 8,
    },
    smallPillBtnText: {
      fontSize: 11.5,
      fontWeight: "800",
    },

    quickLinksWrap: {
      marginTop: 4,
      paddingTop: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.lightBorder,
      gap: 7,
    },
    quickLinksRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
    },
    quickChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 9,
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
    },
    quickChipText: {
      color: COLORS.lightText,
      fontSize: 12,
      fontWeight: "700",
    },

    accentBox: {
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderRadius: 13,
      backgroundColor: COLORS.lightSubtle,
      gap: 8,
    },
    accentRow: {
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
      flexWrap: "wrap",
    },
    accentDot: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },

    langToggle: {
      flexDirection: "row",
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      borderRadius: 10,
      padding: 2,
    },
    langChip: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      color: COLORS.lightMuted,
      fontSize: 11.5,
      fontWeight: "800",
      overflow: "hidden",
    },
    langChipActive: { backgroundColor: COLORS.brand, color: "#FFFFFF" },

    clearCacheBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
      backgroundColor: COLORS.brandOrangeSoft,
    },
    clearCacheText: {
      color: COLORS.brand,
      fontSize: 11.5,
      fontWeight: "800",
    },

    prefRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 4,
    },
    prefRowBorder: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.lightBorder,
    },
    prefLabel: {
      color: COLORS.lightTextBody,
      fontSize: 13,
      fontWeight: "600",
      flex: 1,
    },

    unavailableChip: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 7,
      backgroundColor: COLORS.surfaceMuted,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
    },
    unavailableChipText: {
      color: COLORS.lightMuted,
      fontSize: 10.5,
      fontWeight: "700",
    },

    footerCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      padding: 12,
      gap: 10,
      marginTop: 2,
    },
    footerLinksRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
      gap: 6,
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

    input: {
      height: 44,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      backgroundColor: COLORS.surface,
      paddingHorizontal: 12,
      color: COLORS.lightText,
      fontSize: 13.5,
    },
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

    pairBtns: { flexDirection: "row", alignItems: "center", gap: 7 },
    confirmCard: {
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.dangerLightBorder,
      borderRadius: 14,
      padding: 12,
      gap: 10,
    },
    confirmText: {
      color: COLORS.lightText,
      fontSize: 13.5,
      fontWeight: "700",
      textAlign: "center",
    },
    cancelBtn: {
      height: 44,
      borderRadius: 12,
      backgroundColor: COLORS.lightBorderSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelBtnText: {
      color: COLORS.lightTextBody,
      fontSize: 13.5,
      fontWeight: "700",
    },
    logoutBtn: {
      height: 46,
      borderRadius: 14,
      backgroundColor: COLORS.dangerLightBg,
      borderWidth: 1,
      borderColor: COLORS.dangerLightBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
    logoutText: { color: COLORS.dangerText, fontSize: 14, fontWeight: "800" },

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
    sectionLabel: {
      color: COLORS.lightMuted,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.3,
    },
  });

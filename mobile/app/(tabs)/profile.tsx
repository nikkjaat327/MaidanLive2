import { useCallback, useEffect, useState, useMemo, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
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
import {
  Archive,
  ArrowRight,
  Award,
  BadgeCheck,
  Bell,
  Bookmark,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Film,
  GraduationCap,
  Heart,
  IdCard,
  Languages,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Newspaper,
  Pencil,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Trophy,
  User,
  UserCheck,
  UserPlus,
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
import { triggerLightHaptic } from "../../src/utils/haptics";
import {
  checkBiometricAvailability,
  isBiometricLockEnabled,
  promptBiometricAuth,
  setBiometricLockEnabled,
} from "../../src/utils/biometricLock";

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

type AccordionKey = "alerts" | "appearance" | "explore" | "security";

export default function ProfileTabScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { user, loading, logout, refreshProfile, setUser } = useAuth();
  const { isDark, setMode, accentKey, setAccentKey, accent, colors } =
    useTheme();
  const { language, setLanguage, tr } = useLanguage();
  const { showToast } = useToast();

  const [refreshing, setRefreshing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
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
  const [playerSummary, setPlayerSummary] = useState<MyPlayerSummary | null>(
    null,
  );
  const [academyOwnedCount, setAcademyOwnedCount] = useState(0);
  const [academyUnread, setAcademyUnread] = useState(0);
  const [followRequests, setFollowRequests] = useState<FollowRequestItem[]>([]);
  const [followReqBusy, setFollowReqBusy] = useState<Record<string, "ACCEPT" | "REJECT" | undefined>>({});
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState("Biometric App Lock");
  const [blockedUsers, setBlockedUsers] = useState<
    Array<{
      id: string;
      name: string;
      username?: string;
      avatarUrl?: string;
    }>
  >([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const [openAccordion, setOpenAccordion] = useState<AccordionKey | null>(null);
  const alertPrefsOpen = openAccordion === "alerts";
  const appearanceOpen = openAccordion === "appearance";
  const exploreOpen = openAccordion === "explore";
  const securityOpen = openAccordion === "security";

  const toggleAccordion = useCallback((key: AccordionKey) => {
    triggerLightHaptic();
    setOpenAccordion((prev) => (prev === key ? null : key));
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

  // ══════════════════════════════════════════════════════════════
  // loadSummaries — savedCount matches SavedItemsModal exactly
  //   = posts + academies + savedTeams
  //   where savedTeams = allTeams.filter(t => followedIds.has(t.id))
  // ══════════════════════════════════════════════════════════════
  const loadSummaries = useCallback(async () => {
    if (!user) return;

    const [
      savedPostsRes,
      savedAcadRes,
      teamsRes,
      allTeamsRes, // ← NEW: same call SavedItemsModal makes
      playerRes,
      acadRes,
      reqsRes,
      blockedRes,
    ] = await Promise.allSettled([
      communityApi.listPosts({ savedOnly: true, limit: 1 }),
      academiesApi.getMyBookmarks(),
      teamsApi.getMyTeams(),
      teamsApi.listTeams(), // ← NEW
      playersApi.getMyPlayerSummary(),
      academiesApi.getMySummary(),
      communityApi.listFollowRequests(),
      communityApi.listBlockedUsers(),
    ]);

    const postSaved =
      savedPostsRes.status === "fulfilled" ? savedPostsRes.value.total : 0;
    const acadSaved =
      savedAcadRes.status === "fulfilled" ? savedAcadRes.value.length : 0;

    // EXACT same logic as SavedItemsModal:
    //   savedTeams = allTeams.filter(t => followedTeamIds.has(t.id))
    const followedIds = new Set(user.followedTeamIds || []);
    const allTeamsList =
      allTeamsRes.status === "fulfilled" ? allTeamsRes.value || [] : [];
    const teamSaved = allTeamsList.filter((t) => followedIds.has(t.id)).length;

    // Total now matches the modal byte-for-byte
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
  }, [loadSummaries]);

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
      setOpenAccordion(null);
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
            {/* HERO */}
            <ImageBackground
              source={STADIUM_BANNER}
              style={styles.heroCard}
              imageStyle={styles.heroBgImage}
              resizeMode="cover"
            >
              <View style={styles.heroOverlay} />
              <View style={styles.heroInner}>
                <View style={styles.heroAvatarRing}>
                  <TeamAvatar
                    name={user.name}
                    logoUrl={user.avatarUrl}
                    size={72}
                  />
                </View>

                <View style={styles.heroBody}>
                  <View style={styles.heroTopLine}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.heroName} numberOfLines={1}>
                          {user.name}
                        </Text>
                        {playerSummary?.hasVerificationBadge ||
                        user.isVerifiedPlayer ? (
                          <BadgeCheck size={18} color="#34D399" />
                        ) : null}
                      </View>
                      <Text style={styles.heroSub} numberOfLines={1}>
                        {user.username ? `@${user.username}` : user.email}
                      </Text>
                    </View>

                    <View style={styles.heroIconActions}>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          setEditOpen(true);
                        }}
                        style={styles.glassIconBtn}
                        accessibilityLabel="Edit profile"
                      >
                        <Pencil size={15} color="#FFFFFF" strokeWidth={2.2} />
                      </Pressable>
                      <Pressable
                        onPress={() => void handleShareProfile()}
                        style={styles.glassIconBtn}
                        accessibilityLabel="Share profile"
                      >
                        <Share2 size={15} color="#FFFFFF" strokeWidth={2.2} />
                      </Pressable>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push(
                        `/users/${encodeURIComponent(
                          user.username || user.id,
                        )}`,
                      );
                    }}
                    style={styles.myProfilePill}
                  >
                    <User size={13} color="#C2410C" />
                    <Text style={styles.myProfilePillText}>
                      {tr("My Profile", "मेरी प्रोफ़ाइल")}
                    </Text>
                    <ArrowRight size={13} color="#C2410C" />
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

            {/* FOLLOW REQUESTS */}
            {followRequests.length > 0 ? (
              <View style={styles.sectionCard}>
                <View style={[styles.reqTitleRow, { justifyContent: "space-between" }]}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
                    <View style={styles.reqIconBadge}>
                      <UserPlus size={15} color={COLORS.brandOrangeDark} />
                    </View>
                    <Text style={styles.reqTitle}>
                      {tr("Pending Follow Requests", "लंबित फ़ॉलो अनुरोध")} (
                      {followRequests.length})
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/follow-requests" as never);
                    }}
                    hitSlop={8}
                    style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: COLORS.brand }}>
                      {tr("View All", "सभी देखें")}
                    </Text>
                    <ArrowRight size={13} color={COLORS.brand} />
                  </Pressable>
                </View>
                <View style={{ gap: 8 }}>
                  {followRequests.slice(0, 4).map((req) => {
                    const busy = followReqBusy[req.userId];
                    return (
                      <View key={req.userId} style={styles.reqItem}>
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            router.push(
                              `/users/${encodeURIComponent(
                                req.username || req.userId,
                              )}`,
                            );
                          }}
                          style={styles.reqUserRow}
                        >
                          <TeamAvatar
                            name={req.name}
                            logoUrl={req.avatarUrl}
                            size={38}
                          />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                              <Text style={styles.reqName} numberOfLines={1}>
                                {req.name}
                              </Text>
                              {req.isVerified ? (
                                <BadgeCheck size={13} color="#0EA5E9" />
                              ) : null}
                            </View>
                            {req.username ? (
                              <Text style={styles.reqHandle} numberOfLines={1}>
                                @{req.username}
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>
                        <View style={styles.reqBtns}>
                          <Pressable
                            disabled={Boolean(busy)}
                            onPress={() =>
                              void handleRespondFollowReq(req.userId, "ACCEPT")
                            }
                            style={[styles.acceptBtn, busy ? { opacity: 0.65 } : null]}
                          >
                            {busy === "ACCEPT" ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                              <Check size={13} color="#FFFFFF" strokeWidth={2.6} />
                            )}
                            <Text style={styles.acceptBtnText}>
                              {tr("Accept", "स्वीकार करें")}
                            </Text>
                          </Pressable>
                          <Pressable
                            disabled={Boolean(busy)}
                            onPress={() =>
                              void handleRespondFollowReq(req.userId, "REJECT")
                            }
                            style={[styles.declineBtn, busy ? { opacity: 0.65 } : null]}
                          >
                            {busy === "REJECT" ? (
                              <ActivityIndicator size="small" color={colors.text} />
                            ) : null}
                            <Text style={styles.declineBtnText}>
                              {tr("Reject", "अस्वीकार")}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* FOLLOW REQUESTS MENU LINK */}
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                router.push("/follow-requests" as never);
              }}
              style={({ pressed }) => [
                styles.uniformCard,
                pressed && { opacity: 0.92 },
              ]}
            >
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.cardIconBox,
                    { backgroundColor: isDark ? "rgba(99,102,241,0.18)" : "#EEF2FF" },
                  ]}
                >
                  <UserPlus size={20} color="#4F46E5" />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>
                    {tr("Follow Requests", "फ़ॉलो अनुरोध")}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={1}>
                    {user.isPrivateProfile
                      ? tr(
                          "Private account · Manage pending & sent requests.",
                          "प्राइवेट अकाउंट · लंबित और भेजे गए अनुरोध देखें।",
                        )
                      : tr(
                          "Review received & sent follow requests.",
                          "प्राप्त और भेजे गए फ़ॉलो अनुरोध देखें।",
                        )}
                  </Text>
                </View>
              </View>
              <View style={styles.cardRightRow}>
                {followRequests.length > 0 ? (
                  <View style={[styles.bigCountPill, { backgroundColor: COLORS.brand }]}>
                    <Text style={[styles.bigCountPillText, { color: "#FFFFFF" }]}>
                      {followRequests.length}
                    </Text>
                  </View>
                ) : null}
                <ChevronRight size={20} color={COLORS.lightMuted} />
              </View>
            </Pressable>

            {/* SAVED — count now matches modal */}
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setSavedOpen(true);
              }}
              style={({ pressed }) => [
                styles.uniformCard,
                pressed && { opacity: 0.92 },
              ]}
            >
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.cardIconBox,
                    { backgroundColor: COLORS.brandOrangeSoft },
                  ]}
                >
                  <Bookmark size={20} color={COLORS.brand} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>
                    {tr("Saved", "सेव किया गया")}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={1}>
                    {savedCount === 0
                      ? tr(
                          "Nothing saved yet — tap a bookmark to start.",
                          "अभी कुछ भी सेव नहीं — बुकमार्क दबाएं।",
                        )
                      : tr(
                          `${savedCount} ${
                            savedCount === 1 ? "item" : "items"
                          } saved — posts, reels & more.`,
                          `${savedCount} आइटम सेव किए गए — पोस्ट, रील्स और बहुत कुछ।`,
                        )}
                  </Text>
                </View>
              </View>
              <View style={styles.cardRightRow}>
                <View style={styles.bigCountPill}>
                  <Text style={styles.bigCountPillText}>{savedCount}</Text>
                </View>
                <ChevronRight size={20} color={COLORS.lightMuted} />
              </View>
            </Pressable>

            {/* TOURNAMENT APPLICATIONS */}
            <View style={styles.uniformCard}>
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.cardIconBox,
                    { backgroundColor: COLORS.brandOrangeSoft },
                  ]}
                >
                  <Trophy size={20} color={COLORS.brand} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>
                    {tr("Tournament Applications", "टूर्नामेंट आवेदन")}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={2}>
                    {tr(
                      "Track, verify and get refund updates.",
                      "ट्रैक करें, सत्यापित करें और रिफंड अपडेट पाएं।",
                    )}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  router.push("/(tabs)/tournaments?tab=my-applications");
                }}
                style={({ pressed }) => [
                  styles.squareBtnNeutral,
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityLabel="Tournament Applications"
              >
                <ArrowRight size={16} color={COLORS.lightText} />
              </Pressable>
            </View>

            {/* MY TEAMS */}
            <View style={styles.uniformCard}>
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.cardIconBox,
                    { backgroundColor: COLORS.emeraldLightBg },
                  ]}
                >
                  <Users size={20} color={COLORS.emeraldLightText} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>
                    {tr("My Teams & Squad Invites", "मेरी टीमें और आमंत्रण")}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={2}>
                    {myTeamsCount > 0
                      ? tr(
                          `View and manage ${myTeamsCount} squad(s) & invites.`,
                          `${myTeamsCount} टीम और आमंत्रण देखें व प्रबंधित करें।`,
                        )
                      : tr(
                          "View and manage team invitations.",
                          "टीम आमंत्रण देखें और प्रबंधित करें।",
                        )}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  router.push("/teams?tab=my-teams");
                }}
                style={({ pressed }) => [
                  styles.squareBtnOrange,
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityLabel="My Teams"
              >
                <ArrowRight size={16} color="#FFFFFF" />
              </Pressable>
            </View>

            {/* STUDIO, LIVE SCORER & ADMIN HUB */}
            <View style={styles.uniformCard}>
              <View style={styles.cardLeft}>
                <View style={[styles.cardIconBox, { backgroundColor: colors.brandSoft }]}>
                  <ShieldCheck size={20} color={colors.brand} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>
                    {tr("Broadcast & Scorer Studio", "ब्रॉडकास्ट और स्कोरर स्टूडियो")}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={2}>
                    {tr("Live scorer, OBS control & organizer portals", "लाइव स्कोरिंग, OBS और एडमिन पोर्टल")}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  router.push("/studio" as never);
                }}
                style={({ pressed }) => [
                  styles.squareBtnOrange,
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityLabel="Open Studio Hub"
              >
                <ArrowRight size={16} color="#FFFFFF" />
              </Pressable>
            </View>

            {/* BIOMETRIC APP LOCK */}
            <View style={styles.uniformCard}>
              <View style={styles.cardLeft}>
                <View style={[styles.cardIconBox, { backgroundColor: colors.surfaceMuted }]}>
                  <Lock size={20} color={colors.textBody} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>{biometricLabel}</Text>
                  <Text style={styles.cardSub} numberOfLines={2}>
                    {tr("Protect your account with device biometrics", "डिवाइस लॉक से अपना अकाउंट सुरक्षित रखें")}
                  </Text>
                </View>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={(next) => {
                  void (async () => {
                    if (next) {
                      const ok = await promptBiometricAuth(tr("Enable MaidanLive Lock", "लॉक चालू करें"));
                      if (!ok) return;
                    }
                    setBiometricEnabled(next);
                    await setBiometricLockEnabled(next);
                    showToast(
                      next
                        ? tr("Biometric lock enabled", "बायोमेट्रिक लॉक चालू हो गया")
                        : tr("Biometric lock disabled", "बायोमेट्रिक लॉक बंद हो गया"),
                      "ok",
                      2200
                    );
                  })();
                }}
                trackColor={{ false: colors.borderStrong, true: colors.brand }}
                thumbColor={colors.white}
              />
            </View>

            {/* ARCHIVED TEAMS */}
            {archivedTeams.length > 0 ? (
              <View
                style={[
                  styles.uniformCard,
                  { flexDirection: "column", alignItems: "stretch", gap: 10 },
                ]}
              >
                <View style={styles.cardLeft}>
                  <View
                    style={[
                      styles.cardIconBox,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <Archive size={18} color={colors.textBody} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.cardTitle}>
                      {tr(
                        `Archived Teams (${archivedTeams.length})`,
                        `आर्काइव टीमें (${archivedTeams.length})`,
                      )}
                    </Text>
                    <Text style={styles.cardSub}>
                      {tr(
                        "Tap Unarchive to bring a team back active.",
                        "टीम को सक्रिय करने के लिए अनआर्काइव करें।",
                      )}
                    </Text>
                  </View>
                </View>
                {archivedTeams.map((t) => (
                  <View
                    key={t.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingTop: 6,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                    }}
                  >
                    <Pressable
                      onPress={() =>
                        router.push(`/teams/${encodeURIComponent(t.id)}`)
                      }
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <Text
                        style={[styles.cardTitle, { fontSize: 13 }]}
                        numberOfLines={1}
                      >
                        {t.name}
                      </Text>
                      {t.sportType ? (
                        <Text style={styles.cardSub}>{t.sportType}</Text>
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
                            extractApiError(err, "Unable to unarchive team."),
                            "err",
                            3500,
                          );
                        } finally {
                          setTeamActionId(null);
                        }
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 8,
                        backgroundColor: colors.brandSoft,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "800",
                          color: colors.brand,
                        }}
                      >
                        {teamActionId === t.id
                          ? "..."
                          : tr("Unarchive", "अनआर्काइव")}
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            {/* DELETED TEAMS */}
            {deletedTeams.length > 0 ? (
              <View
                style={[
                  styles.uniformCard,
                  { flexDirection: "column", alignItems: "stretch", gap: 10 },
                ]}
              >
                <View style={styles.cardLeft}>
                  <View
                    style={[
                      styles.cardIconBox,
                      { backgroundColor: colors.dangerBg },
                    ]}
                  >
                    <Trash2 size={18} color={colors.dangerText} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.cardTitle}>
                      {tr(
                        `Deleted Teams (${deletedTeams.length})`,
                        `हटाई गई टीमें (${deletedTeams.length})`,
                      )}
                    </Text>
                    <Text style={styles.cardSub}>
                      {tr(
                        "Auto-deleted after 7 days. Restore anytime before expiry.",
                        "7 दिनों में स्थायी रूप से हट जाएगी।",
                      )}
                    </Text>
                  </View>
                </View>
                {deletedTeams.map((t) => (
                  <View
                    key={t.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingTop: 6,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={[styles.cardTitle, { fontSize: 13 }]}
                        numberOfLines={1}
                      >
                        {t.name}
                      </Text>
                      {t.sportType ? (
                        <Text style={styles.cardSub}>{t.sportType}</Text>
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
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 8,
                        backgroundColor: colors.emeraldSoft,
                      }}
                    >
                      <RotateCcw size={12} color={colors.emerald} />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "800",
                          color: colors.emerald,
                        }}
                      >
                        {teamActionId === t.id
                          ? "..."
                          : tr("Restore", "रीस्टोर")}
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            {/* VERIFIED PLAYER ID */}
            <View style={styles.uniformCard}>
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.cardIconBox,
                    { backgroundColor: COLORS.emeraldLightBg },
                  ]}
                >
                  {playerSummary?.isApproved ? (
                    <ShieldCheck size={20} color={COLORS.emeraldLightText} />
                  ) : (
                    <UserCheck size={20} color={COLORS.emeraldLightText} />
                  )}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>
                    {playerSummary?.isApproved
                      ? playerSummary.hasVerificationBadge
                        ? tr("Verified Player ID", "सत्यापित प्लेयर आईडी")
                        : tr("Player ID", "प्लेयर आईडी")
                      : tr("Register as a Player", "खिलाड़ी के रूप में जुड़ें")}
                  </Text>
                  {playerSummary?.isApproved && playerSummary.uniquePlayerId ? (
                    <View style={styles.playerIdPill}>
                      <Text style={styles.playerIdPillText}>
                        {playerSummary.uniquePlayerId}
                      </Text>
                      {playerSummary.hasVerificationBadge ? (
                        <CheckCircle2 size={13} color="#16A34A" />
                      ) : null}
                    </View>
                  ) : (
                    <Text style={styles.cardSub} numberOfLines={2}>
                      {playerSummary?.hasProfile
                        ? tr(
                            `Status: ${(
                              playerSummary.approvalStatus || ""
                            ).replace(/_/g, " ")}`,
                            `स्थिति: ${(
                              playerSummary.approvalStatus || ""
                            ).replace(/_/g, " ")}`,
                          )
                        : tr(
                            "Get your MLP ID & verified QR card.",
                            "अपनी MLP आईडी और सत्यापित QR कार्ड पाएं।",
                          )}
                    </Text>
                  )}
                </View>
              </View>
              {playerSummary?.isApproved ? (
                <View style={styles.pairBtns}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/my-player-id");
                    }}
                    style={[
                      styles.squareBtnNeutral,
                      { backgroundColor: COLORS.emeraldLightBg },
                    ]}
                    accessibilityLabel="My Player ID"
                  >
                    <IdCard size={16} color={COLORS.emeraldLightText} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/players/register");
                    }}
                    style={styles.squareBtnBorder}
                    accessibilityLabel="Edit Player Profile"
                  >
                    <Pencil size={15} color={COLORS.lightText} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    router.push("/players/register");
                  }}
                  style={styles.squareBtnNeutral}
                  accessibilityLabel="Register as Player"
                >
                  {playerSummary?.hasProfile ? (
                    <Pencil size={15} color={COLORS.lightText} />
                  ) : (
                    <ArrowRight size={16} color={COLORS.lightText} />
                  )}
                </Pressable>
              )}
            </View>

            {/* ACADEMY PORTAL */}
            <View style={styles.uniformCard}>
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.cardIconBox,
                    { backgroundColor: COLORS.indigoLightBg },
                  ]}
                >
                  <GraduationCap size={20} color={COLORS.indigoText} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>
                    {tr("Sports Academy Portal", "स्पोर्ट्स एकेडमी पोर्टल")}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={2}>
                    {academyOwnedCount > 0
                      ? tr(
                          `Managing ${academyOwnedCount} listing(s)${
                            academyUnread > 0
                              ? ` · ${academyUnread} unread`
                              : ""
                          }.`,
                          `${academyOwnedCount} एकेडमी प्रबंधित${
                            academyUnread > 0 ? ` · ${academyUnread} अपठित` : ""
                          }।`,
                        )
                      : tr(
                          "Explore verified academies and register for training.",
                          "सत्यापित एकेडमी खोजें और ट्रेनिंग के लिए जुड़ें।",
                        )}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  router.push(
                    academyOwnedCount > 0 ? "/my-academy" : "/academies",
                  );
                }}
                style={
                  academyOwnedCount > 0
                    ? ({ pressed }) => [
                        styles.squareBtnOrange,
                        pressed && { opacity: 0.85 },
                      ]
                    : ({ pressed }) => [
                        styles.squareBtnNeutral,
                        pressed && { opacity: 0.85 },
                      ]
                }
                accessibilityLabel="Sports Academy Portal"
              >
                <ArrowRight
                  size={16}
                  color={academyOwnedCount > 0 ? "#FFFFFF" : COLORS.lightText}
                />
              </Pressable>
            </View>

            {/* ALERT PREFERENCES */}
            <View style={styles.accordionCard}>
              <Pressable
                onPress={() => toggleAccordion("alerts")}
                style={styles.accordionHeader}
              >
                <View style={styles.cardLeft}>
                  <View
                    style={[
                      styles.cardIconBox,
                      { backgroundColor: COLORS.brandOrangeSoft },
                    ]}
                  >
                    <Settings size={20} color={COLORS.brand} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.cardTitle}>
                      {tr("Alert Preferences", "अलर्ट प्राथमिकताएं")}
                    </Text>
                    <Text style={styles.cardSub} numberOfLines={1}>
                      {tr(
                        "Choose what updates you want to receive.",
                        "चुनें कि आप कौन से अपडेट पाना चाहते हैं।",
                      )}
                    </Text>
                  </View>
                </View>
                <ChevronDown
                  size={19}
                  color={COLORS.lightMuted}
                  style={
                    alertPrefsOpen
                      ? { transform: [{ rotate: "180deg" }] }
                      : undefined
                  }
                />
              </Pressable>
              <AccordionContent expanded={alertPrefsOpen}>
                <View style={styles.accordionBody}>
                  {ALERT_PREF_ROWS.map((row) => (
                    <View key={row.key} style={styles.prefRow}>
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
              </AccordionContent>
            </View>

            {/* APPEARANCE & LANGUAGE */}
            <View style={styles.accordionCard}>
              <Pressable
                onPress={() => toggleAccordion("appearance")}
                style={styles.accordionHeader}
              >
                <View style={styles.cardLeft}>
                  <View
                    style={[
                      styles.cardIconBox,
                      { backgroundColor: COLORS.brandOrangeSoft },
                    ]}
                  >
                    <SlidersHorizontal size={20} color={COLORS.brand} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.cardTitle}>
                      {tr("Appearance & Language", "दिखावट और भाषा")}
                    </Text>
                    <Text style={styles.cardSub} numberOfLines={1}>
                      {tr(
                        "Theme, language and spoiler-free mode.",
                        "थीम, भाषा और स्पॉइलर-फ़्री मोड।",
                      )}
                    </Text>
                  </View>
                </View>
                <ChevronDown
                  size={19}
                  color={COLORS.lightMuted}
                  style={
                    appearanceOpen
                      ? { transform: [{ rotate: "180deg" }] }
                      : undefined
                  }
                />
              </Pressable>
              <AccordionContent expanded={appearanceOpen}>
                <View style={styles.accordionBody}>
                  <View style={styles.settingSubRow}>
                    <View style={styles.settingSubLeft}>
                      <View
                        style={[
                          styles.settingIconBox,
                          { backgroundColor: colors.brandSoft },
                        ]}
                      >
                        <Sun size={18} color={colors.brand} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          style={[styles.settingTitle, { color: colors.text }]}
                        >
                          {tr("Theme Mode", "थीम मोड")}
                        </Text>
                        <Text
                          style={[styles.settingSub, { color: colors.muted }]}
                        >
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
                      style={[
                        styles.langToggle,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.langChip,
                          { color: !isDark ? "#FFFFFF" : colors.muted },
                          !isDark && { backgroundColor: colors.brand },
                        ]}
                      >
                        {tr("Light", "लाइट")}
                      </Text>
                      <Text
                        style={[
                          styles.langChip,
                          { color: isDark ? "#FFFFFF" : colors.muted },
                          isDark && { backgroundColor: colors.brand },
                        ]}
                      >
                        {tr("Dark", "डार्क")}
                      </Text>
                    </Pressable>
                  </View>

                  <View
                    style={{
                      paddingVertical: 10,
                      paddingHorizontal: 14,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                      gap: 8,
                    }}
                  >
                    <Text style={[styles.settingTitle, { color: colors.text }]}>
                      {tr("Accent Color", "एक्सेंट रंग")} ({accent.label})
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        gap: 10,
                        alignItems: "center",
                      }}
                    >
                      {ACCENT_PRESETS.map((preset) => {
                        const selected = preset.key === accentKey;
                        return (
                          <Pressable
                            key={preset.key}
                            onPress={() => {
                              triggerLightHaptic();
                              setAccentKey(preset.key);
                            }}
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 17,
                              backgroundColor: preset.brand,
                              alignItems: "center",
                              justifyContent: "center",
                              borderWidth: selected ? 2.5 : 0,
                              borderColor: isDark ? "#FFFFFF" : "#0B162B",
                            }}
                            accessibilityLabel={`Set theme color ${preset.label}`}
                          >
                            {selected ? (
                              <Check
                                size={16}
                                color="#FFFFFF"
                                strokeWidth={3}
                              />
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
                        <Languages size={18} color={COLORS.skyText} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.settingTitle}>
                          {tr("Language", "भाषा")}
                        </Text>
                        <Text style={styles.settingSub}>
                          {tr(
                            "Select your preferred language",
                            "अपनी पसंदीदा भाषा चुनें",
                          )}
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
                          { backgroundColor: COLORS.violetLightBg },
                        ]}
                      >
                        {spoilerFree ? (
                          <EyeOff size={18} color={COLORS.violetText} />
                        ) : (
                          <Eye size={18} color={COLORS.violetText} />
                        )}
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.settingTitle}>
                          {tr("Spoiler-Free", "स्पॉइलर-फ़्री")}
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
                        <Wifi size={18} color={COLORS.emeraldLightText} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.settingTitle}>
                          {tr("Data Saver", "डेटा सेवर")}
                        </Text>
                        <Text style={styles.settingSub}>
                          {tr(
                            "Use lower-data video streams on mobile data",
                            "मोबाइल डेटा पर कम डेटा वाले वीडियो चलाएं",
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
                          { backgroundColor: COLORS.skyLightBg },
                        ]}
                      >
                        <Vibrate size={18} color={COLORS.skyText} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.settingTitle}>
                          {tr("Haptic Feedback", "हैप्टिक फ़ीडबैक")}
                        </Text>
                        <Text style={styles.settingSub}>
                          {tr(
                            "Vibration feedback on taps and actions",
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

                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      router.push("/story-settings" as never);
                    }}
                    style={styles.settingSubRow}
                    accessibilityLabel={tr("Story Settings", "स्टोरी सेटिंग्स")}
                  >
                    <View style={styles.settingSubLeft}>
                      <View
                        style={[
                          styles.settingIconBox,
                          { backgroundColor: "rgba(255,107,0,0.14)" },
                        ]}
                      >
                        <Settings size={18} color={COLORS.brand} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.settingTitle}>
                          {tr("Story Settings", "स्टोरी सेटिंग्स")}
                        </Text>
                        <Text style={styles.settingSub}>
                          {tr(
                            "Huddle privacy, replies, archive & mute",
                            "हडल प्राइवेसी, रिप्लाई, आर्काइव और म्यूट",
                          )}
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={18} color={COLORS.textMuted} />
                  </Pressable>
                </View>
              </AccordionContent>
            </View>

            {/* EXPLORE */}
            <View style={styles.accordionCard}>
              <Pressable
                onPress={() => toggleAccordion("explore")}
                style={styles.accordionHeader}
              >
                <View style={styles.cardLeft}>
                  <View
                    style={[
                      styles.cardIconBox,
                      { backgroundColor: COLORS.skyLightBg },
                    ]}
                  >
                    <Compass size={20} color={COLORS.skyText} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.cardTitle}>
                      {tr("Explore & Shortcuts", "एक्सप्लोर और शॉर्टकट")}
                    </Text>
                    <Text style={styles.cardSub} numberOfLines={1}>
                      {tr(
                        "Replays, calendar, leaderboards, updates & chat.",
                        "रीप्ले, कैलेंडर, लीडरबोर्ड, अपडेट और चैट।",
                      )}
                    </Text>
                  </View>
                </View>
                <ChevronDown
                  size={19}
                  color={COLORS.lightMuted}
                  style={
                    exploreOpen
                      ? { transform: [{ rotate: "180deg" }] }
                      : undefined
                  }
                />
              </Pressable>
              <AccordionContent expanded={exploreOpen}>
                <View style={styles.accordionBody}>
                  <MenuLink
                    icon={<QrCode size={17} color={COLORS.brand} />}
                    label={tr("Scan QR Code", "QR कोड स्कैन करें")}
                    onPress={() => router.push("/qr-scanner")}
                  />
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
                    icon={<Heart size={17} color={COLORS.brand} />}
                    label={tr("Following & Favorites", "फ़ॉलोइंग और पसंदीदा")}
                    onPress={() => router.push("/following")}
                  />
                  <MenuLink
                    icon={<Newspaper size={17} color={COLORS.brand} />}
                    label={tr("Community Updates", "कम्युनिटी अपडेट")}
                    onPress={() => router.push("/updates")}
                  />
                  <MenuLink
                    icon={
                      <MessageCircle
                        size={17}
                        color={COLORS.emeraldLightText}
                      />
                    }
                    label={tr("Messages", "मैसेज")}
                    onPress={() => router.push("/messages")}
                  />
                  <MenuLink
                    icon={<Bell size={17} color={COLORS.brand} />}
                    label={tr("Notifications", "सूचनाएं")}
                    onPress={() => router.push("/notifications")}
                  />
                  <MenuLink
                    icon={<Search size={17} color={COLORS.brand} />}
                    label={tr("Global Search", "खोजें")}
                    onPress={() => router.push("/search")}
                    last
                  />
                </View>
              </AccordionContent>
            </View>

            {/* SECURITY */}
            <View style={styles.accordionCard}>
              <Pressable
                onPress={() => toggleAccordion("security")}
                style={styles.accordionHeader}
              >
                <View style={styles.cardLeft}>
                  <View
                    style={[
                      styles.cardIconBox,
                      { backgroundColor: COLORS.violetLightBg },
                    ]}
                  >
                    <Shield size={20} color={COLORS.violetText} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.cardTitle}>
                      {tr("Security & Privacy", "सुरक्षा और प्राइवेसी")}
                    </Text>
                    <Text style={styles.cardSub} numberOfLines={1}>
                      {tr("Change password", "पासवर्ड बदलें")} ·{" "}
                      {user.isPrivateProfile
                        ? tr("Private account", "प्राइवेट अकाउंट")
                        : tr("Public account", "पब्लिक अकाउंट")}
                    </Text>
                  </View>
                </View>
                <ChevronDown
                  size={19}
                  color={COLORS.lightMuted}
                  style={
                    securityOpen
                      ? { transform: [{ rotate: "180deg" }] }
                      : undefined
                  }
                />
              </Pressable>
              <AccordionContent expanded={securityOpen}>
                <View style={styles.accordionBody}>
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

                  {/* BLOCKED ACCOUNTS */}
                  <View
                    style={{
                      marginTop: 10,
                      paddingTop: 12,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                      gap: 8,
                    }}
                  >
                    <Text style={[styles.cardTitle, { fontSize: 13 }]}>
                      {tr(
                        `Blocked Accounts (${blockedUsers.length})`,
                        `ब्लॉक किए गए अकाउंट (${blockedUsers.length})`,
                      )}
                    </Text>
                    {blockedUsers.length === 0 ? (
                      <Text style={styles.cardSub}>
                        {tr(
                          "You haven't blocked any accounts.",
                          "आपने किसी अकाउंट को ब्लॉक नहीं किया है।",
                        )}
                      </Text>
                    ) : (
                      blockedUsers.map((bu) => (
                        <View
                          key={bu.id}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                            paddingVertical: 6,
                          }}
                        >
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
                              size={34}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={[styles.cardTitle, { fontSize: 13 }]}
                                numberOfLines={1}
                              >
                                {bu.name}
                              </Text>
                              {bu.username ? (
                                <Text style={styles.cardSub} numberOfLines={1}>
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
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                              borderRadius: 8,
                              backgroundColor: colors.surfaceMuted,
                              borderWidth: 1,
                              borderColor: colors.border,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: "700",
                                color: colors.text,
                              }}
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
                </View>
              </AccordionContent>
            </View>

            {/* SIGN OUT */}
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
                <LogOut size={17} color={COLORS.dangerText} />
                <Text style={styles.logoutText}>
                  {tr("Sign Out", "साइन आउट")}
                </Text>
              </Pressable>
            )}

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
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ACCORDION */
function AccordionContent({
  expanded,
  children,
}: {
  expanded: boolean;
  children: React.ReactNode;
}) {
  const progress = useRef(new Animated.Value(expanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: expanded ? 1 : 0,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [expanded, progress]);

  const maxHeight = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2000],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.15, 1],
    outputRange: [0, 0.2, 1],
  });

  return (
    <Animated.View
      pointerEvents={expanded ? "auto" : "none"}
      style={{ maxHeight, opacity, overflow: "hidden" }}
    >
      {children}
    </Animated.View>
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
    scrollContent: { padding: 14, paddingBottom: 30, gap: 11 },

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
      backgroundColor: "rgba(8, 15, 32, 0.72)",
    },
    heroInner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 16,
    },
    heroAvatarRing: {
      borderRadius: 38,
      borderWidth: 2,
      borderColor: "rgba(255,255,255,0.35)",
      overflow: "hidden",
    },
    heroBody: { flex: 1, gap: 9, minWidth: 0 },
    heroTopLine: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 8,
    },
    nameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
    heroName: {
      color: "#FFFFFF",
      fontSize: 19,
      fontWeight: "800",
      letterSpacing: -0.3,
      flexShrink: 1,
    },
    heroSub: {
      color: "rgba(226, 232, 240, 0.9)",
      fontSize: 12.5,
      marginTop: 1,
    },
    heroIconActions: { flexDirection: "row", gap: 6 },
    glassIconBtn: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: "rgba(255,255,255,0.14)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.28)",
      alignItems: "center",
      justifyContent: "center",
    },
    myProfilePill: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: "#FFF4EA",
    },
    myProfilePillText: { color: "#C2410C", fontSize: 12.5, fontWeight: "800" },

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
      gap: 10,
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
      elevation: 2,
    },
    reqTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    reqIconBadge: {
      width: 30,
      height: 30,
      borderRadius: 9,
      backgroundColor: COLORS.brandOrangeSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    reqTitle: { color: COLORS.lightText, fontSize: 14, fontWeight: "800" },
    reqItem: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      padding: 9,
      borderRadius: 13,
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
    },
    reqUserRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
    reqName: { color: COLORS.lightText, fontSize: 12.5, fontWeight: "700" },
    reqHandle: { color: COLORS.lightMuted, fontSize: 11 },
    reqBtns: { flexDirection: "row", gap: 6 },
    acceptBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      height: 32,
      paddingHorizontal: 10,
      borderRadius: 8,
      backgroundColor: COLORS.brand,
    },
    acceptBtnText: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "700" },
    declineBtn: {
      height: 32,
      paddingHorizontal: 10,
      borderRadius: 8,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      justifyContent: "center",
    },
    declineBtnText: {
      color: COLORS.lightTextBody,
      fontSize: 11.5,
      fontWeight: "600",
    },

    uniformCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      paddingHorizontal: 14,
      paddingVertical: 13,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
      elevation: 2,
    },
    cardLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minWidth: 0,
    },
    cardIconBox: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    cardTitle: {
      color: COLORS.lightText,
      fontSize: 14.5,
      fontWeight: "800",
      letterSpacing: -0.2,
    },
    cardSub: {
      color: COLORS.lightMuted,
      fontSize: 12,
      marginTop: 1,
      lineHeight: 16,
    },
    cardRightRow: { flexDirection: "row", alignItems: "center", gap: 8 },

    bigCountPill: {
      minWidth: 34,
      height: 28,
      borderRadius: 14,
      backgroundColor: COLORS.brand,
      paddingHorizontal: 10,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: COLORS.brand,
      shadowOpacity: 0.3,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    },
    bigCountPillText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },

    playerIdPill: {
      alignSelf: "flex-start",
      marginTop: 4,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      backgroundColor: COLORS.lightBorderSoft,
    },
    playerIdPillText: {
      color: COLORS.lightTextBody,
      fontSize: 11.5,
      fontWeight: "700",
    },

    pairBtns: { flexDirection: "row", alignItems: "center", gap: 7 },
    squareBtnNeutral: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: COLORS.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    squareBtnBorder: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    squareBtnOrange: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: COLORS.brand,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#FF6B00",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 6,
      elevation: 3,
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
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 9,
    },

    prefRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 3,
    },
    prefLabel: {
      color: COLORS.lightTextBody,
      fontSize: 13.5,
      fontWeight: "600",
      flex: 1,
    },

    settingSubRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      backgroundColor: COLORS.lightSubtle,
      borderRadius: 14,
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
    settingSub: { color: COLORS.lightMuted, fontSize: 11.5 },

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
      backgroundColor: COLORS.lightSubtle,
      paddingHorizontal: 12,
      color: COLORS.lightText,
      fontSize: 13.5,
    },
    primaryBtn: {
      height: 46,
      borderRadius: 13,
      backgroundColor: COLORS.brand,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
    primaryBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
    secondaryBtn: {
      height: 46,
      borderRadius: 13,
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
      fontSize: 14,
      fontWeight: "700",
    },

    confirmCard: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.dangerLightBorder,
      borderRadius: 18,
      padding: 14,
      gap: 10,
    },
    confirmText: {
      color: COLORS.lightText,
      fontSize: 14,
      fontWeight: "700",
      textAlign: "center",
    },
    cancelBtn: {
      height: 46,
      borderRadius: 14,
      backgroundColor: COLORS.lightBorderSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelBtnText: {
      color: COLORS.lightTextBody,
      fontSize: 14,
      fontWeight: "700",
    },
    logoutBtn: {
      height: 52,
      borderRadius: 18,
      backgroundColor: COLORS.dangerLightBg,
      borderWidth: 1,
      borderColor: COLORS.dangerLightBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    logoutText: { color: COLORS.dangerText, fontSize: 15, fontWeight: "800" },

    guestCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      padding: 18,
      gap: 12,
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
      elevation: 2,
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

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  LayoutAnimation,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  UIManager,
  Platform,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Archive,
  Award,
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
  LogOut,
  MessageSquareText,
  Monitor,
  MonitorSmartphone,
  Newspaper,
  Pencil,
  QrCode,
  Radio,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  Users,
  Vibrate,
  Wifi,
  X,
} from "lucide-react-native";
import { usePreferences } from "../../context/PreferencesContext";
import { ACCENT_PRESETS, useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { authApi, type CustomerUser } from "../../services/authApi";
import {
  communityApi,
  type FollowRequestItem,
} from "../../services/communityApi";
import { type MyPlayerSummary } from "../../services/playersApi";
import { teamsApi } from "../../services/teamsApi";
import {
  notificationsApi,
  type NotificationPreferences,
} from "../../services/notificationsApi";
import { extractApiError } from "../../api/client";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../theme/themedPalette";
import { TeamAvatar } from "../home/TeamAvatar";
import { type ProfileInfoDocKey } from "./ProfileInfoModal";
import { triggerLightHaptic } from "../../utils/haptics";
import {
  checkBiometricAvailability,
  isBiometricLockEnabled,
  promptBiometricAuth,
  setBiometricLockEnabled,
} from "../../utils/biometricLock";
import { getStudioAccess } from "../../utils/studioPermissions";
import {
  clearAppOfflineCache,
  getAppCacheSizeBytes,
} from "../../utils/queryCachePersistence";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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

interface ProfileMenuDrawerModalProps {
  visible: boolean;
  user: CustomerUser;
  savedCount: number;
  myTeamsCount: number;
  archivedTeams: Array<{ id: string; name: string; sportType?: string }>;
  deletedTeams: Array<{
    id: string;
    name: string;
    sportType?: string;
    scheduledPermanentDeleteAt?: string | null;
  }>;
  playerSummary: MyPlayerSummary | null;
  academyOwnedCount: number;
  academyUnread: number;
  followRequests: FollowRequestItem[];
  blockedUsers: Array<{
    id: string;
    name: string;
    username?: string;
    avatarUrl?: string;
  }>;
  onClose: () => void;
  onUserChange: (updated: CustomerUser) => void;
  onBlockedUsersChange: (
    next: Array<{
      id: string;
      name: string;
      username?: string;
      avatarUrl?: string;
    }>,
  ) => void;
  onReloadSummaries: () => Promise<void>;
  onOpenSaved: () => void;
  onOpenFollowRequests: () => void;
  onOpenSessions: () => void;
  onOpenTwoFactor: () => void;
  onOpenInfo: (doc: ProfileInfoDocKey) => void;
  onLogout: () => void;
}

export function ProfileMenuDrawerModal({
  visible,
  user,
  savedCount,
  myTeamsCount,
  archivedTeams,
  deletedTeams,
  playerSummary,
  academyOwnedCount,
  academyUnread,
  followRequests,
  blockedUsers,
  onClose,
  onUserChange,
  onBlockedUsersChange,
  onReloadSummaries,
  onOpenSaved,
  onOpenFollowRequests,
  onOpenSessions,
  onOpenTwoFactor,
  onOpenInfo,
  onLogout,
}: ProfileMenuDrawerModalProps) {
  const { COLORS } = useThemedColors();
  const styles = useMenuStyles();
  const queryClient = useQueryClient();
  const { isDark, setMode, accentKey, setAccentKey, accent, colors } =
    useTheme();
  const { language, setLanguage, tr } = useLanguage();
  const { showToast } = useToast();

  const studioAccess = useMemo(() => getStudioAccess(user), [user]);

  const [openSection, setOpenSection] = useState<SectionKey | null>("sports");
  const [showTeamsDetails, setShowTeamsDetails] = useState(false);
  const [teamActionId, setTeamActionId] = useState<string | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showBlockedList, setShowBlockedList] = useState(false);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState("Biometric App Lock");
  const [privacyBusy, setPrivacyBusy] = useState(false);

  const [cacheBytes, setCacheBytes] = useState(0);
  const [clearingCache, setClearingCache] = useState(false);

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

  useEffect(() => {
    if (visible) {
      setConfirmLogout(false);
      void loadCacheSize();
    }
  }, [visible, loadCacheSize]);

  useEffect(() => {
    if (user?.notificationPreferences) {
      setPrefs({
        ...DEFAULT_PREFS,
        ...(user.notificationPreferences as Partial<NotificationPreferences>),
      });
    }
  }, [user?.notificationPreferences]);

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
        // Unsupported environment
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const navigateAndClose = (path: string) => {
    triggerLightHaptic();
    onClose();
    router.push(path as never);
  };

  const toggleSection = (key: SectionKey) => {
    triggerLightHaptic();
    LayoutAnimation.configureNext({
      duration: 260,
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
      update: {
        type: LayoutAnimation.Types.easeInEaseOut,
      },
      delete: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    });
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleTogglePrivateAccount = async (nextVal: boolean) => {
    if (privacyBusy) return;
    triggerLightHaptic();
    setPrivacyBusy(true);
    const prevUser = user;
    onUserChange({ ...user, isPrivateProfile: nextVal });
    try {
      const updated = await authApi.updateProfile({
        isPrivateProfile: nextVal,
      });
      onUserChange(updated);
      showToast(
        nextVal
          ? tr("Account is now Private.", "अकाउंट अब प्राइवेट है।")
          : tr("Account is now Public.", "अकाउंट अब पब्लिक है।"),
        "ok",
        2600,
      );
    } catch (err) {
      onUserChange(prevUser);
      showToast(
        extractApiError(
          err,
          tr(
            "Unable to update privacy setting.",
            "प्राइवेसी सेटिंग बदली नहीं जा सकी।",
          ),
        ),
        "err",
        3500,
      );
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleTogglePref = async (key: keyof NotificationPreferences) => {
    triggerLightHaptic();
    const nextVal = !prefs[key];
    const prev = prefs;
    const optimistic = { ...prefs, [key]: nextVal };
    setPrefs(optimistic);
    setSavingPrefKey(key);
    try {
      const saved = await notificationsApi.updatePreferences(optimistic);
      setPrefs({ ...DEFAULT_PREFS, ...saved });
      onUserChange({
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.bg }]}
        edges={["top", "bottom"]}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              {tr("Settings & Menu", "सेटिंग्स और मेन्यू")}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {user.username ? `@${user.username}` : user.email}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
            hitSlop={8}
            accessibilityLabel={tr("Close menu", "मेन्यू बंद करें")}
          >
            <X size={20} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* 1. MY SPORTS */}
          <MenuSectionCard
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
            <MenuItemRow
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
                        `Status: ${(playerSummary.approvalStatus || "").replace(/_/g, " ")}`,
                        `स्थिति: ${(playerSummary.approvalStatus || "").replace(/_/g, " ")}`,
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
                navigateAndClose(
                  playerSummary?.isApproved
                    ? "/my-player-id"
                    : "/players/register",
                )
              }
              trailingAction={
                playerSummary?.isApproved ? (
                  <Pressable
                    onPress={() => navigateAndClose("/players/register")}
                    style={styles.miniActionBtn}
                    accessibilityLabel={tr(
                      "Edit Player Profile",
                      "प्लेयर प्रोफ़ाइल संपादित करें",
                    )}
                  >
                    <Pencil size={13} color={colors.text} />
                  </Pressable>
                ) : undefined
              }
            />

            <MenuItemRow
              icon={<Users size={17} color={COLORS.emeraldLightText} />}
              iconBg={COLORS.emeraldLightBg}
              title={tr("My Teams & Squad Invites", "मेरी टीमें और आमंत्रण")}
              subtitle={teamsTotalNote}
              onPress={() => navigateAndClose("/teams?tab=my-teams")}
              trailingAction={
                archivedTeams.length + deletedTeams.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setShowTeamsDetails((v) => !v);
                    }}
                    style={styles.miniActionBtn}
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
                onPress={() => navigateAndClose("/teams?tab=my-teams")}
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
                          navigateAndClose(`/teams/${encodeURIComponent(t.id)}`)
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
                            await onReloadSummaries();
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
                            await onReloadSummaries();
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

            <MenuItemRow
              icon={<Trophy size={17} color={COLORS.brand} />}
              iconBg={COLORS.brandOrangeSoft}
              title={tr("Tournament Applications", "टूर्नामेंट आवेदन")}
              subtitle={tr(
                "Track, verify and get refund updates",
                "ट्रैक करें, सत्यापित करें और रिफंड अपडेट पाएं",
              )}
              onPress={() =>
                navigateAndClose("/(tabs)/tournaments?tab=my-applications")
              }
            />

            <View style={styles.subGroupBlock}>
              <Text style={styles.subGroupHeading}>
                {tr("Sports Academy Portal", "स्पोर्ट्स एकेडमी पोर्टल")}
              </Text>
              <MenuItemRow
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
                  navigateAndClose(
                    academyOwnedCount > 0 ? "/my-academy" : "/academies",
                  )
                }
              />
              {academyOwnedCount > 0 ? (
                <MenuItemRow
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
                  onPress={() => navigateAndClose("/my-academy?tab=enquiries")}
                />
              ) : null}
            </View>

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
                  <MenuItemRow
                    icon={<Radio size={17} color={colors.brand} />}
                    iconBg={colors.brandSoft}
                    title={tr("Broadcast Studio", "ब्रॉडकास्ट स्टूडियो")}
                    subtitle={tr(
                      "Stream monitoring & broadcast controls",
                      "स्ट्रीम मॉनिटरिंग और ब्रॉडकास्ट कंट्रोल",
                    )}
                    onPress={() => navigateAndClose("/studio?tab=portals")}
                  />
                ) : null}
                {studioAccess.canScore ? (
                  <MenuItemRow
                    icon={<Trophy size={17} color={colors.brand} />}
                    iconBg={colors.brandSoft}
                    title={tr("Live Scorer", "लाइव स्कोरर")}
                    subtitle={tr(
                      "Update live match scores & undo events",
                      "लाइव स्कोर अपडेट और अनडू करें",
                    )}
                    onPress={() => navigateAndClose("/studio?tab=scorer")}
                  />
                ) : null}
                {studioAccess.canManageObs ? (
                  <MenuItemRow
                    icon={<Monitor size={17} color={colors.brand} />}
                    iconBg={colors.brandSoft}
                    title={tr("OBS Control", "OBS कंट्रोल")}
                    subtitle={tr(
                      "Graphics overlays & Preview/Program tools",
                      "ग्राफिक्स ओवरले और कंट्रोल रूम",
                    )}
                    onPress={() => navigateAndClose("/studio?tab=portals")}
                  />
                ) : null}
                {studioAccess.canOrganizeTournaments ||
                studioAccess.canAccessAdminOps ? (
                  <MenuItemRow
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
                    onPress={() => navigateAndClose("/studio?tab=portals")}
                  />
                ) : null}
              </View>
            ) : null}
          </MenuSectionCard>

          {/* 2. ACTIVITY */}
          <MenuSectionCard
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
            <MenuItemRow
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
              onPress={() => {
                onClose();
                onOpenFollowRequests();
              }}
            />
            <MenuItemRow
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
              onPress={() => {
                onClose();
                onOpenSaved();
              }}
            />
            <MenuItemRow
              icon={<Heart size={17} color={COLORS.brand} />}
              iconBg={COLORS.brandOrangeSoft}
              title={tr("Following & Favorites", "फ़ॉलोइंग और पसंदीदा")}
              subtitle={tr(
                "Teams, players & tournaments you follow",
                "टीमें, खिलाड़ी और टूर्नामेंट जिन्हें आप फ़ॉलो करते हैं",
              )}
              onPress={() => navigateAndClose("/following")}
            />
            <MenuItemRow
              icon={<CalendarDays size={17} color={COLORS.skyText} />}
              iconBg={COLORS.skyLightBg}
              title={tr("Match Calendar", "मैच कैलेंडर")}
              subtitle={tr(
                "Upcoming schedules & reminders",
                "आगामी मैच शेड्यूल और रिमाइंडर",
              )}
              onPress={() => navigateAndClose("/calendar")}
            />
            <MenuItemRow
              icon={<Film size={17} color={COLORS.violetText} />}
              iconBg={COLORS.violetLightBg}
              title={tr("Replays & Highlights", "रीप्ले और हाइलाइट्स")}
              subtitle={tr(
                "Full match replays & top moments",
                "पूरे मैच रीप्ले और मुख्य क्षण",
              )}
              onPress={() => navigateAndClose("/replays")}
            />
            <MenuItemRow
              icon={<Newspaper size={17} color={COLORS.emeraldLightText} />}
              iconBg={COLORS.emeraldLightBg}
              title={tr("My Posts & Comments", "मेरी पोस्ट और कमेंट्स")}
              subtitle={tr(
                "Opens your Posts feed (comment log coming later)",
                "आपकी पोस्ट फ़ीड खुलेगी",
              )}
              onPress={() =>
                navigateAndClose(
                  `/users/${encodeURIComponent(user.username || user.id)}`,
                )
              }
            />
            <View style={styles.quickLinksWrap}>
              <Text style={styles.subGroupHeading}>
                {tr("Quick Links", "त्वरित लिंक")}
              </Text>
              <View style={styles.quickLinksRow}>
                <Pressable
                  onPress={() => navigateAndClose("/qr-scanner")}
                  style={styles.quickChip}
                >
                  <QrCode size={13} color={colors.brand} />
                  <Text style={styles.quickChipText}>
                    {tr("Scan QR", "QR स्कैन")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => navigateAndClose("/leaderboards")}
                  style={styles.quickChip}
                >
                  <Award size={13} color={colors.brand} />
                  <Text style={styles.quickChipText}>
                    {tr("Leaderboards", "लीडरबोर्ड")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => navigateAndClose("/updates")}
                  style={styles.quickChip}
                >
                  <Newspaper size={13} color={colors.brand} />
                  <Text style={styles.quickChipText}>
                    {tr("Updates", "अपडेट")}
                  </Text>
                </Pressable>
              </View>
            </View>
          </MenuSectionCard>

          {/* 3. PREFERENCES */}
          <MenuSectionCard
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
                  style={[styles.langChip, !isDark && styles.langChipActive]}
                >
                  {tr("Light", "लाइट")}
                </Text>
                <Text
                  style={[styles.langChip, isDark && styles.langChipActive]}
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
                trackColor={{ false: colors.borderStrong, true: "#1CA32D" }}
                thumbColor="#FFFFFF"
              />
            </View>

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
                  trackColor={{ false: colors.borderStrong, true: "#1CA32D" }}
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
                  trackColor={{ false: colors.borderStrong, true: "#1CA32D" }}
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
                      {tr(
                        "Data & Storage Management",
                        "डेटा और स्टोरेज प्रबंधन",
                      )}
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
          </MenuSectionCard>

          {/* 4. PRIVACY & SECURITY */}
          <MenuSectionCard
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
                trackColor={{ false: colors.borderStrong, true: colors.brand }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.subGroupBlock}>
              <Text style={styles.subGroupHeading}>
                {tr("Story Settings", "स्टोरी सेटिंग्स")}
              </Text>
              <MenuItemRow
                icon={<Sparkles size={17} color={COLORS.brand} />}
                iconBg={COLORS.brandOrangeSoft}
                title={tr("Story Settings", "स्टोरी सेटिंग्स")}
                subtitle={tr(
                  "Close Friends, Hide Story From, Custom Lists, Replies, Reactions & Archive",
                  "क्लोज़ फ्रेंड्स, छुपाएं, कस्टम लिस्ट, रिप्लाई, रिएक्शन और आर्काइव",
                )}
                onPress={() => navigateAndClose("/story-settings")}
              />
            </View>

            <View style={styles.subGroupBlock}>
              <Text style={styles.subGroupHeading}>
                {tr("Account Security", "अकाउंट सुरक्षा")}
              </Text>

              <MenuItemRow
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
                                onBlockedUsersChange(
                                  blockedUsers.filter((u) => u.id !== bu.id),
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

              <MenuItemRow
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

              <MenuItemRow
                icon={
                  <ShieldCheck size={17} color={COLORS.emeraldLightText} />
                }
                iconBg={COLORS.emeraldLightBg}
                title={tr(
                  "Two-Factor Authentication (2FA)",
                  "टू-फ़ैक्टर ऑथेंटिकेशन (2FA)",
                )}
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
                onPress={() => {
                  onClose();
                  onOpenTwoFactor();
                }}
              />

              <MenuItemRow
                icon={<MonitorSmartphone size={17} color={COLORS.skyText} />}
                iconBg={COLORS.skyLightBg}
                title={tr("Active Sessions", "सक्रिय सेशन")}
                subtitle={tr(
                  "View & sign out logged-in devices",
                  "लॉग-इन डिवाइस देखें और हटाएं",
                )}
                onPress={() => {
                  onClose();
                  onOpenSessions();
                }}
              />

              <MenuUnavailableRow
                icon={<Link2 size={17} color={colors.muted} />}
                title={tr("Manage Connected Accounts", "जुड़े हुए अकाउंट")}
                subtitle={tr(
                  "Unavailable — account linking API is not available yet",
                  "अनुपलब्ध — अकाउंट लिंकिंग अभी उपलब्ध नहीं है",
                )}
              />
            </View>

            <View style={styles.subGroupBlock}>
              <Text style={styles.subGroupHeading}>
                {tr("Account Management", "अकाउंट प्रबंधन")}
              </Text>
              <MenuUnavailableRow
                icon={<UserMinus size={17} color={colors.muted} />}
                title={tr("Deactivate Account", "अकाउंट निष्क्रिय करें")}
                subtitle={tr(
                  "Unavailable — self-service deactivation isn't supported yet",
                  "अनुपलब्ध — स्वयं निष्क्रिय करने की सुविधा अभी नहीं है",
                )}
              />
              <MenuUnavailableRow
                icon={<ShieldAlert size={17} color={colors.muted} />}
                title={tr("Delete Account", "अकाउंट हटाएं")}
                subtitle={tr(
                  "Unavailable — self-service deletion isn't supported yet",
                  "अनुपलब्ध — स्वयं हटाने की सुविधा अभी नहीं है",
                )}
              />
            </View>
          </MenuSectionCard>

          {/* FOOTER */}
          <View style={styles.footerCard}>
            <View style={styles.footerLinksRow}>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  onClose();
                  onOpenInfo("help");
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
                  onClose();
                  onOpenInfo("terms");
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
                  onClose();
                  onOpenInfo("privacy");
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
                      onClose();
                      onLogout();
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
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function MenuSectionCard({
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
  const styles = useMenuStyles();
  const rotation = useRef(new Animated.Value(expanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(rotation, {
      toValue: expanded ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [expanded, rotation]);

  const rotate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View style={[styles.accordionCard, expanded && styles.accordionCardActive]}>
      <Pressable
        onPress={onToggle}
        style={({ pressed }) => [
          styles.accordionHeader,
          expanded && styles.accordionHeaderActive,
          pressed && styles.accordionHeaderPressed,
        ]}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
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
        <View style={[styles.expandIconWrap, expanded && styles.expandIconWrapActive]}>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <ChevronDown size={18} color={expanded ? COLORS.brand : COLORS.lightMuted} />
          </Animated.View>
        </View>
      </Pressable>
      {expanded ? (
        <View style={styles.accordionBody}>
          <View style={styles.accordionBodyInner}>{children}</View>
        </View>
      ) : null}
    </View>
  );
}

function MenuItemRow({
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
  const styles = useMenuStyles();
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

function MenuUnavailableRow({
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
  const styles = useMenuStyles();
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
        <Text style={styles.unavailableChipText}>{tr("Soon", "जल्द")}</Text>
      </View>
    </View>
  );
}

function useMenuStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    container: { flex: 1 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 18,
      paddingVertical: 15,
      borderBottomWidth: StyleSheet.hairlineWidth,
      backgroundColor: COLORS.surface,
    },
    headerTitle: {
      color: COLORS.lightText,
      fontSize: 19,
      fontWeight: "900",
      letterSpacing: -0.45,
    },
    headerSub: {
      color: COLORS.lightMuted,
      fontSize: 12,
      marginTop: 3,
      fontWeight: "500",
    },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
    },
    scrollContent: {
      paddingHorizontal: 15,
      paddingTop: 17,
      paddingBottom: 38,
      gap: 13,
    },
    cardLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 13,
      minWidth: 0,
    },
    cardIconBox: {
      width: 48,
      height: 48,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    cardTitle: {
      color: COLORS.lightText,
      fontSize: 16,
      fontWeight: "900",
      letterSpacing: -0.35,
    },
    cardSub: {
      color: COLORS.lightMuted,
      fontSize: 11.5,
      marginTop: 4,
      lineHeight: 16,
    },
    accordionCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 23,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      overflow: "hidden",
      shadowColor: "#000000",
      shadowOpacity: 0.045,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 5 },
      elevation: 2,
    },
    accordionCardActive: {
      borderColor: COLORS.brand,
      shadowOpacity: 0.075,
      elevation: 3,
    },
    accordionHeader: {
      paddingHorizontal: 14,
      paddingVertical: 15,
      minHeight: 78,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    accordionHeaderActive: {
      backgroundColor: COLORS.brandOrangeSoft,
    },
    accordionHeaderPressed: { opacity: 0.82 },
    expandIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 12,
      backgroundColor: COLORS.lightSubtle,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    expandIconWrapActive: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
    },
    accordionBody: {
      borderTopWidth: 1,
      borderTopColor: COLORS.lightBorderSoft,
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 14,
    },
    accordionBodyInner: { gap: 9 },
    subGroupBlock: {
      marginTop: 8,
      paddingTop: 13,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.lightBorder,
      gap: 9,
    },
    subGroupHeading: {
      color: COLORS.lightMuted,
      fontSize: 10.5,
      fontWeight: "900",
      letterSpacing: 0.85,
      textTransform: "uppercase",
      paddingHorizontal: 3,
      marginBottom: 1,
    },
    roleNoteCard: {
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: COLORS.brandOrangeSoft,
      alignSelf: "flex-start",
    },
    roleNoteText: {
      fontSize: 11,
      fontWeight: "800",
      color: COLORS.brandOrangeDark,
    },
    settingSubRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 11,
      backgroundColor: COLORS.lightSubtle,
      borderRadius: 16,
      paddingHorizontal: 11,
      paddingVertical: 11,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      minHeight: 60,
    },
    settingSubLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      minWidth: 0,
    },
    settingIconBox: {
      width: 39,
      height: 39,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    settingTitle: {
      color: COLORS.lightText,
      fontSize: 13,
      fontWeight: "800",
      letterSpacing: -0.12,
    },
    settingSub: {
      color: COLORS.lightMuted,
      fontSize: 11,
      lineHeight: 15,
      marginTop: 3,
    },
    rowRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },
    countBadge: {
      minWidth: 25,
      height: 23,
      borderRadius: 12,
      backgroundColor: COLORS.brand,
      paddingHorizontal: 7,
      alignItems: "center",
      justifyContent: "center",
    },
    countBadgeText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
      fontVariant: ["tabular-nums"],
    },
    neutralCountPill: {
      minWidth: 25,
      height: 23,
      borderRadius: 12,
      backgroundColor: COLORS.lightBorderSoft,
      paddingHorizontal: 7,
      alignItems: "center",
      justifyContent: "center",
    },
    neutralCountText: {
      color: COLORS.lightTextBody,
      fontSize: 11,
      fontWeight: "900",
      fontVariant: ["tabular-nums"],
    },
    miniActionBtn: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    inlineTeamBuckets: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
      paddingHorizontal: 2,
    },
    bucketChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
    },
    bucketChipText: {
      color: COLORS.lightTextBody,
      fontSize: 11,
      fontWeight: "800",
    },
    nestedCard: {
      backgroundColor: COLORS.lightSubtle,
      borderRadius: 16,
      padding: 12,
      gap: 9,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
    },
    nestedTeamRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 4,
    },
    nestedTeamName: {
      color: COLORS.lightText,
      fontSize: 13,
      fontWeight: "800",
    },
    emptyNote: { color: COLORS.lightMuted, fontSize: 11.5 },
    innerDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: COLORS.lightBorder,
      marginVertical: 4,
    },
    smallPillBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
    },
    smallPillBtnText: { fontSize: 11, fontWeight: "900" },
    quickLinksWrap: {
      marginTop: 5,
      paddingTop: 13,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.lightBorder,
      gap: 8,
    },
    quickLinksRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
    quickChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 11,
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
    },
    quickChipText: {
      color: COLORS.lightText,
      fontSize: 11.5,
      fontWeight: "800",
    },
    accentBox: {
      paddingVertical: 11,
      paddingHorizontal: 12,
      borderRadius: 16,
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      gap: 10,
    },
    accentRow: {
      flexDirection: "row",
      gap: 11,
      alignItems: "center",
      flexWrap: "wrap",
    },
    accentDot: {
      width: 35,
      height: 35,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    langToggle: {
      flexDirection: "row",
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      borderRadius: 11,
      padding: 3,
    },
    langChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      color: COLORS.lightMuted,
      fontSize: 11,
      fontWeight: "900",
      overflow: "hidden",
    },
    langChipActive: { backgroundColor: COLORS.brand, color: "#FFFFFF" },
    clearCacheBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: COLORS.brandOrangeSoft,
    },
    clearCacheText: {
      color: COLORS.brand,
      fontSize: 11,
      fontWeight: "900",
    },
    prefRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 8,
    },
    prefRowBorder: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.lightBorder,
    },
    prefLabel: {
      color: COLORS.lightTextBody,
      fontSize: 12.5,
      fontWeight: "700",
      flex: 1,
    },
    unavailableChip: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 8,
      backgroundColor: COLORS.surfaceMuted,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
    },
    unavailableChipText: {
      color: COLORS.lightMuted,
      fontSize: 10,
      fontWeight: "800",
    },
    footerCard: {
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: COLORS.lightBorderSoft,
      padding: 13,
      gap: 11,
      marginTop: 3,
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
      paddingVertical: 7,
      paddingHorizontal: 8,
    },
    footerLinkText: {
      color: COLORS.lightMuted,
      fontSize: 11.5,
      fontWeight: "800",
    },
    input: {
      height: 46,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: COLORS.lightBorder,
      backgroundColor: COLORS.surface,
      paddingHorizontal: 13,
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
      gap: 8,
    },
    primaryBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
    pairBtns: { flexDirection: "row", alignItems: "center", gap: 8 },
    confirmCard: {
      backgroundColor: COLORS.lightSubtle,
      borderWidth: 1,
      borderColor: COLORS.dangerLightBorder,
      borderRadius: 16,
      padding: 13,
      gap: 11,
    },
    confirmText: {
      color: COLORS.lightText,
      fontSize: 13.5,
      fontWeight: "800",
      textAlign: "center",
    },
    cancelBtn: {
      height: 45,
      borderRadius: 13,
      backgroundColor: COLORS.lightBorderSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelBtnText: {
      color: COLORS.lightTextBody,
      fontSize: 13,
      fontWeight: "800",
    },
    logoutBtn: {
      height: 48,
      borderRadius: 15,
      backgroundColor: COLORS.dangerLightBg,
      borderWidth: 1,
      borderColor: COLORS.dangerLightBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    logoutText: { color: COLORS.dangerText, fontSize: 13.5, fontWeight: "900" },
  });

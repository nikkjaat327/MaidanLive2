import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlertCircle,
  AtSign,
  Camera,
  CheckCircle2,
  ImagePlus,
  Lock,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react-native";
import { useSingleActiveForm } from "../../utils/formManager";
import { authApi, type CustomerUser } from "../../services/authApi";
import { communityApi } from "../../services/communityApi";
import { extractApiError, resolveApiMediaUrl } from "../../api/client";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
} from "../../utils/mediaPicker";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";

const SPORTS = [
  "Cricket",
  "Kabaddi",
  "Football",
  "Volleyball",
  "Badminton",
  "Athletics",
  "Basketball",
  "Kho-Kho",
  "Hockey",
  "Other",
] as const;

const CHAT_PRIVACY_OPTIONS: Array<{
  value: "everyone" | "followers" | "mutuals";
  labelEn: string;
  labelHi: string;
}> = [
  { value: "everyone", labelEn: "Everyone", labelHi: "सभी लोग" },
  { value: "followers", labelEn: "Followers", labelHi: "फ़ॉलोअर्स" },
  { value: "mutuals", labelEn: "Mutuals", labelHi: "म्यूचुअल" },
];

function validateClientUsername(raw: string): {
  valid: boolean;
  normalized: string;
  message?: string;
} {
  let u = raw.trim().toLowerCase();
  if (u.startsWith("@")) u = u.slice(1);
  if (!u)
    return { valid: false, normalized: u, message: "Username is required." };
  if (u.length < 3 || u.length > 30) {
    return {
      valid: false,
      normalized: u,
      message: "Username must be 3–30 characters.",
    };
  }
  if (!/^[a-z0-9._]+$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: "Use only letters, numbers, dots (.), and underscores (_).",
    };
  }
  if (/^[._]|[._]$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: "Cannot start or end with a dot or underscore.",
    };
  }
  if (/\.\.|__|._|_\./.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: "Cannot contain consecutive dots or underscores.",
    };
  }
  return { valid: true, normalized: u };
}

interface EditProfileModalProps {
  visible: boolean;
  user: CustomerUser;
  onClose: () => void;
  onSaved: (updated: CustomerUser) => void;
}

export function EditProfileModal({
  visible,
  user,
  onClose,
  onSaved,
}: EditProfileModalProps) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  useSingleActiveForm("edit-profile", visible, onClose);

  const [name, setName] = useState(user.name || "");
  const [username, setUsername] = useState(user.username || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [bio, setBio] = useState(user.bio || "");
  const [city, setCity] = useState(user.city || "");
  const [favoriteSport, setFavoriteSport] = useState(
    user.favoriteSport || "Cricket",
  );
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(user.coverPhotoUrl || "");
  const [isPrivate, setIsPrivate] = useState(Boolean(user.isPrivateProfile));
  const [chatPrivacy, setChatPrivacy] = useState<
    "everyone" | "followers" | "mutuals"
  >(user.chatPrivacy || "everyone");

  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "current" | "available" | "taken" | "invalid"
  >("idle");
  const [usernameFeedback, setUsernameFeedback] = useState("");
  const latestQueryRef = useRef("");

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [discardConfirm, setDiscardConfirm] = useState(false);
  const [pendingPrivacyChange, setPendingPrivacyChange] = useState<boolean | null>(null);

  const danger = (colors as any).danger || (isDark ? "#FCA5A5" : "#DC2626");
  const dangerSoft =
    (colors as any).dangerSoft || (isDark ? "rgba(220,38,38,0.14)" : "#FEF2F2");
  const dangerBorder = (colors as any).dangerBorder || "rgba(220,38,38,0.4)";
  const dangerText = (colors as any).dangerText || danger;
  const emerald = (colors as any).emerald || "#059669";
  const emeraldSoft =
    (colors as any).emeraldSoft ||
    (isDark ? "rgba(5,150,105,0.14)" : "#ECFDF5");
  const amber = (colors as any).amber || "#D97706";
  const amberSoft =
    (colors as any).amberSoft || (isDark ? "rgba(217,119,6,0.14)" : "#FFFBEB");
  const amberBorder = (colors as any).amberBorder || "rgba(217,119,6,0.4)";

  useEffect(() => {
    if (!visible) return;
    setName(user.name || "");
    setUsername(user.username || "");
    setEmail(user.email || "");
    setPhone(user.phone || "");
    setBio(user.bio || "");
    setCity(user.city || "");
    setFavoriteSport(user.favoriteSport || "Cricket");
    setAvatarUrl(user.avatarUrl || "");
    setCoverPhotoUrl(user.coverPhotoUrl || "");
    setIsPrivate(Boolean(user.isPrivateProfile));
    setChatPrivacy(user.chatPrivacy || "everyone");
    setError(null);
    setDiscardConfirm(false);
    if (user.username) {
      setUsernameStatus("current");
      setUsernameFeedback(`@${user.username}`);
    } else {
      setUsernameStatus("idle");
      setUsernameFeedback("");
    }
  }, [visible, user]);

  useEffect(() => {
    if (!visible) return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus("idle");
      setUsernameFeedback("");
      return;
    }
    const check = validateClientUsername(trimmed);
    if (!check.valid) {
      setUsernameStatus("invalid");
      setUsernameFeedback(check.message || "Invalid username.");
      return;
    }
    const currentNorm = (user.username || "").trim().toLowerCase();
    if (currentNorm && check.normalized === currentNorm) {
      setUsernameStatus("current");
      setUsernameFeedback(`Current handle: @${currentNorm}`);
      return;
    }
    setUsernameStatus("checking");
    setUsernameFeedback(
      tr("Checking availability...", "उपलब्धता जांच रहे हैं..."),
    );
    latestQueryRef.current = check.normalized;

    const timer = setTimeout(() => {
      void authApi
        .checkUsernameAvailability(check.normalized)
        .then((res) => {
          if (latestQueryRef.current !== check.normalized) return;
          if (!res.valid) {
            setUsernameStatus("invalid");
            setUsernameFeedback(res.message || "Invalid username.");
          } else if (res.available) {
            setUsernameStatus("available");
            setUsernameFeedback(`@${check.normalized} is available`);
          } else {
            setUsernameStatus("taken");
            setUsernameFeedback(res.message || "Username is already taken.");
          }
        })
        .catch(() => {
          if (latestQueryRef.current !== check.normalized) return;
          setUsernameStatus("idle");
          setUsernameFeedback("");
        });
    }, 320);
    return () => clearTimeout(timer);
  }, [visible, username, user.username, tr]);

  const isDirty = useMemo(
    () =>
      name !== (user.name || "") ||
      username !== (user.username || "") ||
      email !== (user.email || "") ||
      phone !== (user.phone || "") ||
      bio !== (user.bio || "") ||
      city !== (user.city || "") ||
      favoriteSport !== (user.favoriteSport || "Cricket") ||
      avatarUrl !== (user.avatarUrl || "") ||
      coverPhotoUrl !== (user.coverPhotoUrl || "") ||
      isPrivate !== Boolean(user.isPrivateProfile) ||
      chatPrivacy !== (user.chatPrivacy || "everyone"),
    [
      name,
      username,
      email,
      phone,
      bio,
      city,
      favoriteSport,
      avatarUrl,
      coverPhotoUrl,
      isPrivate,
      chatPrivacy,
      user,
    ],
  );

  const requestClose = () => {
    if (saving || uploadingAvatar || uploadingCover) return;
    if (isDirty) {
      setDiscardConfirm(true);
      return;
    }
    onClose();
  };

  const handlePickImage = async (
    target: "avatar" | "cover",
    source: "library" | "camera",
  ) => {
    const busy = target === "avatar" ? uploadingAvatar : uploadingCover;
    if (busy || saving) return;
    triggerLightHaptic();
    setError(null);
    const cropAspect: [number, number] = target === "avatar" ? [1, 1] : [16, 9];
    const result =
      source === "camera"
        ? await captureMediaWithCamera({
            allowVideos: false,
            allowsEditing: true,
            aspect: cropAspect,
          }).then((r) => ({
            assets: r.asset ? [r.asset] : [],
            error: r.error,
            cancelled: r.cancelled,
          }))
        : await pickMediaFromLibrary({
            allowVideos: false,
            allowsMultiple: false,
            allowsEditing: true,
            aspect: cropAspect,
          });

    if (result.error) {
      setError(result.error);
      return;
    }
    const asset = result.assets[0];
    if (result.cancelled || !asset) return;

    if (target === "avatar") setUploadingAvatar(true);
    else setUploadingCover(true);
    try {
      const uploaded = await communityApi.uploadMedia({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        context: "avatar",
      });
      if (target === "avatar") setAvatarUrl(uploaded.url);
      else setCoverPhotoUrl(uploaded.url);
      showToast(
        target === "avatar"
          ? tr("Profile photo uploaded.", "प्रोफ़ाइल फ़ोटो अपलोड हो गई।")
          : tr("Cover photo uploaded.", "कवर फ़ोटो अपलोड हो गई।"),
        "ok",
        2600,
      );
    } catch (err) {
      const msg = extractApiError(err, "Failed to upload image.");
      setError(msg);
      showToast(msg, "err", 3500);
    } finally {
      if (target === "avatar") setUploadingAvatar(false);
      else setUploadingCover(false);
    }
  };

  const handleSave = async () => {
    if (saving || uploadingAvatar || uploadingCover) return;
    if (!name.trim()) {
      setError(tr("Full name is required.", "पूरा नाम आवश्यक है।"));
      return;
    }
    const check = validateClientUsername(username);
    if (!check.valid) {
      setError(check.message || "Please enter a valid username.");
      return;
    }
    if (usernameStatus === "taken" || usernameStatus === "invalid") {
      setError(usernameFeedback || "Choose an available username.");
      return;
    }
    const normEmail = email.trim().toLowerCase();
    if (!normEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normEmail)) {
      setError(tr("Enter a valid email address.", "मान्य ईमेल पता दर्ज करें।"));
      return;
    }

    triggerLightHaptic();
    const prevUser = user;
    const optimisticUser: CustomerUser = {
      ...user,
      name: name.trim(),
      username: check.normalized,
      email: normEmail,
      phone: phone.trim(),
      bio: bio.trim(),
      city: city.trim(),
      favoriteSport,
      avatarUrl,
      coverPhotoUrl,
      isPrivateProfile: isPrivate,
      chatPrivacy,
    };

    setSaving(true);
    setError(null);
    onSaved(optimisticUser);

    try {
      const privacyChanged = Boolean(user.isPrivateProfile) !== Boolean(isPrivate);
      const updated = await authApi.updateProfile({
        name: name.trim(),
        username: check.normalized,
        email: normEmail,
        phone: phone.trim(),
        bio: bio.trim(),
        city: city.trim(),
        favoriteSport,
        avatarUrl,
        coverPhotoUrl,
        isPrivateProfile: isPrivate,
        chatPrivacy,
      });
      if (privacyChanged) {
        await communityApi.updateAccountPrivacy({ isPrivateProfile: isPrivate });
      }
      onSaved(updated);
      showToast(
        tr(
          "Profile & privacy settings saved.",
          "प्रोफ़ाइल और प्राइवेसी सेटिंग्स सहेजी गईं।",
        ),
        "ok",
        3000,
      );
      onClose();
    } catch (err) {
      onSaved(prevUser);
      const msg = extractApiError(err, "Could not update profile.");
      setError(msg);
      showToast(msg, "err", 3800);
    } finally {
      setSaving(false);
    }
  };

  const resolvedCover = resolveApiMediaUrl(coverPhotoUrl);
  const isBusy = saving || uploadingAvatar || uploadingCover;
  const canSave =
    !isBusy &&
    usernameStatus !== "taken" &&
    usernameStatus !== "invalid" &&
    usernameStatus !== "checking";

  const usernameOk =
    usernameStatus === "available" || usernameStatus === "current";
  const usernameBad =
    usernameStatus === "taken" || usernameStatus === "invalid";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={requestClose}
      statusBarTranslucent
    >
      <Pressable
        style={[
          styles.overlay,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.72)" },
        ]}
        onPress={requestClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetWrap}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong || colors.border,
              },
            ]}
          >
            {/* ══════════ HEADER (fixed) ══════════ */}
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View
                style={[
                  styles.headerIcon,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <UserIcon size={18} color={colors.brand} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tr(
                    "Account & Community Profile",
                    "अकाउंट और कम्युनिटी प्रोफ़ाइल",
                  )}
                </Text>
                {isDirty ? (
                  <View style={styles.dirtyRow}>
                    <View
                      style={[styles.dirtyDot, { backgroundColor: amber }]}
                    />
                    <Text style={[styles.dirtyText, { color: amber }]}>
                      {tr("Unsaved changes", "असहेजे बदलाव")}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Pressable
                disabled={isBusy}
                onPress={requestClose}
                hitSlop={10}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted },
                ]}
                accessibilityLabel="Close"
              >
                <X size={19} color={colors.muted} />
              </Pressable>
            </View>

            {/* ══════════ SCROLLABLE BODY ══════════ */}
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
              bounces
            >
              {error ? (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: dangerSoft,
                      borderColor: dangerBorder,
                    },
                  ]}
                >
                  <AlertCircle size={15} color={dangerText} />
                  <Text style={[styles.errorText, { color: dangerText }]}>
                    {error}
                  </Text>
                </View>
              ) : null}

              {/* Cover Photo */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("Cover Photo", "कवर फ़ोटो")}
                </Text>
                <View style={[styles.coverBox, { borderColor: colors.border }]}>
                  {resolvedCover ? (
                    <Image
                      source={{ uri: resolvedCover }}
                      style={styles.coverImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.coverPlaceholder}>
                      <Text style={styles.coverPlaceholderText}>
                        {tr(
                          "Default athletic banner active",
                          "डिफ़ॉल्ट स्पोर्ट्स बैनर सक्रिय",
                        )}
                      </Text>
                    </View>
                  )}
                  {uploadingCover ? (
                    <View style={styles.uploadOverlay}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
                <View style={styles.mediaBtnsRow}>
                  <Pressable
                    disabled={isBusy}
                    onPress={() => void handlePickImage("cover", "camera")}
                    style={({ pressed }) => [
                      styles.mediaBtn,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                        opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
                      },
                    ]}
                    accessibilityLabel="Take cover photo with camera"
                  >
                    <Camera size={14} color={colors.brand} strokeWidth={2.2} />
                    <Text style={[styles.mediaBtnText, { color: colors.text }]}>
                      {tr("Camera", "कैमरा")}
                    </Text>
                  </Pressable>
                  <Pressable
                    disabled={isBusy}
                    onPress={() => void handlePickImage("cover", "library")}
                    style={({ pressed }) => [
                      styles.mediaBtn,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                        opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
                      },
                    ]}
                    accessibilityLabel="Pick cover photo from gallery"
                  >
                    <ImagePlus
                      size={14}
                      color={colors.brand}
                      strokeWidth={2.2}
                    />
                    <Text style={[styles.mediaBtnText, { color: colors.text }]}>
                      {tr("Gallery", "गैलरी")}
                    </Text>
                  </Pressable>
                  {coverPhotoUrl ? (
                    <Pressable
                      disabled={isBusy}
                      onPress={() => {
                        triggerLightHaptic();
                        setCoverPhotoUrl("");
                      }}
                      style={({ pressed }) => [
                        styles.removeBtn,
                        {
                          borderColor: dangerBorder,
                          backgroundColor: dangerSoft,
                          opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityLabel="Remove cover photo"
                    >
                      <Trash2 size={14} color={danger} strokeWidth={2.2} />
                      <Text style={[styles.removeBtnText, { color: danger }]}>
                        {tr("Reset", "हटाएं")}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {/* Profile DP */}
              <View style={styles.dpSection}>
                <View style={styles.dpWrap}>
                  <TeamAvatar
                    name={name || user.name || "M"}
                    logoUrl={avatarUrl}
                    size={68}
                  />
                  {uploadingAvatar ? (
                    <View style={styles.dpOverlay}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
                <View style={styles.dpActions}>
                  <Text style={[styles.label, { color: colors.textBody }]}>
                    {tr("Profile Photo (DP)", "प्रोफ़ाइल फ़ोटो (DP)")}
                  </Text>
                  <View style={styles.mediaBtnsRow}>
                    <Pressable
                      disabled={isBusy}
                      onPress={() => void handlePickImage("avatar", "camera")}
                      style={({ pressed }) => [
                        styles.mediaBtn,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderColor: colors.border,
                          opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityLabel="Take profile photo with camera"
                    >
                      <Camera
                        size={14}
                        color={colors.brand}
                        strokeWidth={2.2}
                      />
                      <Text
                        style={[styles.mediaBtnText, { color: colors.text }]}
                      >
                        {tr("Camera", "कैमरा")}
                      </Text>
                    </Pressable>
                    <Pressable
                      disabled={isBusy}
                      onPress={() => void handlePickImage("avatar", "library")}
                      style={({ pressed }) => [
                        styles.mediaBtn,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderColor: colors.border,
                          opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityLabel="Pick profile photo from gallery"
                    >
                      <ImagePlus
                        size={14}
                        color={colors.brand}
                        strokeWidth={2.2}
                      />
                      <Text
                        style={[styles.mediaBtnText, { color: colors.text }]}
                      >
                        {tr("Gallery", "गैलरी")}
                      </Text>
                    </Pressable>
                    {avatarUrl ? (
                      <Pressable
                        disabled={isBusy}
                        onPress={() => {
                          triggerLightHaptic();
                          setAvatarUrl("");
                        }}
                        style={({ pressed }) => [
                          styles.removeBtn,
                          {
                            borderColor: dangerBorder,
                            backgroundColor: dangerSoft,
                            opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
                          },
                        ]}
                        accessibilityLabel="Remove profile photo"
                      >
                        <Trash2 size={14} color={danger} strokeWidth={2.2} />
                        <Text style={[styles.removeBtnText, { color: danger }]}>
                          {tr("Remove", "हटाएं")}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>

              {/* Full Name */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("Full Name", "पूरा नाम")}
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Username */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("Username", "यूज़रनेम")}
                </Text>
                <View style={styles.usernameWrap}>
                  <AtSign
                    size={15}
                    color={colors.muted}
                    style={styles.usernameIcon}
                  />
                  <TextInput
                    value={username}
                    onChangeText={(v) =>
                      setUsername(
                        v.replace(/[^a-zA-Z0-9._]/g, "").toLowerCase(),
                      )
                    }
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={30}
                    style={[
                      styles.input,
                      {
                        paddingLeft: 32,
                        paddingRight: 32,
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: usernameOk
                          ? emerald
                          : usernameBad
                          ? danger
                          : colors.border,
                        color: colors.text,
                      },
                    ]}
                    placeholderTextColor={colors.muted}
                  />
                  <View style={styles.usernameRight}>
                    {usernameStatus === "checking" ? (
                      <ActivityIndicator size="small" color={colors.muted} />
                    ) : usernameOk ? (
                      <CheckCircle2
                        size={16}
                        color={emerald}
                        strokeWidth={2.4}
                      />
                    ) : usernameBad ? (
                      <AlertCircle size={16} color={danger} strokeWidth={2.4} />
                    ) : null}
                  </View>
                </View>
                {usernameFeedback ? (
                  <Text
                    style={[
                      styles.usernameFeedback,
                      {
                        color: usernameOk
                          ? emerald
                          : usernameStatus === "checking"
                          ? colors.muted
                          : danger,
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {usernameFeedback}
                  </Text>
                ) : null}
              </View>

              {/* Email */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("Email Address", "ईमेल पता")}
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Phone */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("Mobile Number (Optional)", "मोबाइल नंबर (वैकल्पिक)")}
                </Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="+91 98765 43210"
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {/* City */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("City / Village", "शहर / गांव")}
                </Text>
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  placeholder={tr("e.g. Jaipur, Rohtak", "जैसे जयपुर, रोहतक")}
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {/* Favorite Sport */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("Favorite Sport", "पसंदीदा खेल")}
                </Text>
                <View style={styles.chipsRow}>
                  {SPORTS.map((sp) => {
                    const active = favoriteSport === sp;
                    return (
                      <Pressable
                        key={sp}
                        onPress={() => {
                          triggerLightHaptic();
                          setFavoriteSport(sp);
                        }}
                        style={({ pressed }) => [
                          styles.chip,
                          {
                            backgroundColor: active
                              ? colors.brand
                              : colors.surfaceMuted,
                            borderColor: active ? colors.brand : colors.border,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: active ? "#FFFFFF" : colors.textBody,
                            },
                          ]}
                        >
                          {sp}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Chat Privacy */}
              <View style={styles.field}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Lock size={13} color={colors.muted} strokeWidth={2.2} />
                  <Text style={[styles.label, { color: colors.textBody }]}>
                    {tr("Who Can Message Me", "मुझे कौन मैसेज कर सकता है")}
                  </Text>
                </View>
                <View style={styles.chipsRow}>
                  {CHAT_PRIVACY_OPTIONS.map((opt) => {
                    const active = chatPrivacy === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => {
                          triggerLightHaptic();
                          setChatPrivacy(opt.value);
                        }}
                        style={({ pressed }) => [
                          styles.chip,
                          {
                            backgroundColor: active
                              ? colors.brand
                              : colors.surfaceMuted,
                            borderColor: active ? colors.brand : colors.border,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: active ? "#FFFFFF" : colors.textBody,
                            },
                          ]}
                        >
                          {tr(opt.labelEn, opt.labelHi)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Bio */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr("Sports Bio", "स्पोर्ट्स बायो")}
                </Text>
                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder={tr(
                    "Share your position, club, achievements...",
                    "अपनी पोजीशन, क्लब या उपलब्धियां लिखें...",
                  )}
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    styles.textArea,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  multiline
                  maxLength={300}
                />
              </View>

              {/* Private Profile */}
              <View
                style={[
                  styles.switchRow,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={[styles.switchTitle, { color: colors.text }]}>
                    {tr(
                      "Private Community Profile",
                      "प्राइवेट कम्युनिटी प्रोफ़ाइल",
                    )}
                  </Text>
                  <Text style={[styles.switchDesc, { color: colors.muted }]}>
                    {tr(
                      "Approve new followers before they see your updates.",
                      "नए फ़ॉलोअर्स को मंज़ूरी देने के बाद ही उन्हें अपडेट दिखेंगे।",
                    )}
                  </Text>
                </View>
                <Switch
                  value={isPrivate}
                  onValueChange={(nextVal) => {
                    triggerLightHaptic();
                    setPendingPrivacyChange(nextVal);
                  }}
                  trackColor={{
                    false: isDark ? "#334155" : "#CBD5E1",
                    true: colors.brand,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Bottom spacer for comfortable scroll */}
              <View style={{ height: 12 }} />
            </ScrollView>

            {/* ══════════ FOOTER (fixed) ══════════ */}
            {discardConfirm ? (
              <View
                style={[
                  styles.discardBar,
                  {
                    backgroundColor: amberSoft,
                    borderTopColor: amberBorder,
                  },
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 7,
                    flex: 1,
                  }}
                >
                  <AlertCircle size={15} color={amber} strokeWidth={2.4} />
                  <Text
                    style={[styles.discardText, { color: amber }]}
                    numberOfLines={2}
                  >
                    {tr("Discard unsaved changes?", "बदलाव रद्द करें?")}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pressable
                    onPress={() => setDiscardConfirm(false)}
                    style={({ pressed }) => [
                      styles.keepBtn,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.keepBtnText, { color: colors.text }]}>
                      {tr("Keep", "रखें")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setDiscardConfirm(false);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.discardBtn,
                      {
                        backgroundColor: danger,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.discardBtnText}>
                      {tr("Discard", "रद्द करें")}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.footer,
                  {
                    borderTopColor: colors.border,
                    backgroundColor: colors.surface,
                  },
                ]}
              >
                <Pressable
                  disabled={isBusy}
                  onPress={requestClose}
                  style={({ pressed }) => [
                    styles.cancelBtn,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceMuted,
                      opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.cancelText, { color: colors.text }]}>
                    {tr("Cancel", "रद्द करें")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleSave()}
                  disabled={!canSave}
                  style={({ pressed }) => [
                    styles.saveBtn,
                    {
                      backgroundColor: colors.brand,
                      opacity: !canSave ? 0.55 : pressed ? 0.9 : 1,
                    },
                  ]}
                  accessibilityLabel="Save profile changes"
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {tr("Save Changes", "बदलाव सहेजें")}
                    </Text>
                  )}
                </Pressable>
              </View>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>

      {pendingPrivacyChange !== null ? (
        <Pressable
          onPress={() => setPendingPrivacyChange(null)}
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "rgba(2,6,23,0.62)",
            justifyContent: "flex-end",
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              paddingHorizontal: 18,
              paddingTop: 10,
              paddingBottom: 24,
              gap: 10,
            }}
          >
            <View
              style={{
                width: 42,
                height: 4,
                borderRadius: 99,
                backgroundColor: isDark ? "#475569" : "#CBD5E1",
                alignSelf: "center",
                marginBottom: 4,
              }}
            />
            <Text
              style={{
                fontSize: 17,
                fontWeight: "800",
                color: colors.text,
                textAlign: "center",
              }}
            >
              {pendingPrivacyChange
                ? tr("Switch to Private Account?", "प्राइवेट अकाउंट पर स्विच करें?")
                : tr("Switch to Public Account?", "पब्लिक अकाउंट पर स्विच करें?")}
            </Text>
            <Text
              style={{
                fontSize: 13,
                lineHeight: 19,
                color: colors.muted,
                textAlign: "center",
                marginBottom: 4,
              }}
            >
              {pendingPrivacyChange
                ? tr(
                    "Existing followers stay connected. New followers must send a request for your approval before viewing your posts, reels, Huddles, and lists.",
                    "मौजूदा फ़ॉलोअर्स बने रहेंगे। नए फ़ॉलोअर्स को आपकी पोस्ट, रील्स और लिस्ट देखने से पहले अनुमति लेनी होगी।",
                  )
                : tr(
                    "Anyone on MaidanLive will be able to follow you immediately and view your content and follower lists.",
                    "MaidanLive पर कोई भी आपको तुरंत फ़ॉलो कर सकेगा और आपकी सामग्री देख सकेगा।",
                  )}
            </Text>
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setIsPrivate(pendingPrivacyChange);
                setPendingPrivacyChange(null);
              }}
              style={{
                minHeight: 48,
                borderRadius: 12,
                backgroundColor: colors.brand,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 14.5, fontWeight: "800" }}>
                {pendingPrivacyChange
                  ? tr("Make Private", "प्राइवेट करें")
                  : tr("Make Public", "पब्लिक करें")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPendingPrivacyChange(null)}
              style={{
                minHeight: 48,
                borderRadius: 12,
                backgroundColor: colors.surfaceMuted,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: colors.text, fontSize: 14.5, fontWeight: "700" }}>
                {tr("Cancel", "रद्द करें")}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },

  /**
   * FIX: `flex: 1` + `justifyContent: 'flex-end'` so the sheet sits at the
   * bottom AND can grow up to `maxHeight`. Without `flex: 1`, the
   * KeyboardAvoidingView collapses to content height and the internal
   * ScrollView can't compute its own scroll range.
   */
  sheetWrap: {
    flex: 1,
    maxHeight: "94%",
    justifyContent: "flex-end",
  },

  sheet: {
    flex: 1, // ← CRITICAL: makes header/scroll/footer lay out as 3 rows
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: "hidden",
  },

  /* Header (fixed height) */
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexShrink: 0,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  title: {
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  dirtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  dirtyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dirtyText: {
    fontSize: 11,
    fontWeight: "700",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /**
   * FIX: ScrollView gets `flex: 1` so it fills whatever space remains
   * between the header and footer. This is what makes the scroll work.
   */
  scroll: {
    flex: 1,
  },

  body: {
    padding: 16,
    paddingBottom: 24,
    gap: 15,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
    lineHeight: 17,
  },

  /* Cover */
  coverBox: {
    height: 118,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    backgroundColor: "#0A1633",
  },
  coverImg: {
    width: "100%",
    height: "100%",
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  coverPlaceholderText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12.5,
    fontWeight: "600",
    textAlign: "center",
  },
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2,6,23,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* DP */
  dpSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  dpWrap: {
    position: "relative",
    flexShrink: 0,
  },
  dpOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 34,
    backgroundColor: "rgba(2,6,23,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  dpActions: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },

  /* Media buttons */
  mediaBtnsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  mediaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  mediaBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  removeBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
  },

  /* Fields */
  field: {
    gap: 7,
  },
  label: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: "top",
    lineHeight: 19,
  },

  /* Username */
  usernameWrap: {
    position: "relative",
    justifyContent: "center",
  },
  usernameIcon: {
    position: "absolute",
    left: 12,
    zIndex: 2,
  },
  usernameRight: {
    position: "absolute",
    right: 12,
    zIndex: 2,
  },
  usernameFeedback: {
    fontSize: 11.5,
    fontWeight: "700",
    lineHeight: 15,
  },

  /* Chips */
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },

  /* Switch */
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
  },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  switchDesc: {
    fontSize: 11.5,
    lineHeight: 16,
  },

  /* Discard bar */
  discardBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    flexShrink: 0,
  },
  discardText: {
    fontSize: 12.5,
    fontWeight: "700",
    flex: 1,
  },
  keepBtn: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  keepBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  discardBtn: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
  },
  discardBtnText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
  },

  /* Footer */
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexShrink: 0,
  },
  cancelBtn: {
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  saveBtn: {
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
});

import { useEffect, useMemo, useRef, useState } from 'react';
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
} from 'react-native';
import {
  AlertCircle,
  AtSign,
  Camera,
  CheckCircle2,
  ImagePlus,
  Lock,
  Trash2,
  X,
} from 'lucide-react-native';
import { useSingleActiveForm } from '../../utils/formManager';
import { authApi, type CustomerUser } from '../../services/authApi';
import { communityApi } from '../../services/communityApi';
import { extractApiError, resolveApiMediaUrl } from '../../api/client';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
} from '../../utils/mediaPicker';
import { TeamAvatar } from '../home/TeamAvatar';

const SPORTS = [
  'Cricket',
  'Kabaddi',
  'Football',
  'Volleyball',
  'Badminton',
  'Athletics',
  'Basketball',
  'Kho-Kho',
  'Hockey',
  'Other',
] as const;

const CHAT_PRIVACY_OPTIONS: Array<{
  value: 'everyone' | 'followers' | 'mutuals';
  labelEn: string;
  labelHi: string;
}> = [
  { value: 'everyone', labelEn: 'Everyone', labelHi: 'सभी लोग' },
  { value: 'followers', labelEn: 'Followers', labelHi: 'फ़ॉलोअर्स' },
  { value: 'mutuals', labelEn: 'Mutuals', labelHi: 'म्यूचुअल' },
];

function validateClientUsername(raw: string): {
  valid: boolean;
  normalized: string;
  message?: string;
} {
  let u = raw.trim().toLowerCase();
  if (u.startsWith('@')) u = u.slice(1);
  if (!u) return { valid: false, normalized: u, message: 'Username is required.' };
  if (u.length < 3 || u.length > 30) {
    return { valid: false, normalized: u, message: 'Username must be 3–30 characters.' };
  }
  if (!/^[a-z0-9._]+$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Use only letters, numbers, dots (.), and underscores (_).',
    };
  }
  if (/^[._]|[._]$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Cannot start or end with a dot or underscore.',
    };
  }
  if (/\.\.|__|._|_\./.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Cannot contain consecutive dots or underscores.',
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
  useSingleActiveForm('edit-profile', visible, onClose);

  const [name, setName] = useState(user.name || '');
  const [username, setUsername] = useState(user.username || '');
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [bio, setBio] = useState(user.bio || '');
  const [city, setCity] = useState(user.city || '');
  const [favoriteSport, setFavoriteSport] = useState(user.favoriteSport || 'Cricket');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(user.coverPhotoUrl || '');
  const [isPrivate, setIsPrivate] = useState(Boolean(user.isPrivateProfile));
  const [chatPrivacy, setChatPrivacy] = useState<'everyone' | 'followers' | 'mutuals'>(
    user.chatPrivacy || 'everyone'
  );

  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'current' | 'available' | 'taken' | 'invalid'
  >('idle');
  const [usernameFeedback, setUsernameFeedback] = useState('');
  const latestQueryRef = useRef('');

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [discardConfirm, setDiscardConfirm] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(user.name || '');
    setUsername(user.username || '');
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setBio(user.bio || '');
    setCity(user.city || '');
    setFavoriteSport(user.favoriteSport || 'Cricket');
    setAvatarUrl(user.avatarUrl || '');
    setCoverPhotoUrl(user.coverPhotoUrl || '');
    setIsPrivate(Boolean(user.isPrivateProfile));
    setChatPrivacy(user.chatPrivacy || 'everyone');
    setError(null);
    setDiscardConfirm(false);
    if (user.username) {
      setUsernameStatus('current');
      setUsernameFeedback(`@${user.username}`);
    } else {
      setUsernameStatus('idle');
      setUsernameFeedback('');
    }
  }, [visible, user]);

  useEffect(() => {
    if (!visible) return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameFeedback('');
      return;
    }
    const check = validateClientUsername(trimmed);
    if (!check.valid) {
      setUsernameStatus('invalid');
      setUsernameFeedback(check.message || 'Invalid username.');
      return;
    }
    const currentNorm = (user.username || '').trim().toLowerCase();
    if (currentNorm && check.normalized === currentNorm) {
      setUsernameStatus('current');
      setUsernameFeedback(`Current handle: @${currentNorm}`);
      return;
    }
    setUsernameStatus('checking');
    setUsernameFeedback(tr('Checking availability...', 'उपलब्धता जांच रहे हैं...'));
    latestQueryRef.current = check.normalized;

    const timer = setTimeout(() => {
      void authApi
        .checkUsernameAvailability(check.normalized)
        .then((res) => {
          if (latestQueryRef.current !== check.normalized) return;
          if (!res.valid) {
            setUsernameStatus('invalid');
            setUsernameFeedback(res.message || 'Invalid username.');
          } else if (res.available) {
            setUsernameStatus('available');
            setUsernameFeedback(`@${check.normalized} is available`);
          } else {
            setUsernameStatus('taken');
            setUsernameFeedback(res.message || 'Username is already taken.');
          }
        })
        .catch(() => {
          if (latestQueryRef.current !== check.normalized) return;
          setUsernameStatus('idle');
          setUsernameFeedback('');
        });
    }, 320);
    return () => clearTimeout(timer);
  }, [visible, username, user.username, tr]);

  const isDirty = useMemo(
    () =>
      name !== (user.name || '') ||
      username !== (user.username || '') ||
      email !== (user.email || '') ||
      phone !== (user.phone || '') ||
      bio !== (user.bio || '') ||
      city !== (user.city || '') ||
      favoriteSport !== (user.favoriteSport || 'Cricket') ||
      avatarUrl !== (user.avatarUrl || '') ||
      coverPhotoUrl !== (user.coverPhotoUrl || '') ||
      isPrivate !== Boolean(user.isPrivateProfile) ||
      chatPrivacy !== (user.chatPrivacy || 'everyone'),
    [name, username, email, phone, bio, city, favoriteSport, avatarUrl, coverPhotoUrl, isPrivate, chatPrivacy, user]
  );

  const requestClose = () => {
    if (saving || uploadingAvatar || uploadingCover) return;
    if (isDirty) {
      setDiscardConfirm(true);
      return;
    }
    onClose();
  };

  const handlePickImage = async (target: 'avatar' | 'cover', source: 'library' | 'camera') => {
    const busy = target === 'avatar' ? uploadingAvatar : uploadingCover;
    if (busy || saving) return;
    setError(null);
    const cropAspect: [number, number] = target === 'avatar' ? [1, 1] : [16, 9];
    const result =
      source === 'camera'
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

    if (target === 'avatar') setUploadingAvatar(true);
    else setUploadingCover(true);
    try {
      const uploaded = await communityApi.uploadMedia({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        context: 'avatar',
      });
      if (target === 'avatar') setAvatarUrl(uploaded.url);
      else setCoverPhotoUrl(uploaded.url);
      showToast(
        target === 'avatar'
          ? tr('Profile photo uploaded.', 'प्रोफ़ाइल फ़ोटो अपलोड हो गई।')
          : tr('Cover photo uploaded.', 'कवर फ़ोटो अपलोड हो गई।'),
        'ok',
        2600
      );
    } catch (err) {
      const msg = extractApiError(err, 'Failed to upload image.');
      setError(msg);
      showToast(msg, 'err', 3500);
    } finally {
      if (target === 'avatar') setUploadingAvatar(false);
      else setUploadingCover(false);
    }
  };

  const handleSave = async () => {
    if (saving || uploadingAvatar || uploadingCover) return;
    if (!name.trim()) {
      setError(tr('Full name is required.', 'पूरा नाम आवश्यक है।'));
      return;
    }
    const check = validateClientUsername(username);
    if (!check.valid) {
      setError(check.message || 'Please enter a valid username.');
      return;
    }
    if (usernameStatus === 'taken' || usernameStatus === 'invalid') {
      setError(usernameFeedback || 'Choose an available username.');
      return;
    }
    const normEmail = email.trim().toLowerCase();
    if (!normEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normEmail)) {
      setError(tr('Enter a valid email address.', 'मान्य ईमेल पता दर्ज करें।'));
      return;
    }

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
    // Instant optimistic update
    onSaved(optimisticUser);

    try {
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
      onSaved(updated);
      showToast(
        tr('Profile & privacy settings saved.', 'प्रोफ़ाइल और प्राइवेसी सेटिंग्स सहेजी गईं।'),
        'ok',
        3000
      );
      onClose();
    } catch (err) {
      // Revert optimistic update on failure
      onSaved(prevUser);
      const msg = extractApiError(err, 'Could not update profile.');
      setError(msg);
      showToast(msg, 'err', 3800);
    } finally {
      setSaving(false);
    }
  };

  const resolvedCover = resolveApiMediaUrl(coverPhotoUrl);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={requestClose}
    >
      <Pressable style={styles.overlay} onPress={requestClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetWrap}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Header */}
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {tr('Account & Community Profile', 'अकाउंट और कम्युनिटी प्रोफ़ाइल')}
                </Text>
                {isDirty ? (
                  <Text style={styles.dirtyText}>
                    {tr('Unsaved changes', 'असहेजे बदलाव')}
                  </Text>
                ) : null}
              </View>
              <Pressable
                disabled={saving || uploadingAvatar || uploadingCover}
                onPress={requestClose}
                hitSlop={8}
                style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              >
                <X size={19} color={colors.muted} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
            >
              {error ? (
                <View style={styles.errorBanner}>
                  <AlertCircle size={15} color="#DC2626" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Cover Photo Editor */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('Cover Photo', 'कवर फ़ोटो')}
                </Text>
                <View
                  style={[
                    styles.coverBox,
                    { borderColor: colors.border },
                  ]}
                >
                  {resolvedCover ? (
                    <Image
                      source={{ uri: resolvedCover }}
                      style={styles.coverImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.coverPlaceholder}>
                      <Text style={styles.coverPlaceholderText}>
                        {tr('Default athletic banner active', 'डिफ़ॉल्ट स्पोर्ट्स बैनर सक्रिय')}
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
                    disabled={uploadingCover || saving}
                    onPress={() => void handlePickImage('cover', 'camera')}
                    style={[
                      styles.mediaBtn,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    <Camera size={14} color={colors.brand} />
                    <Text style={[styles.mediaBtnText, { color: colors.text }]}>
                      {tr('Cover Camera', 'कैमरा')}
                    </Text>
                  </Pressable>
                  <Pressable
                    disabled={uploadingCover || saving}
                    onPress={() => void handlePickImage('cover', 'library')}
                    style={[
                      styles.mediaBtn,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    <ImagePlus size={14} color={colors.brand} />
                    <Text style={[styles.mediaBtnText, { color: colors.text }]}>
                      {tr('Cover Gallery', 'गैलरी')}
                    </Text>
                  </Pressable>
                  {coverPhotoUrl ? (
                    <Pressable
                      disabled={uploadingCover || saving}
                      onPress={() => setCoverPhotoUrl('')}
                      style={styles.removeBtn}
                    >
                      <Trash2 size={14} color="#DC2626" />
                      <Text style={styles.removeBtnText}>{tr('Reset', 'हटाएं')}</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {/* Profile DP Editor */}
              <View style={styles.dpSection}>
                <View style={styles.dpWrap}>
                  <TeamAvatar name={name || user.name || 'M'} logoUrl={avatarUrl} size={68} />
                  {uploadingAvatar ? (
                    <View style={styles.dpOverlay}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
                <View style={styles.dpActions}>
                  <Text style={[styles.label, { color: colors.textBody }]}>
                    {tr('Profile Photo (DP)', 'प्रोफ़ाइल फ़ोटो (DP)')}
                  </Text>
                  <View style={styles.mediaBtnsRow}>
                    <Pressable
                      disabled={uploadingAvatar || saving}
                      onPress={() => void handlePickImage('avatar', 'camera')}
                      style={[
                        styles.mediaBtn,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <Camera size={14} color={colors.brand} />
                      <Text style={[styles.mediaBtnText, { color: colors.text }]}>
                        {tr('Camera', 'कैमरा')}
                      </Text>
                    </Pressable>
                    <Pressable
                      disabled={uploadingAvatar || saving}
                      onPress={() => void handlePickImage('avatar', 'library')}
                      style={[
                        styles.mediaBtn,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <ImagePlus size={14} color={colors.brand} />
                      <Text style={[styles.mediaBtnText, { color: colors.text }]}>
                        {tr('Gallery', 'गैलरी')}
                      </Text>
                    </Pressable>
                    {avatarUrl ? (
                      <Pressable
                        disabled={uploadingAvatar || saving}
                        onPress={() => setAvatarUrl('')}
                        style={styles.removeBtn}
                      >
                        <Trash2 size={14} color="#DC2626" />
                        <Text style={styles.removeBtnText}>{tr('Remove', 'हटाएं')}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>

              {/* Full Name */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('Full Name', 'पूरा नाम')}
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Username with live check */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('Username', 'यूज़रनेम')}
                </Text>
                <View style={styles.usernameWrap}>
                  <AtSign size={15} color={colors.muted} style={styles.usernameIcon} />
                  <TextInput
                    value={username}
                    onChangeText={(v) =>
                      setUsername(v.replace(/[^a-zA-Z0-9._]/g, '').toLowerCase())
                    }
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={30}
                    style={[
                      styles.input,
                      {
                        paddingLeft: 32,
                        paddingRight: 32,
                        backgroundColor: colors.inputBg,
                        borderColor:
                          usernameStatus === 'available' || usernameStatus === 'current'
                            ? '#10B981'
                            : usernameStatus === 'taken' || usernameStatus === 'invalid'
                              ? '#EF4444'
                              : colors.border,
                        color: colors.text,
                      },
                    ]}
                    placeholderTextColor={colors.muted}
                  />
                  <View style={styles.usernameRight}>
                    {usernameStatus === 'checking' ? (
                      <ActivityIndicator size="small" color={colors.muted} />
                    ) : usernameStatus === 'available' || usernameStatus === 'current' ? (
                      <CheckCircle2 size={16} color="#10B981" />
                    ) : usernameStatus === 'taken' || usernameStatus === 'invalid' ? (
                      <AlertCircle size={16} color="#EF4444" />
                    ) : null}
                  </View>
                </View>
                {usernameFeedback ? (
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '600',
                      color:
                        usernameStatus === 'available' || usernameStatus === 'current'
                          ? '#059669'
                          : usernameStatus === 'checking'
                            ? colors.muted
                            : '#DC2626',
                    }}
                  >
                    {usernameFeedback}
                  </Text>
                ) : null}
              </View>

              {/* Email & Phone */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('Email Address', 'ईमेल पता')}
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholderTextColor={colors.muted}
                />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('Mobile Number (Optional)', 'मोबाइल नंबर (वैकल्पिक)')}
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
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {/* City */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('City / Village', 'शहर / गांव')}
                </Text>
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  placeholder={tr('e.g. Jaipur, Rohtak', 'जैसे जयपुर, रोहतक')}
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {/* Favorite Sport */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('Favorite Sport', 'पसंदीदा खेल')}
                </Text>
                <View style={styles.chipsRow}>
                  {SPORTS.map((sp) => {
                    const active = favoriteSport === sp;
                    return (
                      <Pressable
                        key={sp}
                        onPress={() => setFavoriteSport(sp)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.brand : colors.surfaceMuted,
                            borderColor: active ? colors.brand : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? '#FFFFFF' : colors.textBody },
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Lock size={13} color={colors.muted} />
                  <Text style={[styles.label, { color: colors.textBody }]}>
                    {tr('Who Can Message Me', 'मुझे कौन मैसेज कर सकता है')}
                  </Text>
                </View>
                <View style={styles.chipsRow}>
                  {CHAT_PRIVACY_OPTIONS.map((opt) => {
                    const active = chatPrivacy === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setChatPrivacy(opt.value)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.brand : colors.surfaceMuted,
                            borderColor: active ? colors.brand : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? '#FFFFFF' : colors.textBody },
                          ]}
                        >
                          {tr(opt.labelEn, opt.labelHi)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Sports Bio */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  {tr('Sports Bio', 'स्पोर्ट्स बायो')}
                </Text>
                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder={tr(
                    'Share your position, club, achievements...',
                    'अपनी पोजीशन, क्लब या उपलब्धियां लिखें...'
                  )}
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    styles.textArea,
                    {
                      backgroundColor: colors.inputBg,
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
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.switchTitle, { color: colors.text }]}>
                    {tr('Private Community Profile', 'प्राइवेट कम्युनिटी प्रोफ़ाइल')}
                  </Text>
                  <Text style={[styles.switchDesc, { color: colors.muted }]}>
                    {tr(
                      'Approve new followers before they see your updates.',
                      'नए फ़ॉलोअर्स को मंज़ूरी देने के बाद ही उन्हें अपडेट दिखेंगे।'
                    )}
                  </Text>
                </View>
                <Switch
                  value={isPrivate}
                  onValueChange={setIsPrivate}
                  trackColor={{ false: isDark ? '#334155' : '#CBD5E1', true: colors.brand }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </ScrollView>

            {/* Footer */}
            {discardConfirm ? (
              <View
                style={[
                  styles.discardBar,
                  { borderTopColor: '#FDE68A' },
                ]}
              >
                <Text style={styles.discardText}>
                  {tr('Discard unsaved changes?', 'बदलाव रद्द करें?')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={() => setDiscardConfirm(false)}
                    style={styles.keepBtn}
                  >
                    <Text style={styles.keepBtnText}>{tr('Keep', 'रखें')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setDiscardConfirm(false);
                      onClose();
                    }}
                    style={styles.discardBtn}
                  >
                    <Text style={styles.discardBtnText}>{tr('Discard', 'रद्द करें')}</Text>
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
                  disabled={saving || uploadingAvatar || uploadingCover}
                  onPress={requestClose}
                  style={[
                    styles.cancelBtn,
                    { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Text style={[styles.cancelText, { color: colors.text }]}>
                    {tr('Cancel', 'रद्द करें')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleSave()}
                  disabled={
                    saving ||
                    uploadingAvatar ||
                    uploadingCover ||
                    usernameStatus === 'taken' ||
                    usernameStatus === 'invalid' ||
                    usernameStatus === 'checking'
                  }
                  style={[
                    styles.saveBtn,
                    { backgroundColor: colors.brand },
                    (saving ||
                      uploadingAvatar ||
                      uploadingCover ||
                      usernameStatus === 'taken' ||
                      usernameStatus === 'invalid' ||
                      usernameStatus === 'checking') && { opacity: 0.55 },
                  ]}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {tr('Save Changes', 'बदलाव सहेजें')}
                    </Text>
                  )}
                </Pressable>
              </View>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.7)',
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    maxHeight: '92%',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  dirtyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '600',
  },
  coverBox: {
    height: 112,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#0A1633',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverPlaceholderText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '600',
  },
  uploadOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2,6,23,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  dpWrap: {
    position: 'relative',
  },
  dpOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 34,
    backgroundColor: 'rgba(2,6,23,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpActions: {
    flex: 1,
    gap: 8,
  },
  mediaBtnsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mediaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  mediaBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  removeBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  usernameWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  usernameIcon: {
    position: 'absolute',
    left: 11,
    zIndex: 2,
  },
  usernameRight: {
    position: 'absolute',
    right: 11,
    zIndex: 2,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  discardBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFBEB',
    borderTopWidth: 1,
  },
  discardText: {
    color: '#92400E',
    fontSize: 12.5,
    fontWeight: '700',
  },
  keepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  keepBtnText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
  },
  discardBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: '#DC2626',
  },
  discardBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  saveBtn: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});

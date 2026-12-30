import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  Archive,
  Camera,
  Check,
  Copy,
  Eraser,
  ExternalLink,
  ImagePlus,
  Link2,
  LogOut,
  Pin,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserMinus,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import {
  messagesApi,
  type DirectConversationItem,
  type DiscoverUserItem,
  type GroupChatSettings,
} from '../../services/messagesApi';
import { communityApi } from '../../services/communityApi';
import { extractApiError } from '../../api/client';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
} from '../../utils/mediaPicker';
import { TeamAvatar } from '../home/TeamAvatar';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface ChatInfoModalProps {
  visible: boolean;
  conversation: DirectConversationItem | null;
  currentUserId: string;
  onClose: () => void;
  onUpdated: (conv: DirectConversationItem) => void;
  onTogglePref: (field: 'isPinned' | 'isMuted' | 'isArchived') => void;
  onClearChat: () => void;
  onDeleteChat: () => void;
  onLeaveTeam: () => void;
  onOpenUserProfile: (userId: string) => void;
}

export function ChatInfoModal({
  visible,
  conversation,
  currentUserId,
  onClose,
  onUpdated,
  onTogglePref,
  onClearChat,
  onDeleteChat,
  onLeaveTeam,
  onOpenUserProfile,
}: ChatInfoModalProps) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const isTeam = conversation?.conversationType === 'group';
  const myRole = conversation?.group?.myRole;
  const canEditInfo =
    isTeam &&
    (myRole === 'ADMIN' ||
      conversation?.group?.settings?.editInfoPermission !== 'admins');
  const canAddMembers =
    isTeam &&
    (myRole === 'ADMIN' ||
      conversation?.group?.settings?.addMemberPermission !== 'admins');

  const [editingInfo, setEditingInfo] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [teamAvatar, setTeamAvatar] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteQuery, setInviteQuery] = useState('');
  const [inviteResults, setInviteResults] = useState<DiscoverUserItem[]>([]);
  const [inviteSearching, setInviteSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resettingInvite, setResettingInvite] = useState(false);
  const [copied, setCopied] = useState(false);

  // Theme-derived semantic colors (with safe fallbacks)
  const danger = (colors as any).danger || '#DC2626';
  const dangerSoft = (colors as any).dangerSoft || (isDark ? 'rgba(220,38,38,0.14)' : '#FEF2F2');
  const warn = (colors as any).warning || '#D97706';
  const warnSoft = (colors as any).warningSoft || (isDark ? 'rgba(217,119,6,0.14)' : '#FFFBEB');
  const ok = (colors as any).emerald || '#059669';
  const okSoft = (colors as any).emeraldSoft || (isDark ? 'rgba(5,150,105,0.14)' : '#ECFDF5');

  useEffect(() => {
    if (visible && conversation?.group) {
      setTeamName(conversation.group.name || '');
      setTeamDesc(conversation.group.description || '');
      setTeamAvatar(conversation.group.avatarUrl || '');
      setEditingInfo(false);
      setInviteOpen(false);
      setInviteQuery('');
      setInviteResults([]);
      setCopied(false);
    }
  }, [visible, conversation]);

  if (!conversation) return null;

  const animate = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  };

  const title = isTeam
    ? conversation.group?.name || tr('Team Chat', 'टीम चैट')
    : conversation.peer?.name || tr('Member', 'सदस्य');
  const avatar = isTeam
    ? conversation.group?.avatarUrl
    : conversation.peer?.avatarUrl;
  const settings: GroupChatSettings = conversation.group?.settings || {
    editInfoPermission: 'all',
    sendMessagePermission: 'all',
    addMemberPermission: 'all',
    requireAdminApproval: false,
  };

  const memberCount =
    conversation.group?.memberCount ||
    conversation.group?.members?.length ||
    0;

  const handlePickTeamAvatar = async (source: 'camera' | 'library') => {
    if (!canEditInfo) return;
    const res =
      source === 'camera'
        ? await captureMediaWithCamera({
            allowVideos: false,
            allowsEditing: true,
            aspect: [1, 1],
          }).then((r) => ({
            assets: r.asset ? [r.asset] : [],
            error: r.error,
            cancelled: r.cancelled,
          }))
        : await pickMediaFromLibrary({
            allowVideos: false,
            allowsMultiple: false,
            allowsEditing: true,
            aspect: [1, 1],
          });
    if (res.error) {
      showToast(res.error, 'err', 3500);
      return;
    }
    if (res.cancelled || !res.assets[0]) return;
    setUploadingAvatar(true);
    try {
      const uploaded = await communityApi.uploadMedia({
        uri: res.assets[0].uri,
        name: res.assets[0].name,
        mimeType: res.assets[0].mimeType,
        context: 'avatar',
      });
      setTeamAvatar(uploaded.url);
      const updated = await messagesApi.updateGroupInfo(conversation.id, {
        avatarUrl: uploaded.url,
      });
      onUpdated(updated);
      showToast(tr('Team photo updated.', 'टीम फ़ोटो अपडेट हुई।'), 'ok', 2800);
    } catch (err) {
      showToast(extractApiError(err, 'Could not update team photo.'), 'err', 3600);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveTeamInfo = async () => {
    if (!teamName.trim()) {
      showToast(tr('Team name is required.', 'टीम का नाम आवश्यक है।'), 'err', 3000);
      return;
    }
    const prev = conversation;
    onUpdated({
      ...conversation,
      group: conversation.group
        ? {
            ...conversation.group,
            name: teamName.trim(),
            description: teamDesc.trim(),
            avatarUrl: teamAvatar,
          }
        : conversation.group,
    });
    setSavingInfo(true);
    try {
      const updated = await messagesApi.updateGroupInfo(conversation.id, {
        name: teamName.trim(),
        description: teamDesc.trim(),
        avatarUrl: teamAvatar,
      });
      onUpdated(updated);
      setEditingInfo(false);
      showToast(tr('Team info saved.', 'टीम जानकारी सहेजी गई।'), 'ok', 2800);
    } catch (err) {
      onUpdated(prev);
      showToast(extractApiError(err, 'Failed to update team info.'), 'err', 3600);
    } finally {
      setSavingInfo(false);
    }
  };

  const handleUpdateTeamSetting = async (
    key: keyof GroupChatSettings,
    value: boolean | 'all' | 'admins'
  ) => {
    if (myRole !== 'ADMIN' || !conversation.group) return;
    const prev = conversation;
    const nextSettings: GroupChatSettings = {
      ...settings,
      [key]: value,
    } as GroupChatSettings;
    onUpdated({
      ...conversation,
      group: { ...conversation.group, settings: nextSettings },
    });
    try {
      const updated = await messagesApi.updateGroupInfo(conversation.id, {
        settings: nextSettings,
      });
      onUpdated(updated);
      showToast(tr('Team setting updated.', 'टीम सेटिंग अपडेट हुई।'), 'ok', 2400);
    } catch (err) {
      onUpdated(prev);
      showToast(extractApiError(err, 'Could not update setting.'), 'err', 3500);
    }
  };

  const handleSearchInvite = async () => {
    const q = inviteQuery.trim();
    if (!q) return;
    setInviteSearching(true);
    try {
      const list = await messagesApi.searchUsers(q);
      const existingIds = new Set(
        (conversation.group?.members || []).map((m) => m.id)
      );
      setInviteResults(list.filter((u) => !existingIds.has(u.id)));
    } catch (err) {
      showToast(extractApiError(err, 'Search failed.'), 'err', 3500);
    } finally {
      setInviteSearching(false);
    }
  };

  const handleInviteUser = async (target: DiscoverUserItem) => {
    setBusyId(target.id);
    try {
      await messagesApi.inviteGroupMembers(conversation.id, [target.id]);
      setInviteResults((prev) => prev.filter((u) => u.id !== target.id));
      showToast(
        tr(`Invited ${target.name} to team.`, `${target.name} को आमंत्रित किया।`),
        'ok',
        2800
      );
    } catch (err) {
      showToast(extractApiError(err, 'Could not invite member.'), 'err', 3500);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleRole = async (memberId: string, nextRole: 'ADMIN' | 'MEMBER') => {
    setBusyId(memberId);
    const prev = conversation;
    if (conversation.group?.members) {
      onUpdated({
        ...conversation,
        group: {
          ...conversation.group,
          members: conversation.group.members.map((m) =>
            m.id === memberId ? { ...m, role: nextRole } : m
          ),
        },
      });
    }
    try {
      await messagesApi.setGroupMemberRole(conversation.id, memberId, nextRole);
      showToast(
        nextRole === 'ADMIN'
          ? tr('Promoted to Team Admin.', 'टीम एडमिन बनाया गया।')
          : tr('Changed to Member.', 'सदस्य बनाया गया।'),
        'ok',
        2600
      );
    } catch (err) {
      onUpdated(prev);
      showToast(extractApiError(err, 'Could not change role.'), 'err', 3500);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveMember = async (memberId: string, name: string) => {
    setBusyId(memberId);
    const prev = conversation;
    if (conversation.group?.members) {
      onUpdated({
        ...conversation,
        group: {
          ...conversation.group,
          memberCount: Math.max(0, conversation.group.memberCount - 1),
          members: conversation.group.members.filter((m) => m.id !== memberId),
        },
      });
    }
    try {
      await messagesApi.removeGroupMember(conversation.id, memberId);
      showToast(tr(`Removed ${name}.`, `${name} को हटाया गया।`), 'ok', 2600);
    } catch (err) {
      onUpdated(prev);
      showToast(extractApiError(err, 'Could not remove member.'), 'err', 3500);
    } finally {
      setBusyId(null);
    }
  };

  const inviteUrl = `${(
    process.env.EXPO_PUBLIC_SOCKET_URL || 'https://maidanlive.com'
  ).replace(/\/+$/, '')}/groups/invite/${conversation.group?.inviteToken || ''}`;

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(inviteUrl);
    setCopied(true);
    showToast(tr('Invite link copied!', 'लिंक कॉपी हो गया!'), 'ok', 2500);
    setTimeout(() => setCopied(false), 2000);
  };

  // Reusable row component for settings
  const SettingsRow = ({
    icon,
    label,
    onPress,
    tint,
    right,
  }: {
    icon: React.ReactNode;
    label: string;
    onPress?: () => void;
    tint?: string;
    right?: React.ReactNode;
  }) => (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.rowBtn,
        pressed && onPress && { opacity: 0.6 },
      ]}
    >
      <View
        style={[
          styles.rowIconWrap,
          { backgroundColor: tint ? `${tint}18` : colors.surfaceMuted },
        ]}
      >
        {icon}
      </View>
      <Text
        style={[
          styles.rowBtnText,
          { color: tint || colors.text, flex: 1 },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {right}
    </Pressable>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Handle */}
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: colors.borderStrong || colors.border }]} />
          </View>

          {/* Sticky Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {isTeam ? tr('Team Info', 'टीम जानकारी') : tr('Contact Info', 'संपर्क जानकारी')}
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={10}
            >
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            {/* Identity Hero */}
            <View style={styles.hero}>
              <View style={styles.avatarWrap}>
                <TeamAvatar name={title} logoUrl={avatar} size={88} />
                {uploadingAvatar ? (
                  <View style={styles.avatarBusy}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                ) : null}
              </View>
              <Text style={[styles.heroName, { color: colors.text }]} numberOfLines={1}>
                {title}
              </Text>
              <Text style={[styles.heroSub, { color: colors.muted }]}>
                {isTeam
                  ? `${memberCount} ${tr('members', 'सदस्य')}`
                  : [
                      conversation.peer?.username ? `@${conversation.peer.username}` : '',
                      conversation.peer?.city || '',
                      conversation.peer?.favoriteSport || '',
                    ]
                      .filter(Boolean)
                      .join(' · ') || tr('MaidanLive Player', 'मैदानलाइव खिलाड़ी')}
              </Text>

              {isTeam && conversation.group?.description && !editingInfo ? (
                <Text style={[styles.heroDesc, { color: colors.textBody }]}>
                  {conversation.group.description}
                </Text>
              ) : null}

              {isTeam && canEditInfo ? (
                <View style={styles.heroActions}>
                  <Pressable
                    onPress={() => void handlePickTeamAvatar('library')}
                    style={[
                      styles.pillBtn,
                      { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
                    ]}
                  >
                    <ImagePlus size={14} color={colors.brand} />
                    <Text style={[styles.pillBtnText, { color: colors.brand }]}>
                      {tr('Team DP', 'टीम DP')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handlePickTeamAvatar('camera')}
                    style={[
                      styles.pillBtn,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    <Camera size={14} color={colors.text} />
                    <Text style={[styles.pillBtnText, { color: colors.text }]}>
                      {tr('Camera', 'कैमरा')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      animate();
                      setEditingInfo((v) => !v);
                    }}
                    style={[
                      styles.pillBtn,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.pillBtnText, { color: colors.text }]}>
                      {editingInfo ? tr('Cancel', 'रद्द करें') : tr('Edit Team', 'एडिट करें')}
                    </Text>
                  </Pressable>
                </View>
              ) : !isTeam && conversation.peer?.id ? (
                <Pressable
                  onPress={() => {
                    onClose();
                    onOpenUserProfile(conversation.peer!.id);
                  }}
                  style={[
                    styles.pillBtn,
                    {
                      backgroundColor: colors.brand,
                      borderColor: colors.brand,
                      marginTop: 10,
                      paddingHorizontal: 16,
                    },
                  ]}
                >
                  <ExternalLink size={14} color="#FFFFFF" />
                  <Text style={[styles.pillBtnText, { color: '#FFFFFF' }]}>
                    {tr('View Full Profile', 'पूरी प्रोफ़ाइल देखें')}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Edit Team Form */}
            {isTeam && editingInfo ? (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <TextInput
                  value={teamName}
                  onChangeText={setTeamName}
                  placeholder={tr('Team name', 'टीम का नाम')}
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
                <TextInput
                  value={teamDesc}
                  onChangeText={setTeamDesc}
                  placeholder={tr('Team description', 'टीम विवरण')}
                  placeholderTextColor={colors.muted}
                  multiline
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                      minHeight: 72,
                      textAlignVertical: 'top',
                    },
                  ]}
                />
                <Pressable
                  disabled={savingInfo}
                  onPress={() => void handleSaveTeamInfo()}
                  style={({ pressed }) => [
                    styles.saveBtn,
                    { backgroundColor: colors.brand, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  {savingInfo ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Check size={16} color="#FFFFFF" />
                      <Text style={styles.saveBtnText}>
                        {tr('Save Team Info', 'टीम जानकारी सहेजें')}
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            ) : null}

            {/* Chat Preferences */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                {tr('Chat Settings', 'चैट सेटिंग्स')}
              </Text>
              <View style={styles.divider} />
              <SettingsRow
                icon={<Pin size={16} color={colors.brand} />}
                label={
                  conversation.isPinned
                    ? tr('Unpin Chat', 'अनपिन करें')
                    : tr('Pin Chat', 'चैट पिन करें')
                }
                onPress={() => onTogglePref('isPinned')}
              />
              <SettingsRow
                icon={
                  conversation.isMuted ? (
                    <Volume2 size={16} color={ok} />
                  ) : (
                    <VolumeX size={16} color={colors.muted} />
                  )
                }
                label={
                  conversation.isMuted
                    ? tr('Unmute Notifications', 'अनम्यूट करें')
                    : tr('Mute Notifications', 'म्यूट करें')
                }
                onPress={() => onTogglePref('isMuted')}
              />
              <SettingsRow
                icon={<Archive size={16} color={colors.muted} />}
                label={
                  conversation.isArchived
                    ? tr('Unarchive Chat', 'अनआर्काइव करें')
                    : tr('Archive Chat', 'आर्काइव करें')
                }
                onPress={() => onTogglePref('isArchived')}
              />
            </View>

            {/* Team Admin Permissions */}
            {isTeam && myRole === 'ADMIN' ? (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.bg, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                  {tr('Team Permissions', 'टीम अनुमतियां')}
                </Text>
                <View style={styles.divider} />
                {[
                  {
                    key: 'editInfoPermission' as const,
                    label: tr(
                      'Only admins can edit team info',
                      'केवल एडमिन टीम जानकारी बदल सकते हैं'
                    ),
                  },
                  {
                    key: 'sendMessagePermission' as const,
                    label: tr(
                      'Only admins can send messages',
                      'केवल एडमिन मैसेज भेज सकते हैं'
                    ),
                  },
                  {
                    key: 'addMemberPermission' as const,
                    label: tr(
                      'Only admins can add members',
                      'केवल एडमिन सदस्य जोड़ सकते हैं'
                    ),
                  },
                ].map((item) => (
                  <View key={item.key} style={styles.switchRow}>
                    <Text
                      style={[styles.rowBtnText, { color: colors.text, flex: 1 }]}
                      numberOfLines={2}
                    >
                      {item.label}
                    </Text>
                    <Switch
                      value={settings[item.key] === 'admins'}
                      onValueChange={(v) =>
                        void handleUpdateTeamSetting(
                          item.key,
                          v ? 'admins' : 'all'
                        )
                      }
                      trackColor={{
                        false: isDark ? '#334155' : '#CBD5E1',
                        true: colors.brand,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                ))}
                <View style={styles.switchRow}>
                  <Text
                    style={[styles.rowBtnText, { color: colors.text, flex: 1 }]}
                    numberOfLines={2}
                  >
                    {tr('Approve new members', 'नए सदस्यों के लिए एडमिन मंज़ूरी')}
                  </Text>
                  <Switch
                    value={Boolean(settings.requireAdminApproval)}
                    onValueChange={(v) =>
                      void handleUpdateTeamSetting('requireAdminApproval', v)
                    }
                    trackColor={{
                      false: isDark ? '#334155' : '#CBD5E1',
                      true: colors.brand,
                    }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>
            ) : null}

            {/* Team Members */}
            {isTeam && conversation.group?.members ? (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.bg, borderColor: colors.border },
                ]}
              >
                <View style={styles.membersHeader}>
                  <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                    {tr('Team Members', 'टीम सदस्य')} ({conversation.group.members.length})
                  </Text>
                  {canAddMembers ? (
                    <Pressable
                      onPress={() => {
                        animate();
                        setInviteOpen((v) => !v);
                      }}
                      style={[
                        styles.addMemBtn,
                        { backgroundColor: colors.brandSoft },
                      ]}
                    >
                      <UserPlus size={14} color={colors.brand} />
                      <Text
                        style={{
                          color: colors.brand,
                          fontSize: 12,
                          fontWeight: '700',
                        }}
                      >
                        {tr('Add', 'जोड़ें')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.divider} />

                {inviteOpen ? (
                  <View style={{ gap: 8, marginBottom: 6 }}>
                    <View style={styles.inviteSearchRow}>
                      <TextInput
                        value={inviteQuery}
                        onChangeText={setInviteQuery}
                        placeholder={tr(
                          'Search players to add...',
                          'जोड़ने के लिए खिलाड़ी खोजें...'
                        )}
                        placeholderTextColor={colors.muted}
                        onSubmitEditing={() => void handleSearchInvite()}
                        returnKeyType="search"
                        style={[
                          styles.input,
                          {
                            flex: 1,
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                      />
                      <Pressable
                        onPress={() => void handleSearchInvite()}
                        style={({ pressed }) => [
                          styles.searchGoBtn,
                          { backgroundColor: colors.brand, opacity: pressed ? 0.8 : 1 },
                        ]}
                      >
                        {inviteSearching ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Search size={16} color="#FFFFFF" />
                        )}
                      </Pressable>
                    </View>
                    {inviteResults.length === 0 && inviteQuery.trim() && !inviteSearching ? (
                      <Text style={{ color: colors.muted, fontSize: 12, paddingVertical: 8 }}>
                        {tr('No players found.', 'कोई खिलाड़ी नहीं मिला।')}
                      </Text>
                    ) : null}
                    {inviteResults.map((u) => (
                      <View
                        key={u.id}
                        style={[
                          styles.memberRow,
                          { borderBottomColor: colors.border },
                        ]}
                      >
                        <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={36} />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[styles.memberName, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {u.name}
                          </Text>
                          {u.username ? (
                            <Text
                              style={[styles.memberMeta, { color: colors.muted }]}
                              numberOfLines={1}
                            >
                              @{u.username}
                            </Text>
                          ) : null}
                        </View>
                        <Pressable
                          disabled={busyId === u.id}
                          onPress={() => void handleInviteUser(u)}
                          style={[
                            styles.inviteBtn,
                            { backgroundColor: colors.brand },
                          ]}
                        >
                          {busyId === u.id ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <Text
                              style={{
                                color: '#FFFFFF',
                                fontSize: 12,
                                fontWeight: '800',
                              }}
                            >
                              {tr('Invite', 'बुलाएं')}
                            </Text>
                          )}
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}

                {conversation.group.members.map((m) => {
                  const isYou = m.id === currentUserId;
                  const isAdmin = m.role === 'ADMIN';
                  return (
                    <View
                      key={m.id}
                      style={[
                        styles.memberRow,
                        { borderBottomColor: colors.border },
                      ]}
                    >
                      <Pressable
                        onPress={() => {
                          onClose();
                          onOpenUserProfile(m.id);
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                          flex: 1,
                        }}
                      >
                        <TeamAvatar name={m.name} logoUrl={m.avatarUrl} size={40} />
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text
                              style={[styles.memberName, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {isYou ? tr('You', 'आप') : m.name}
                            </Text>
                            {isAdmin ? (
                              <View
                                style={[
                                  styles.roleBadge,
                                  { backgroundColor: colors.brandSoft },
                                ]}
                              >
                                <Shield size={10} color={colors.brand} />
                                <Text
                                  style={[
                                    styles.roleBadgeText,
                                    { color: colors.brand },
                                  ]}
                                >
                                  {tr('Admin', 'एडमिन')}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          <Text
                            style={[styles.memberMeta, { color: colors.muted }]}
                            numberOfLines={1}
                          >
                            {m.username ? `@${m.username}` : tr('Member', 'सदस्य')}
                          </Text>
                        </View>
                      </Pressable>

                      {myRole === 'ADMIN' && !isYou && !m.isCreator ? (
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          <Pressable
                            disabled={busyId === m.id}
                            onPress={() =>
                              void handleToggleRole(
                                m.id,
                                isAdmin ? 'MEMBER' : 'ADMIN'
                              )
                            }
                            style={[
                              styles.miniIconBtn,
                              {
                                backgroundColor: isAdmin
                                  ? colors.brandSoft
                                  : colors.surfaceMuted,
                              },
                            ]}
                          >
                            <Shield
                              size={15}
                              color={isAdmin ? colors.brand : colors.muted}
                            />
                          </Pressable>
                          <Pressable
                            disabled={busyId === m.id}
                            onPress={() => void handleRemoveMember(m.id, m.name)}
                            style={[
                              styles.miniIconBtn,
                              { backgroundColor: dangerSoft },
                            ]}
                          >
                            <UserMinus size={15} color={danger} />
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Invite Link */}
            {isTeam && conversation.group?.inviteToken ? (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.bg, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <View
                    style={[
                      styles.rowIconWrap,
                      { backgroundColor: `${colors.brand}18` },
                    ]}
                  >
                    <Link2 size={15} color={colors.brand} />
                  </View>
                  <Text
                    style={{ color: colors.text, fontSize: 13.5, fontWeight: '800' }}
                  >
                    {tr('Invite Link', 'इनवाइट लिंक')}
                  </Text>
                </View>
                <View
                  style={[
                    styles.linkBox,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={{ color: colors.muted, fontSize: 11.5, flex: 1 }}
                    numberOfLines={1}
                  >
                    {inviteUrl}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={() => void handleCopyLink()}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      {
                        backgroundColor: colors.brand,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    {copied ? (
                      <Check size={15} color="#FFFFFF" />
                    ) : (
                      <Copy size={15} color="#FFFFFF" />
                    )}
                    <Text style={styles.actionBtnText}>
                      {copied
                        ? tr('Copied!', 'कॉपी हुआ!')
                        : tr('Copy Link', 'लिंक कॉपी करें')}
                    </Text>
                  </Pressable>
                  {myRole === 'ADMIN' ? (
                    <Pressable
                      disabled={resettingInvite}
                      onPress={async () => {
                        setResettingInvite(true);
                        try {
                          const nextToken = await messagesApi.resetGroupInviteLink(
                            conversation.id
                          );
                          if (nextToken && conversation.group) {
                            onUpdated({
                              ...conversation,
                              group: { ...conversation.group, inviteToken: nextToken },
                            });
                          }
                          showToast(
                            tr('Invite link reset!', 'नया लिंक बन गया!'),
                            'ok',
                            2500
                          );
                        } catch (err) {
                          showToast(
                            extractApiError(err, 'Could not reset invite link.'),
                            'err',
                            3200
                          );
                        } finally {
                          setResettingInvite(false);
                        }
                      }}
                      style={({ pressed }) => [
                        styles.actionBtnOutline,
                        {
                          borderColor: colors.borderStrong || colors.border,
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                    >
                      {resettingInvite ? (
                        <ActivityIndicator size="small" color={colors.text} />
                      ) : (
                        <RefreshCw size={15} color={colors.text} />
                      )}
                      <Text
                        style={{
                          color: colors.text,
                          fontSize: 12.5,
                          fontWeight: '700',
                        }}
                      >
                        {tr('Reset', 'रीसेट')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* Danger Actions */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                {tr('Danger Zone', 'खतरा क्षेत्र')}
              </Text>
              <View style={styles.divider} />
              <SettingsRow
                icon={<Eraser size={16} color={warn} />}
                label={tr('Clear Chat History', 'चैट साफ़ करें')}
                tint={warn}
                onPress={onClearChat}
              />
              {isTeam ? (
                <SettingsRow
                  icon={<LogOut size={16} color={danger} />}
                  label={tr('Leave Team', 'टीम छोड़ें')}
                  tint={danger}
                  onPress={onLeaveTeam}
                />
              ) : null}
              <SettingsRow
                icon={<Trash2 size={16} color={danger} />}
                label={tr('Delete Chat', 'चैट हटाएं')}
                tint={danger}
                onPress={onDeleteChat}
              />
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 4,
  },
  avatarBusy: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 44,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 6,
    textAlign: 'center',
  },
  heroSub: {
    fontSize: 13,
    textAlign: 'center',
  },
  heroDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 8,
    marginTop: 4,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(100,116,139,0.2)',
    marginVertical: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  saveBtn: {
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 10,
  },
  rowIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addMemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  inviteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteSearchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchGoBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
  },
  memberMeta: {
    fontSize: 12,
    marginTop: 1,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  miniIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkBox: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  actionBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
});
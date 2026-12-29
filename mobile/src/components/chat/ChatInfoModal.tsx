import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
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

  useEffect(() => {
    if (visible && conversation?.group) {
      setTeamName(conversation.group.name || '');
      setTeamDesc(conversation.group.description || '');
      setTeamAvatar(conversation.group.avatarUrl || '');
      setEditingInfo(false);
      setInviteOpen(false);
      setInviteQuery('');
      setInviteResults([]);
    }
  }, [visible, conversation]);

  if (!conversation) return null;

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
    // Optimistic update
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
    const nextSettings: GroupChatSettings = { ...settings, [key]: value } as GroupChatSettings;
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
          {/* Handle + Header */}
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
          </View>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {isTeam ? tr('Team Info', 'टीम जानकारी') : tr('Contact Info', 'संपर्क जानकारी')}
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {/* Identity Hero */}
            <View style={styles.hero}>
              <View style={styles.avatarWrap}>
                <TeamAvatar name={title} logoUrl={avatar} size={84} />
                {uploadingAvatar ? (
                  <View style={styles.avatarBusy}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                ) : null}
              </View>
              <Text style={[styles.heroName, { color: colors.text }]}>{title}</Text>
              <Text style={[styles.heroSub, { color: colors.muted }]}>
                {isTeam
                  ? `${conversation.group?.memberCount || conversation.group?.members?.length || 0} ${tr('members', 'सदस्य')}`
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
                    style={[styles.pillBtn, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}
                  >
                    <ImagePlus size={14} color={colors.brand} />
                    <Text style={[styles.pillBtnText, { color: colors.brand }]}>
                      {tr('Team DP', 'टीम DP')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handlePickTeamAvatar('camera')}
                    style={[styles.pillBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
                  >
                    <Camera size={14} color={colors.text} />
                    <Text style={[styles.pillBtnText, { color: colors.text }]}>
                      {tr('Camera', 'कैमरा')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setEditingInfo((v) => !v)}
                    style={[styles.pillBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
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
                  style={[styles.pillBtn, { backgroundColor: colors.brand, borderColor: colors.brand, marginTop: 8 }]}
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
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                />
                <TextInput
                  value={teamDesc}
                  onChangeText={setTeamDesc}
                  placeholder={tr('Team description', 'टीम विवरण')}
                  placeholderTextColor={colors.muted}
                  multiline
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text, minHeight: 62 }]}
                />
                <Pressable
                  disabled={savingInfo}
                  onPress={() => void handleSaveTeamInfo()}
                  style={[styles.saveBtn, { backgroundColor: colors.brand }]}
                >
                  {savingInfo ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Check size={15} color="#FFFFFF" />
                      <Text style={styles.saveBtnText}>{tr('Save Team Info', 'टीम जानकारी सहेजें')}</Text>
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
              <Pressable onPress={() => onTogglePref('isPinned')} style={styles.rowBtn}>
                <Pin size={17} color={colors.brand} />
                <Text style={[styles.rowBtnText, { color: colors.text }]}>
                  {conversation.isPinned
                    ? tr('Unpin Chat', 'अनपिन करें')
                    : tr('Pin Chat', 'चैट पिन करें')}
                </Text>
              </Pressable>
              <Pressable onPress={() => onTogglePref('isMuted')} style={styles.rowBtn}>
                {conversation.isMuted ? (
                  <Volume2 size={17} color={colors.emerald} />
                ) : (
                  <VolumeX size={17} color={colors.muted} />
                )}
                <Text style={[styles.rowBtnText, { color: colors.text }]}>
                  {conversation.isMuted
                    ? tr('Unmute Notifications', 'अनम्यूट करें')
                    : tr('Mute Notifications', 'म्यूट करें')}
                </Text>
              </Pressable>
              <Pressable onPress={() => onTogglePref('isArchived')} style={styles.rowBtn}>
                <Archive size={17} color={colors.muted} />
                <Text style={[styles.rowBtnText, { color: colors.text }]}>
                  {conversation.isArchived
                    ? tr('Unarchive Chat', 'अनआर्काइव करें')
                    : tr('Archive Chat', 'आर्काइव करें')}
                </Text>
              </Pressable>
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
                <View style={styles.switchRow}>
                  <Text style={[styles.rowBtnText, { color: colors.text, flex: 1 }]}>
                    {tr('Only admins can edit team info', 'केवल एडमिन टीम जानकारी बदल सकते हैं')}
                  </Text>
                  <Switch
                    value={settings.editInfoPermission === 'admins'}
                    onValueChange={(v) =>
                      void handleUpdateTeamSetting('editInfoPermission', v ? 'admins' : 'all')
                    }
                    trackColor={{ false: isDark ? '#334155' : '#CBD5E1', true: colors.brand }}
                    thumbColor="#FFFFFF"
                  />
                </View>
                <View style={styles.switchRow}>
                  <Text style={[styles.rowBtnText, { color: colors.text, flex: 1 }]}>
                    {tr('Only admins can send messages', 'केवल एडमिन मैसेज भेज सकते हैं')}
                  </Text>
                  <Switch
                    value={settings.sendMessagePermission === 'admins'}
                    onValueChange={(v) =>
                      void handleUpdateTeamSetting('sendMessagePermission', v ? 'admins' : 'all')
                    }
                    trackColor={{ false: isDark ? '#334155' : '#CBD5E1', true: colors.brand }}
                    thumbColor="#FFFFFF"
                  />
                </View>
                <View style={styles.switchRow}>
                  <Text style={[styles.rowBtnText, { color: colors.text, flex: 1 }]}>
                    {tr('Only admins can add members', 'केवल एडमिन सदस्य जोड़ सकते हैं')}
                  </Text>
                  <Switch
                    value={settings.addMemberPermission === 'admins'}
                    onValueChange={(v) =>
                      void handleUpdateTeamSetting('addMemberPermission', v ? 'admins' : 'all')
                    }
                    trackColor={{ false: isDark ? '#334155' : '#CBD5E1', true: colors.brand }}
                    thumbColor="#FFFFFF"
                  />
                </View>
                <View style={styles.switchRow}>
                  <Text style={[styles.rowBtnText, { color: colors.text, flex: 1 }]}>
                    {tr('Approve new members', 'नए सदस्यों के लिए एडमिन मंज़ूरी')}
                  </Text>
                  <Switch
                    value={Boolean(settings.requireAdminApproval)}
                    onValueChange={(v) =>
                      void handleUpdateTeamSetting('requireAdminApproval', v)
                    }
                    trackColor={{ false: isDark ? '#334155' : '#CBD5E1', true: colors.brand }}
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
                      onPress={() => setInviteOpen((v) => !v)}
                      style={[styles.addMemBtn, { backgroundColor: colors.brandSoft }]}
                    >
                      <UserPlus size={14} color={colors.brand} />
                      <Text style={{ color: colors.brand, fontSize: 12, fontWeight: '700' }}>
                        {tr('Add', 'जोड़ें')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {inviteOpen ? (
                  <View style={{ gap: 8, marginBottom: 6 }}>
                    <View style={styles.inviteSearchRow}>
                      <TextInput
                        value={inviteQuery}
                        onChangeText={setInviteQuery}
                        placeholder={tr('Search players to add...', 'जोड़ने के लिए खिलाड़ी खोजें...')}
                        placeholderTextColor={colors.muted}
                        onSubmitEditing={() => void handleSearchInvite()}
                        style={[styles.input, { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                      />
                      <Pressable
                        onPress={() => void handleSearchInvite()}
                        style={[styles.searchGoBtn, { backgroundColor: colors.brand }]}
                      >
                        {inviteSearching ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Search size={15} color="#FFFFFF" />
                        )}
                      </Pressable>
                    </View>
                    {inviteResults.map((u) => (
                      <View
                        key={u.id}
                        style={[styles.memberRow, { borderBottomColor: colors.border }]}
                      >
                        <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={34} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.memberName, { color: colors.text }]}>{u.name}</Text>
                          {u.username ? (
                            <Text style={[styles.memberMeta, { color: colors.muted }]}>@{u.username}</Text>
                          ) : null}
                        </View>
                        <Pressable
                          disabled={busyId === u.id}
                          onPress={() => void handleInviteUser(u)}
                          style={[styles.addMemBtn, { backgroundColor: colors.brand }]}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' }}>
                            {tr('Invite', 'बुलाएं')}
                          </Text>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}

                {conversation.group.members.map((m) => (
                  <View
                    key={m.id}
                    style={[styles.memberRow, { borderBottomColor: colors.border }]}
                  >
                    <Pressable
                      onPress={() => {
                        onClose();
                        onOpenUserProfile(m.id);
                      }}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}
                    >
                      <TeamAvatar name={m.name} logoUrl={m.avatarUrl} size={38} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.memberName, { color: colors.text }]} numberOfLines={1}>
                          {m.id === currentUserId ? tr('You', 'आप') : m.name}
                        </Text>
                        <Text style={[styles.memberMeta, { color: colors.muted }]} numberOfLines={1}>
                          {m.role === 'ADMIN'
                            ? tr('Team Admin', 'टीम एडमिन')
                            : m.username
                              ? `@${m.username}`
                              : tr('Member', 'सदस्य')}
                        </Text>
                      </View>
                    </Pressable>

                    {myRole === 'ADMIN' && m.id !== currentUserId && !m.isCreator ? (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Pressable
                          disabled={busyId === m.id}
                          onPress={() =>
                            void handleToggleRole(
                              m.id,
                              m.role === 'ADMIN' ? 'MEMBER' : 'ADMIN'
                            )
                          }
                          style={[styles.miniIconBtn, { backgroundColor: colors.surfaceMuted }]}
                        >
                          <Shield
                            size={14}
                            color={m.role === 'ADMIN' ? colors.brand : colors.muted}
                          />
                        </Pressable>
                        <Pressable
                          disabled={busyId === m.id}
                          onPress={() => void handleRemoveMember(m.id, m.name)}
                          style={[styles.miniIconBtn, { backgroundColor: '#FEF2F2' }]}
                        >
                          <UserMinus size={14} color="#DC2626" />
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}

            {/* Group Invite Link Copy & Admin Reset */}
            {isTeam && conversation.group?.inviteToken ? (
              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.bg, borderColor: colors.border, padding: 12, gap: 10 },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Link2 size={16} color={colors.brand} />
                  <Text style={{ color: colors.text, fontSize: 13.5, fontWeight: '800' }}>
                    {tr('Invite Link', 'इनवाइट लिंक')}
                  </Text>
                </View>
                <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>
                  {`${(process.env.EXPO_PUBLIC_SOCKET_URL || 'https://maidanlive.com').replace(/\/+$/, '')}/groups/invite/${conversation.group.inviteToken}`}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={async () => {
                      const base = (process.env.EXPO_PUBLIC_SOCKET_URL || 'https://maidanlive.com').replace(/\/+$/, '');
                      const url = `${base}/groups/invite/${conversation.group?.inviteToken || ''}`;
                      await Clipboard.setStringAsync(url);
                      showToast(tr('Invite link copied!', 'लिंक कॉपी हो गया!'), 'ok', 2500);
                    }}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      paddingVertical: 9,
                      borderRadius: 10,
                      backgroundColor: colors.brand,
                    }}
                  >
                    <Copy size={14} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
                      {tr('Copy Link', 'लिंक कॉपी करें')}
                    </Text>
                  </Pressable>
                  {myRole === 'ADMIN' ? (
                    <Pressable
                      disabled={resettingInvite}
                      onPress={async () => {
                        setResettingInvite(true);
                        try {
                          const nextToken = await messagesApi.resetGroupInviteLink(conversation.id);
                          if (nextToken && conversation.group) {
                            onUpdated({
                              ...conversation,
                              group: { ...conversation.group, inviteToken: nextToken },
                            });
                          }
                          showToast(tr('Invite link reset!', 'नया लिंक बन गया!'), 'ok', 2500);
                        } catch (err) {
                          showToast(extractApiError(err, 'Could not reset invite link.'), 'err', 3200);
                        } finally {
                          setResettingInvite(false);
                        }
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: colors.borderStrong,
                      }}
                    >
                      <RefreshCw size={14} color={colors.text} />
                      <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>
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
              <Pressable onPress={onClearChat} style={styles.rowBtn}>
                <Eraser size={17} color="#D97706" />
                <Text style={[styles.rowBtnText, { color: '#D97706' }]}>
                  {tr('Clear Chat History', 'चैट साफ़ करें')}
                </Text>
              </Pressable>
              {isTeam ? (
                <Pressable onPress={onLeaveTeam} style={styles.rowBtn}>
                  <LogOut size={17} color="#DC2626" />
                  <Text style={[styles.rowBtnText, { color: '#DC2626' }]}>
                    {tr('Leave Team', 'टीम छोड़ें')}
                  </Text>
                </Pressable>
              ) : null}
              <Pressable onPress={onDeleteChat} style={styles.rowBtn}>
                <Trash2 size={17} color="#DC2626" />
                <Text style={[styles.rowBtnText, { color: '#DC2626' }]}>
                  {tr('Delete Chat', 'चैट हटाएं')}
                </Text>
              </Pressable>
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
    backgroundColor: 'rgba(2,6,23,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 2,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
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
    paddingBottom: 32,
    gap: 14,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarBusy: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 42,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },
  heroSub: {
    fontSize: 12.5,
  },
  heroDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  saveBtn: {
    height: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 9,
  },
  rowBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 4,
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  inviteSearchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchGoBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  memberName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  memberMeta: {
    fontSize: 11.5,
  },
  miniIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Archive,
  Check,
  ChevronRight,
  EyeOff,
  Globe,
  Lock,
  Search,
  Star,
  Trash2,
  Users,
  VolumeX,
  X,
} from 'lucide-react-native';
import {
  communityApi,
  type HuddleArchiveItem,
  type StoryAudienceSetting,
  type StoryMentionPrivacySetting,
  type StoryReplyPrivacySetting,
  type StorySettings,
  type StoryUserSummary,
} from '../src/services/communityApi';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useToast } from '../src/context/ToastContext';
import { useStorySettings } from '../src/context/StorySettingsContext';
import { TeamAvatar } from '../src/components/home/TeamAvatar';
import { extractApiError, resolveApiMediaUrl } from '../src/api/client';
import { triggerLightHaptic } from '../src/utils/haptics';

type ListModalType = 'closeFriends' | 'hideStoryFrom' | 'customAllowed' | 'mutedAuthors' | null;

export default function StorySettingsScreen() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const { settings, users, refresh, updateSettings, saving } = useStorySettings();

  const [listModal, setListModal] = useState<ListModalType>(null);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<StoryUserSummary[]>([]);
  const [searching, setSearching] = useState(false);

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deletingArchiveId, setDeletingArchiveId] = useState<string | null>(null);
  const [archiveItems, setArchiveItems] = useState<HuddleArchiveItem[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);

  useEffect(() => {
    if (user?.id) {
      void refresh();
    }
  }, [user?.id, refresh]);

  useEffect(() => {
    if (!listModal || listModal === 'mutedAuthors') return;
    const q = searchText.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setSearching(true);
      void communityApi
        .searchHuddleMentions(q, 'users')
        .then((rows) => {
          if (cancelled) return;
          setSearchResults(
            rows
              .filter((r) => r.entityType === 'user' && r.entityId && r.entityId !== user?.id)
              .map((r) => ({
                id: r.entityId,
                name: r.name,
                username: r.username || '',
                avatarUrl: r.avatarUrl || '',
              }))
          );
        })
        .catch(() => {
          if (!cancelled) setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [listModal, searchText, user?.id]);

  const applyPatch = useCallback(
    async (patch: Partial<StorySettings>) => {
      triggerLightHaptic();
      try {
        await updateSettings(patch);
      } catch (err) {
        showToast(extractApiError(err, tr('Could not save setting.', 'सेटिंग सेव नहीं हो सकी।')), 'err');
      }
    },
    [updateSettings, showToast, tr]
  );

  const toggleUserInList = async (
    targetList: 'closeFriends' | 'hideStoryFrom' | 'customAllowed',
    targetUserId: string
  ) => {
    const fieldMap: Record<
      'closeFriends' | 'hideStoryFrom' | 'customAllowed',
      'closeFriendsIds' | 'hideStoryFromUserIds' | 'customAllowedUserIds'
    > = {
      closeFriends: 'closeFriendsIds',
      hideStoryFrom: 'hideStoryFromUserIds',
      customAllowed: 'customAllowedUserIds',
    };
    const field = fieldMap[targetList];
    const current = settings[field] || [];
    const exists = current.includes(targetUserId);
    const next = exists ? current.filter((id) => id !== targetUserId) : [...current, targetUserId];
    try {
      await updateSettings({ [field]: next });
      await refresh();
    } catch (err) {
      showToast(extractApiError(err, tr('Could not update list.', 'सूची अपडेट नहीं हो सकी।')), 'err');
    }
  };

  const handleUnmuteAuthor = async (authorId: string) => {
    try {
      await communityApi.toggleMuteStoryAuthor(authorId, false);
      await refresh();
      showToast(tr('Creator unmuted', 'क्रिएटर अनम्यूट किया गया'), 'ok');
    } catch (err) {
      showToast(extractApiError(err, tr('Could not unmute creator.', 'अनम्यूट नहीं हो सका।')), 'err');
    }
  };

  const openArchive = async () => {
    setArchiveOpen(true);
    setArchiveLoading(true);
    try {
      const items = await communityApi.listHuddleArchive();
      setArchiveItems(items);
    } catch (err) {
      showToast(extractApiError(err, tr('Could not load archive.', 'आर्काइव लोड नहीं हो सका।')), 'err');
    } finally {
      setArchiveLoading(false);
    }
  };

  const renderToggleRow = (
    label: string,
    sub: string,
    value: boolean,
    onChange: (next: boolean) => void
  ) => (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={styles.rowCopy}>
        <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.rowSub, { color: colors.muted }]}>{sub}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.borderStrong, true: colors.brand }}
        thumbColor={colors.white}
      />
    </View>
  );

  const audienceOptions: Array<{
    key: StoryAudienceSetting;
    label: string;
    Icon: typeof Globe;
  }> = [
    { key: 'public', label: tr('Public', 'पब्लिक'), Icon: Globe },
    { key: 'followers', label: tr('Followers', 'फ़ॉलोअर्स'), Icon: Users },
    { key: 'close_friends', label: tr('Close Friends', 'क़रीबी दोस्त'), Icon: Star },
    { key: 'custom', label: tr('Custom', 'कस्टम'), Icon: Lock },
    { key: 'team_only', label: tr('Team', 'टीम'), Icon: Users },
  ];

  const replyOptions: Array<{ key: StoryReplyPrivacySetting; label: string }> = [
    { key: 'everyone', label: tr('Everyone', 'सभी') },
    { key: 'followers', label: tr('Followers', 'फ़ॉलोअर्स') },
    { key: 'off', label: tr('Off', 'बंद') },
  ];

  const mentionOptions: Array<{ key: StoryMentionPrivacySetting; label: string }> = [
    { key: 'everyone', label: tr('Everyone', 'सभी') },
    { key: 'following', label: tr('Following', 'फ़ॉलोइंग') },
    { key: 'nobody', label: tr('Nobody', 'कोई नहीं') },
  ];

  const activeListField =
    listModal === 'closeFriends'
      ? 'closeFriendsIds'
      : listModal === 'hideStoryFrom'
        ? 'hideStoryFromUserIds'
        : 'customAllowedUserIds';

  const activeListIds =
    listModal && listModal !== 'mutedAuthors' ? settings[activeListField] || [] : [];

  const activeListUsers: StoryUserSummary[] =
    listModal === 'closeFriends'
      ? users.closeFriends
      : listModal === 'hideStoryFrom'
        ? users.hideStoryFrom
        : listModal === 'customAllowed'
          ? users.customAllowed
          : users.mutedAuthors;

  const listModalTitle =
    listModal === 'closeFriends'
      ? tr('Close Friends', 'क़रीबी दोस्त')
      : listModal === 'hideStoryFrom'
        ? tr('Hide Story From', 'स्टोरी किससे छिपाएं')
        : listModal === 'customAllowed'
          ? tr('Custom Allowed List', 'कस्टम अनुमत सूची')
          : tr('Muted Creators', 'म्यूट किए गए क्रिएटर');

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {saving ? (
          <View style={styles.savingBanner}>
            <ActivityIndicator size="small" color={colors.brand} />
            <Text style={[styles.rowSub, { color: colors.brand }]}>
              {tr('Saving…', 'सेव हो रहा है…')}
            </Text>
          </View>
        ) : null}

        {/* Audience & Lists */}
        <Text style={[styles.sectionTitle, { color: colors.muted }]}>
          {tr('PRIVACY & AUDIENCE', 'प्राइवेसी और दर्शक')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.chipBlock, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>
              {tr('Default Story Audience', 'डिफ़ॉल्ट स्टोरी दर्शक')}
            </Text>
            <View style={styles.chipWrap}>
              {audienceOptions.map(({ key, label, Icon }) => {
                const active = settings.defaultAudience === key;
                const activeColor = key === 'close_friends' ? colors.emerald : colors.brand;
                return (
                  <Pressable
                    key={key}
                    onPress={() => void applyPatch({ defaultAudience: key })}
                    style={[
                      styles.chip,
                      {
                        borderColor: active ? activeColor : colors.border,
                        backgroundColor: active
                          ? key === 'close_friends'
                            ? 'rgba(34,197,94,0.14)'
                            : isDark
                              ? 'rgba(249,115,22,0.16)'
                              : 'rgba(249,115,22,0.1)'
                          : 'transparent',
                      },
                    ]}
                  >
                    <Icon size={13} color={active ? activeColor : colors.muted} />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? activeColor : colors.text },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable
            onPress={() => {
              setSearchText('');
              setListModal('closeFriends');
            }}
            style={[styles.linkRow, { borderBottomColor: colors.border }]}
          >
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(34,197,94,0.14)' }]}>
              <Star size={16} color={colors.emerald} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>
                {tr('Close Friends', 'क़रीबी दोस्त')}
              </Text>
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {settings.closeFriendsIds.length}{' '}
                {tr('people selected', 'लोग चुने गए')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>

          <Pressable
            onPress={() => {
              setSearchText('');
              setListModal('hideStoryFrom');
            }}
            style={[styles.linkRow, { borderBottomColor: colors.border }]}
          >
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(239,68,68,0.12)' }]}>
              <EyeOff size={16} color={colors.dangerText} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>
                {tr('Hide Story From', 'स्टोरी किससे छिपाएं')}
              </Text>
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {settings.hideStoryFromUserIds.length}{' '}
                {tr('people hidden', 'लोग छिपाए गए')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>

          <Pressable
            onPress={() => {
              setSearchText('');
              setListModal('customAllowed');
            }}
            style={[styles.linkRow, { borderBottomColor: colors.border }]}
          >
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(59,130,246,0.12)' }]}>
              <Lock size={16} color={colors.brand} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>
                {tr('Custom Allowed List', 'कस्टम अनुमत सूची')}
              </Text>
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {settings.customAllowedUserIds.length}{' '}
                {tr('people allowed', 'लोग अनुमत')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>

          <Pressable
            onPress={() => setListModal('mutedAuthors')}
            style={[styles.linkRow, { borderBottomWidth: 0 }]}
          >
            <View style={[styles.iconBadge, { backgroundColor: colors.surfaceMuted }]}>
              <VolumeX size={16} color={colors.muted} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>
                {tr('Muted Creators', 'म्यूट किए गए क्रिएटर')}
              </Text>
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {settings.mutedStoryAuthorIds.length}{' '}
                {tr('creators muted', 'क्रिएटर म्यूट')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>
        </View>

        {/* Replies & Mentions */}
        <Text style={[styles.sectionTitle, { color: colors.muted }]}>
          {tr('INTERACTIONS & MENTIONS', 'इंटरैक्शन और मेंशन')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.chipBlock, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>
              {tr('Who can reply to your stories', 'आपकी स्टोरी पर कौन जवाब दे सकता है')}
            </Text>
            <View style={styles.chipWrap}>
              {replyOptions.map(({ key, label }) => {
                const active = settings.whoCanReply === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => void applyPatch({ whoCanReply: key })}
                    style={[
                      styles.chip,
                      {
                        borderColor: active ? colors.brand : colors.border,
                        backgroundColor: active ? 'rgba(249,115,22,0.12)' : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.brand : colors.text }]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.chipBlock, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>
              {tr('Who can @mention you in stories', 'स्टोरी में आपको कौन @मेंशन कर सकता है')}
            </Text>
            <View style={styles.chipWrap}>
              {mentionOptions.map(({ key, label }) => {
                const active = settings.whoCanMention === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => void applyPatch({ whoCanMention: key })}
                    style={[
                      styles.chip,
                      {
                        borderColor: active ? colors.brand : colors.border,
                        backgroundColor: active ? 'rgba(249,115,22,0.12)' : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.brand : colors.text }]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {renderToggleRow(
            tr('Allow Resharing', 'रीशेयर की अनुमति दें'),
            tr('Let viewers share your public stories', 'दर्शकों को आपकी स्टोरी शेयर करने दें'),
            settings.allowResharing,
            (val) => void applyPatch({ allowResharing: val })
          )}
          {renderToggleRow(
            tr('Emoji Reactions', 'इमोजी रिएक्शन'),
            tr('Show quick reaction emojis on stories', 'स्टोरी पर तेज़ इमोजी रिएक्शन दिखाएं'),
            settings.enableEmojiReactions,
            (val) => void applyPatch({ enableEmojiReactions: val })
          )}
          {renderToggleRow(
            tr('Direct Story Replies', 'स्टोरी पर सीधे जवाब'),
            tr('Allow viewers to send message replies', 'दर्शकों को संदेश जवाब भेजने दें'),
            settings.enableReplies,
            (val) => void applyPatch({ enableReplies: val })
          )}
          {renderToggleRow(
            tr('Save to Story Archive', 'आर्काइव में सेव करें'),
            tr('Keep expired stories privately in archive', 'पुरानी स्टोरी निजी रूप से आर्काइव में रखें'),
            settings.archiveEnabled,
            (val) => void applyPatch({ archiveEnabled: val })
          )}
        </View>

        {/* Playback & Display */}
        <Text style={[styles.sectionTitle, { color: colors.muted }]}>
          {tr('PLAYBACK & VIEWER', 'प्लेबैक और व्यूअर')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {renderToggleRow(
            tr('Auto-Advance Slides', 'स्लाइड ऑटो-प्ले'),
            tr('Automatically move to the next slide', 'अगली स्लाइड अपने आप चलाएं'),
            settings.autoPlayNextSlide,
            (val) => void applyPatch({ autoPlayNextSlide: val })
          )}
          {renderToggleRow(
            tr('Start Stories Muted', 'स्टोरी म्यूट शुरू करें'),
            tr('Videos start silently until unmuted', 'अनम्यूट करने तक वीडियो शांत रहेंगे'),
            settings.defaultMuted,
            (val) => void applyPatch({ defaultMuted: val })
          )}
          {renderToggleRow(
            tr('Show Progress Bars', 'प्रोग्रेस बार दिखाएं'),
            tr('Display top timeline segments', 'ऊपर टाइमलाइन सेगमेंट दिखाएं'),
            settings.showProgressBars,
            (val) => void applyPatch({ showProgressBars: val })
          )}
          {renderToggleRow(
            tr('Show Profile Header', 'प्रोफ़ाइल हेडर दिखाएं'),
            tr('Display creator name and time on top', 'ऊपर क्रिएटर का नाम और समय दिखाएं'),
            settings.showProfileHeader,
            (val) => void applyPatch({ showProfileHeader: val })
          )}
          {renderToggleRow(
            tr('Enable Share Button', 'शेयर बटन चालू रखें'),
            tr('Show share option inside viewer', 'व्यूअर के अंदर शेयर विकल्प दिखाएं'),
            settings.enableSharing,
            (val) => void applyPatch({ enableSharing: val })
          )}
        </View>

        {/* Archive */}
        {user ? (
          <Pressable
            onPress={() => void openArchive()}
            style={[
              styles.archiveBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(249,115,22,0.12)' }]}>
              <Archive size={16} color={colors.brand} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>
                {tr('View Story Archive', 'स्टोरी आर्काइव देखें')}
              </Text>
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {tr('Browse your past and active stories', 'अपनी पुरानी और चालू स्टोरी देखें')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </ScrollView>

      {/* People List Picker Modal */}
      <Modal
        visible={Boolean(listModal)}
        animationType="slide"
        onRequestClose={() => setListModal(null)}
      >
        <SafeAreaView style={[styles.modalRoot, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{listModalTitle}</Text>
            <Pressable onPress={() => setListModal(null)} hitSlop={10}>
              <X size={22} color={colors.text} />
            </Pressable>
          </View>

          {listModal !== 'mutedAuthors' ? (
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Search size={16} color={colors.muted} />
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder={tr('Search users by name or @username…', 'नाम या @यूज़रनेम से खोजें…')}
                placeholderTextColor={colors.muted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {searching ? <ActivityIndicator size="small" color={colors.brand} /> : null}
            </View>
          ) : null}

          <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
            {listModal !== 'mutedAuthors' && searchText.trim().length >= 2 ? (
              <>
                <Text style={[styles.sectionTitle, { color: colors.muted, marginTop: 0 }]}>
                  {tr('SEARCH RESULTS', 'खोज परिणाम')}
                </Text>
                {searchResults.length === 0 && !searching ? (
                  <Text style={[styles.rowSub, { color: colors.muted }]}>
                    {tr('No users found.', 'कोई यूज़र नहीं मिला।')}
                  </Text>
                ) : (
                  searchResults.map((u) => {
                    const selected = activeListIds.includes(u.id);
                    return (
                      <Pressable
                        key={`sr-${u.id}`}
                        onPress={() =>
                          listModal && void toggleUserInList(listModal, u.id)
                        }
                        style={[
                          styles.userRow,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                        ]}
                      >
                        <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={40} />
                        <View style={styles.rowCopy}>
                          <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
                            {u.name}
                          </Text>
                          {u.username ? (
                            <Text style={[styles.rowSub, { color: colors.muted }]}>@{u.username}</Text>
                          ) : null}
                        </View>
                        <View
                          style={[
                            styles.checkCircle,
                            {
                              borderColor: selected ? colors.brand : colors.border,
                              backgroundColor: selected ? colors.brand : 'transparent',
                            },
                          ]}
                        >
                          {selected ? <Check size={14} color="#FFFFFF" /> : null}
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </>
            ) : null}

            <Text style={[styles.sectionTitle, { color: colors.muted }]}>
              {listModal === 'mutedAuthors'
                ? tr('MUTED ACCOUNTS', 'म्यूट खाते')
                : tr('CURRENTLY ADDED', 'वर्तमान में जुड़े')}
            </Text>
            {activeListUsers.length === 0 ? (
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {tr('Nobody here yet.', 'यहाँ अभी कोई नहीं है।')}
              </Text>
            ) : (
              activeListUsers.map((u) => (
                <View
                  key={`cur-${u.id}`}
                  style={[
                    styles.userRow,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={40} />
                  <View style={styles.rowCopy}>
                    <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
                      {u.name}
                    </Text>
                    {u.username ? (
                      <Text style={[styles.rowSub, { color: colors.muted }]}>@{u.username}</Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() =>
                      listModal === 'mutedAuthors'
                        ? void handleUnmuteAuthor(u.id)
                        : listModal && void toggleUserInList(listModal, u.id)
                    }
                    style={[styles.removePill, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.chipText, { color: colors.text }]}>
                      {listModal === 'mutedAuthors'
                        ? tr('Unmute', 'अनम्यूट')
                        : tr('Remove', 'हटाएं')}
                    </Text>
                  </Pressable>
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Story Archive Modal */}
      <Modal
        visible={archiveOpen}
        animationType="slide"
        onRequestClose={() => setArchiveOpen(false)}
      >
        <SafeAreaView style={[styles.modalRoot, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {tr('Story Archive', 'स्टोरी आर्काइव')}
            </Text>
            <Pressable onPress={() => setArchiveOpen(false)} hitSlop={10}>
              <X size={22} color={colors.text} />
            </Pressable>
          </View>

          {archiveLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : archiveItems.length === 0 ? (
            <View style={styles.center}>
              <Archive size={28} color={colors.muted} />
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {tr('No archived stories yet.', 'अभी कोई आर्काइव की गई स्टोरी नहीं है।')}
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.archiveGrid}>
              {archiveItems.map((it) => {
                const imgUri = resolveApiMediaUrl(it.thumbnailUrl || it.mediaUrl);
                const isDeleting = deletingArchiveId === it.id;
                const confirmDelete = () => {
                  if (isDeleting) return;
                  Alert.alert(
                    tr('Delete story permanently?', 'स्टोरी स्थायी रूप से हटाएं?'),
                    tr(
                      'This archived story will be removed permanently and cannot be restored.',
                      'यह आर्काइव की गई स्टोरी स्थायी रूप से हट जाएगी और वापस नहीं आएगी।'
                    ),
                    [
                      { text: tr('Cancel', 'रद्द करें'), style: 'cancel' },
                      {
                        text: tr('Delete', 'हटाएं'),
                        style: 'destructive',
                        onPress: () => {
                          void (async () => {
                            setDeletingArchiveId(it.id);
                            try {
                              await communityApi.deleteHuddle(it.id);
                              setArchiveItems((prev) => prev.filter((item) => item.id !== it.id));
                              triggerLightHaptic();
                              showToast(tr('Story deleted permanently', 'स्टोरी स्थायी रूप से हट गई'));
                            } catch (err) {
                              showToast(extractApiError(err, tr('Failed to delete story', 'स्टोरी हटाने में समस्या आई')));
                            } finally {
                              setDeletingArchiveId(null);
                            }
                          })();
                        },
                      },
                    ]
                  );
                };
                return (
                  <View
                    key={it.id}
                    style={[
                      styles.archiveTile,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    {it.mediaType === 'text' ? (
                      <View style={[styles.archiveTextBg, { backgroundColor: '#EA580C' }]}>
                        <Text style={styles.archiveTextCopy} numberOfLines={4}>
                          {it.textCard?.text || it.caption || 'Story'}
                        </Text>
                      </View>
                    ) : imgUri ? (
                      <Image source={{ uri: imgUri }} style={styles.archiveImg} resizeMode="cover" />
                    ) : (
                      <View style={[styles.archiveTextBg, { backgroundColor: '#1E293B' }]} />
                    )}
                    <Pressable
                      onPress={confirmDelete}
                      disabled={isDeleting}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={tr('Delete archived story', 'आर्काइव स्टोरी हटाएं')}
                      style={styles.archiveDeleteBtn}
                    >
                      {isDeleting ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Trash2 size={13} color="#FFFFFF" />
                      )}
                    </Pressable>
                    <View style={styles.archiveMeta}>
                      <Text style={styles.archiveMetaText}>
                        {it.viewsCount} {tr('views', 'व्यूज़')}
                      </Text>
                      {it.privacy === 'close_friends' ? (
                        <Star size={11} color="#22C55E" fill="#22C55E" />
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 14, gap: 10, paddingBottom: 36 },
  savingBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 8,
    marginHorizontal: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chipBlock: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  chipText: { fontSize: 12.5, fontWeight: '700' },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowLabel: { fontSize: 14.5, fontWeight: '700' },
  rowSub: { fontSize: 12 },
  archiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginTop: 6,
  },
  modalRoot: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 2 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 24,
  },
  archiveGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    gap: 8,
  },
  archiveTile: {
    width: '31.5%',
    aspectRatio: 9 / 16,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  archiveImg: { width: '100%', height: '100%' },
  archiveTextBg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  archiveTextCopy: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  archiveDeleteBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(15,23,42,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  archiveMeta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingVertical: 4,
    backgroundColor: 'rgba(15,23,42,0.72)',
  },
  archiveMetaText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
});
